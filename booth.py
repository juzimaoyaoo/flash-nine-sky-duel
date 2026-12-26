"""Flash Nine. Local, authoritative replay scoring and same-origin second screen."""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import mimetypes
import os
from pathlib import Path
import re
import shutil
import sqlite3
import stat
import threading
from contextlib import closing
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote

HOST = '127.0.0.1'
PORT = 8749
GAME = Path(__file__).resolve().parent / 'game'
BODY_LIMIT = 4096
GATES = tuple(1900 - 75 * i for i in range(9))
MAX_SEED = 0xffffffff


class Problem(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status


def require(ok, message='Invalid run'):
    if not ok:
        raise Problem(400, message)


def course(seed: int) -> list[int]:
    """The browser's unsigned Math.imul generator, including repeat avoidance."""
    require(type(seed) is int and 1 <= seed <= MAX_SEED, 'Invalid seed')
    last, lanes = -1, []
    for _ in GATES:
        seed = (1664525 * seed + 1013904223) & MAX_SEED
        lane = (seed >> 16) % 3
        if lane == last:
            lane = (lane + 1 + ((seed >> 8) & 1)) % 3
        lanes.append(lane)
        last = lane
    return lanes


def score_run(run: dict) -> list[dict]:
    """Validate the complete replay before mutating any state."""
    require(type(run) is dict and set(run) == {'id', 'seed', 'players'})
    rid, players = run['id'], run['players']
    require(type(rid) is str and re.fullmatch('[0-9a-f]{16}', rid), 'Invalid run id')
    require(type(players) is list and len(players) in (1, 2), 'Expected one or two players')
    lanes = course(run['seed'])
    scores = []
    for side, player in enumerate(players):
        require(type(player) is dict and set(player) == {'name', 'taps'})
        name, taps = player['name'], player['taps']
        require(type(name) is str and re.fullmatch('[A-Z0-9]{3}', name), 'Invalid pilot name')
        require(type(taps) is list and len(taps) == 9, 'Expected nine gates')
        points = perfect = hits = total = 0
        for tap, lane, gate in zip(taps, lanes, GATES):
            if tap is None:
                continue
            require(type(tap) is list and len(tap) == 2, 'Invalid tap')
            choice, ms = tap
            require(type(choice) is int and 0 <= choice <= 2, 'Invalid lane')
            require(type(ms) is int and 0 <= ms <= gate, 'Invalid gate time')
            if choice != lane or ms < 450:
                continue
            lead = gate - ms
            hits += 1
            total += lead
            points += 300 if lead <= 160 else 180 if lead <= 380 else 100
            perfect += int(lead <= 160)
        scores.append(dict(name=name, points=points, perfect=perfect, hits=hits,
                           mean=total / hits if hits else 9999, id=rid, side=side))
    return scores


def unique_object(pairs):
    obj = dict(pairs)
    require(len(obj) == len(pairs), 'Duplicate JSON key')
    return obj


def reject_number(_):
    raise ValueError('Only integers are allowed')


def decode_run(raw: bytes) -> dict:
    try:
        obj = json.loads(raw.decode('utf-8'), object_pairs_hook=unique_object,
                         parse_float=reject_number, parse_constant=reject_number)
        require(type(obj) is dict, 'Expected a JSON object')
        return obj
    except (ValueError, RecursionError, OverflowError) as exc:
        raise Problem(400, 'Invalid JSON') from exc


def local_time():
    return dt.datetime.now().astimezone()


class Booth:
    """One local day of visible results. Opaque run receipts survive midnight."""

    def __init__(self, directory: Path, clock=local_time):
        self.clock = clock
        self.lock = threading.Lock()
        directory = Path(directory).expanduser()
        directory.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.db = directory / 'scores.sqlite3'
        try:
            fd = os.open(self.db, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        except FileExistsError:
            info = self.db.lstat()
            if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
                raise ValueError('Choose a private data directory')
        else:
            os.close(fd)
        with closing(self.connect()) as conn:
            conn.executescript("""
              CREATE TABLE IF NOT EXISTS receipts (
                id TEXT PRIMARY KEY, digest BLOB NOT NULL, day TEXT NOT NULL
              ) WITHOUT ROWID;
              CREATE INDEX IF NOT EXISTS receipts_day ON receipts(day);
              CREATE TABLE IF NOT EXISTS leaders (
                id TEXT NOT NULL, side INTEGER NOT NULL, day TEXT NOT NULL,
                name TEXT NOT NULL, points INTEGER NOT NULL, perfect INTEGER NOT NULL,
                hits INTEGER NOT NULL, mean REAL NOT NULL, at INTEGER NOT NULL,
                PRIMARY KEY(id,side)
              ) WITHOUT ROWID;
            """)

    def connect(self):
        db = sqlite3.connect(self.db, timeout=5)
        db.row_factory = sqlite3.Row
        db.execute('PRAGMA synchronous=FULL')
        db.execute('PRAGMA secure_delete=ON')
        return db

    def board(self):
        return self._snapshot(None, None)

    def record(self, run: dict):
        scores = score_run(run)
        data = json.dumps(run, separators=(',', ':'), sort_keys=True).encode('ascii')
        return self._snapshot(scores, hashlib.sha256(data).digest())

    def _snapshot(self, scores, digest):
        # Read and write under one transaction so that both pilots count as
        # exactly one play even after retries, concurrent posts or restarts.
        with self.lock, closing(self.connect()) as db, db:
            db.execute('BEGIN IMMEDIATE')
            now = self.clock()
            day = now.date().isoformat()
            at = int(now.timestamp() * 1000)
            db.execute('DELETE FROM leaders WHERE day <> ?', (day,))
            if scores is not None:
                rid = scores[0]['id']
                old = db.execute('SELECT digest FROM receipts WHERE id=?', (rid,)).fetchone()
                if old and old['digest'] != digest:
                    raise Problem(409, 'Run id already used with different inputs')
                if not old:
                    db.execute('INSERT INTO receipts VALUES (?,?,?)', (rid, digest, day))
                    for score in scores:
                        db.execute("""INSERT INTO leaders
                            VALUES (:id,:side,:day,:name,:points,:perfect,:hits,:mean,:at)""",
                                   dict(score, day=day, at=at))
            leaders = db.execute("""SELECT name,points,perfect,hits,mean,at,id,side
                         FROM leaders ORDER BY points DESC,perfect DESC,mean,at,id,side""").fetchall()
            db.executemany('DELETE FROM leaders WHERE id=? AND side=?',
                           [(r['id'], r['side']) for r in leaders[9:]])
            plays = db.execute('SELECT COUNT(*) FROM receipts WHERE day=?', (day,)).fetchone()[0]
            snapshot = {'day': day, 'scores': [dict(row) for row in leaders[:9]], 'plays': plays}
        return snapshot


def static_parts(raw: str) -> list[str]:
    """One URL decode. No hidden paths, drive names, encoded separators or dot traversal."""
    if raw == '/':
        return ['index.html']
    if not raw.startswith('/') or re.search(r'%(?![0-9a-fA-F]{2})|%2f|%5c', raw, re.I):
        raise Problem(404, 'Not found')
    try:
        parts = unquote(raw[1:], errors='strict').split('/')
    except UnicodeError as exc:
        raise Problem(404, 'Not found') from exc
    for part in parts:
        if (not part or part.startswith('.') or part.endswith(('.', ' '))
                or re.search(r'[\\:%\x00-\x1f\x7f]', part)):
            raise Problem(404, 'Not found')
    return parts


def static_file(root: Path, parts: list[str]):
    """Walk through directory descriptors without following symbolic links on POSIX."""
    if os.open in os.supports_dir_fd and hasattr(os, 'O_NOFOLLOW'):
        flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
        dir_fd = os.open(root, flags)
        try:
            for part in parts[:-1]:
                child = os.open(part, flags, dir_fd=dir_fd)
                os.close(dir_fd)
                dir_fd = child
            fd = os.open(parts[-1], os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW, dir_fd=dir_fd)
        finally:
            os.close(dir_fd)
    else:
        # Windows has no dir_fd. Reject all reparse points and reserved names
        # and verify containment again before opening a regular file.
        for node in [root, *[root.joinpath(*parts[:k]) for k in range(1, len(parts) + 1)]]:
            info = node.lstat()
            if (stat.S_ISLNK(info.st_mode) or getattr(info, 'st_file_attributes', 0) & 0x400
                    or (os.name == 'nt' and node.is_reserved())):
                raise FileNotFoundError
            p = node
        if not p.resolve(strict=True).is_relative_to(root.resolve(strict=True)) or not p.is_file():
            raise FileNotFoundError
        fd = os.open(p, os.O_RDONLY | getattr(os, 'O_BINARY', 0))
    info = os.fstat(fd)
    if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
        os.close(fd)
        raise FileNotFoundError
    return os.fdopen(fd, 'rb'), info.st_size


class Handler(BaseHTTPRequestHandler):
    server_version = 'FlashNine'
    sys_version = ''

    def log_message(self, *args):
        pass  # No request bodies, URLs, browser details or IP logs.

    def _headers(self, status, mime, length):
        self.send_response(status)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(length))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('Content-Security-Policy',
                         "default-src 'self'; script-src 'self' 'unsafe-inline' blob:; "
                         "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
                         "font-src 'self' data:; media-src 'self' blob: data:; "
                         "object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        self.send_header('Connection', 'close')
        self.close_connection = True
        self.end_headers()

    def _json(self, obj, status=200):
        raw = json.dumps(obj, separators=(',', ':'), allow_nan=False).encode('utf-8')
        self._headers(status, 'application/json; charset=utf-8', len(raw))
        if self.command != 'HEAD':
            self.wfile.write(raw)

    def _one(self, name):
        values = self.headers.get_all(name, [])
        require(len(values) < 2, 'Duplicate request header')
        return values[0] if values else None

    def _origin(self):
        port = self.server.server_port
        host = self._one('Host')
        origin = self._one('Origin')
        site = self._one('Sec-Fetch-Site')
        if host not in (f'{HOST}:{port}', f'localhost:{port}'):
            raise Problem(403, 'Use the local booth address')
        if origin is not None and origin != 'http://' + host:
            raise Problem(403, 'Same origin required')
        if site is not None and site not in ('same-origin', 'none'):
            raise Problem(403, 'Same origin required')

    def _run(self):
        if self._one('Transfer-Encoding') is not None or self._one('Content-Encoding') is not None:
            raise Problem(400, 'Encoded requests are not supported')
        ct = self._one('Content-Type') or ''
        if not re.fullmatch(r'application/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?\s*', ct, re.I):
            raise Problem(415, 'Send application/json')
        count = self._one('Content-Length')
        if count is None:
            raise Problem(411, 'Content length required')
        require(re.fullmatch('[0-9]+', count), 'Invalid body length')
        if len(count) > 6 or int(count) > BODY_LIMIT:
            raise Problem(413, 'Run too large')
        raw = self.rfile.read(int(count))
        require(len(raw) == int(count), 'Incomplete run')
        return self.server.booth.record(decode_run(raw))

    def _dispatch(self):
        self._origin()
        # BaseHTTPRequestHandler may normalize //path; examine the original target.
        raw = self.requestline.split()[1].partition('?')[0]
        if self.command == 'POST':
            if raw != '/api/run':
                raise Problem(404, 'Not found')
            self._json(self._run())
            return
        if self.command not in ('GET', 'HEAD'):
            raise Problem(405, 'Use GET, HEAD or POST')
        if raw == '/api/board':
            self._json(self.server.booth.board())
            return
        if raw.startswith('/api/'):
            raise Problem(404, 'Not found')
        parts = static_parts(raw)
        try:
            file, length = static_file(self.server.game, parts)
        except (OSError, ValueError, RuntimeError) as exc:
            raise Problem(404, 'Not found') from exc
        with file:
            mime = mimetypes.guess_type(parts[-1])[0] or 'application/octet-stream'
            self._headers(200, mime, length)
            if self.command != 'HEAD':
                shutil.copyfileobj(file, self.wfile)

    def handle_booth(self):
        try:
            self._dispatch()
        except Problem as exc:
            self._json({'error': str(exc)}, exc.status)
        except (sqlite3.Error, OSError):
            self._json({'error': 'Local storage or connection unavailable'}, 503)

    do_GET = do_HEAD = do_POST = do_OPTIONS = do_PUT = do_DELETE = do_PATCH = handle_booth


class LocalServer(ThreadingHTTPServer):
    request_queue_size = 64

    def get_request(self):
        connection, address = super().get_request()
        connection.settimeout(5)
        return connection, address

    def handle_error(self, request, client_address):
        # An interrupted local tab must not generate an identifying traceback.
        pass


def create_server(directory: Path, port=PORT, game=GAME, clock=local_time):
    game, directory = Path(game), Path(directory).expanduser()
    if game.is_symlink() or directory.resolve().is_relative_to(game.resolve()):
        raise ValueError('Keep the game and private data separate. Use a real game directory.')
    booth = Booth(directory, clock)
    server = LocalServer((HOST, port), Handler)
    server.booth = booth
    server.game = game
    return server


def main():
    parser = argparse.ArgumentParser(description='Run the offline Flash Nine booth.')
    parser.add_argument('--data-dir', type=Path,
                        default=Path(os.getenv('FLASHNINE_DATA_DIR') or Path.home() / '.flash-nine' / 'booth'))
    args = parser.parse_args()
    with create_server(args.data_dir) as server:
        print(f'Flight deck http://{HOST}:{PORT}/')
        print(f'Second screen http://{HOST}:{PORT}/board.html', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
