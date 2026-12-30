"""Flash Nine. In-memory room for one booth. No files are accepted from players."""
from __future__ import annotations

import argparse
import ipaddress
import json
import secrets
import threading
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MAX_SEATS = 128
CODE_LIMIT = 2 ** 18


class Refused(ValueError):
    """A user-correctable request that did not change the table."""

    def __init__(self, message: str):
        super().__init__(message)


def settle(left: int, right: int) -> tuple[int, int]:
    """Use simultaneous entry balances to decide the collision bonus."""
    bank, flight, chain = [0, 0], [0, 0], [0, 0]
    for gate in range(9):
        bit = 1 << gate
        if left & right & bit:
            if bank[0] != bank[1]:
                bank[int(bank[0] > bank[1])] += 250
            flight[:] = chain[:] = [0, 0]
        else:
            for side, mask in enumerate((left, right)):
                if mask & bit:
                    flight[side] += min(380, 200 + 60 * chain[side])
                    chain[side] += 1
                else:
                    bank[side] += flight[side] + 100
                    flight[side] = chain[side] = 0
    return bank[0] + flight[0], bank[1] + flight[1]


def decode(code: str) -> tuple[int, int, int]:
    if (type(code) is not str or len(code) != 7 or not code.isascii()
            or not code.isdigit() or int(code) % 11):
        raise Refused('Check all seven digits.')
    value = int(code) // 11 - 1
    if not 0 <= value < CODE_LIMIT * 3:
        raise Refused('Race outside the supported range.')
    return (value >> 9) & 511, value & 511, value >> 18


class Challenge:
    def __init__(self, code: str):
        blue, orange, kind = decode(code)
        x, y = settle(blue, orange)
        reverse = x > y
        mine, foe = (orange, blue) if reverse else (blue, orange)
        self.answers = {}
        limit, goal = 10, 0
        for mask in range(1, 512):
            changes = mask.bit_count()
            if changes > limit:
                continue
            left, right = settle(mine ^ mask, foe)
            margin = left - right
            self.answers[mask] = (margin, left, right)
            if margin > 0 and (changes < limit or margin > goal):
                limit, goal = changes, margin
        self.limit = limit
        self.best = min(m for m, val in self.answers.items()
                        if val[0] == goal and m.bit_count() == limit)
        self.card = dict(code=code, kind=kind, blue=blue, orange=orange, scores=[x, y],
                         side=int(reverse), limit=limit, target=goal)


class Room:
    def __init__(self):
        self._lock = threading.Lock()
        self._desk = secrets.token_urlsafe(32)
        self._votes: dict[str, dict] = {}
        self._previous: dict | None = None
        self._turn = ''
        self._round = 0
        self._puzzle: Challenge | None = None
        self._shown = False

    @property
    def desk(self):
        return self._desk

    def _view(self, seat):
        payload = dict(turn=self._turn, number=self._round, shown=self._shown,
                       puzzle=self._puzzle.card if self._puzzle else None, count=len(self._votes))
        if self._previous:
            payload['previous'] = self._previous
        mine = self._votes.get(seat)
        if mine:
            payload['mine'] = dict(seat=mine['seat'], mask=mine['mask'])
        if self._shown:
            payload['best'] = self._puzzle.best
            rows = sorted(self._votes.values(), key=lambda r: -r['margin'])
            for i, row in enumerate(rows):
                row['rank'] = rows[i-1]['rank'] if i and row['margin'] == rows[i-1]['margin'] else i + 1
            payload['board'] = [dict(r) for r in rows]
        return payload

    def process(self, data: dict, local: bool) -> dict:
        if type(data) is not dict:
            raise Refused('Expected a request object.')
        seat = data.get('seat')
        if type(seat) is not str or not seat.isascii() or not seat.isalnum() or len(seat) != 32:
            raise Refused('Reload this seat.')
        action = data.get('action')
        shape = {'watch': set(), 'open': {'turn', 'code', 'desk'},
                 'show': {'turn', 'desk'}, 'pick': {'turn', 'mask'}}
        if type(action) is not str or action not in shape or set(data) != shape[action] | {'seat', 'action'}:
            raise Refused('Unexpected fields.')
        with self._lock:
            response = self._apply(data, action, local, seat)
        return response

    def _apply(self, data: dict, action: str, local: bool, seat: str) -> dict:
        if action == 'watch':
            return self._view(seat)
        if action in ('open', 'show'):
            key = data['desk']
            if (not local or type(key) is not str or not key.isascii()
                    or not secrets.compare_digest(key, self._desk)):
                raise Refused('Only the local booth can do that.')
        if data['turn'] != self._turn:
            raise Refused('The round changed. Check the board.')
        if action == 'open':
            if self._puzzle and not self._shown:
                raise Refused('Reveal before changing the race.')
            puzzle = Challenge(data['code'])
            if self._shown:
                last = self._view(seat)
                self._previous = dict(turn=self._turn, number=self._round, code=self._puzzle.card['code'],
                                      board=last['board'])
            self._round += 1
            self._turn = secrets.token_hex(12)
            self._puzzle, self._votes, self._shown = puzzle, {}, False
        elif not self._puzzle:
            raise Refused('No race is open.')
        elif action == 'show':
            self._shown = True
        elif action == 'pick':
            mask = data['mask']
            if type(mask) is not int or not 0 < mask < 512 or mask.bit_count() != self._puzzle.limit:
                raise Refused('Choose exactly the indicated number of gates.')
            if seat in self._votes:
                if self._votes[seat]['mask'] != mask:
                    raise Refused('This seat already locked a choice.')
            elif self._shown:
                raise Refused('This round has closed.')
            elif len(self._votes) >= MAX_SEATS:
                raise Refused('All seats are taken for this round.')
            else:
                margin, left, right = self._puzzle.answers[mask]
                self._votes[seat] = dict(seat=len(self._votes) + 1, mask=mask,
                                         margin=margin, left=left, right=right)
        return self._view(seat)


class Service(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True

    def __init__(self, address: tuple[str, int], fan_ip='127.0.0.1'):
        game = ROOT / 'game/Crowd-Run.html'
        if not game.exists():
            game = ROOT / 'Crowd-Run.html'
        page = game.read_text(encoding='utf-8')
        self.pilot = pilot_page(page)
        self.template = (ROOT / 'arena.html').read_text(encoding='utf-8')
        self.room = Room()
        super().__init__(address, Handler)
        self.fan = f'{fan_ip}:{self.server_port}'
        self.loop = f'127.0.0.1:{self.server_port}'


def pilot_page(page: str) -> str:
    # Only the booth frame sends an event, only at a completed race.
    signature = 'if(s.finished)s.lastRace=s.finished'
    if page.count(signature) != 1:
        raise ValueError('Unexpected build. Check the game version.')
    event = (";if(s.finished&&window.parent!==window)"
             "window.parent.postMessage({flight:s.finished},location.origin)")
    return page.replace(signature, signature + event)


class Handler(BaseHTTPRequestHandler):
    server: Service
    timeout = 4

    def log_message(self, *args):
        pass

    def _send(self, payload, status=200, kind='application/json'):
        body = (json.dumps(payload) if kind == 'application/json' else payload).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', kind + '; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Frame-Options', 'SAMEORIGIN' if self.path == '/pilot' else 'DENY')
        self.end_headers()
        self.wfile.write(body)

    def _host(self):
        return self.headers.get('Host') in (self.server.fan, self.server.loop)

    def _local(self):
        return (self.server.server_address[0] == '127.0.0.1' and self.client_address[0] == '127.0.0.1'
                and self.headers.get('Host') == self.server.loop)

    def do_GET(self):
        if not self._host():
            return self._send({}, 400)
        if self.path == '/pilot' and self._local():
            return self._send(self.server.pilot, kind='text/html')
        host = self.path == '/desk' and self._local()
        if not host and self.path != '/':
            return self._send({}, 404)
        settings = dict(mode='desk' if host else 'seat', url=f'http://{self.server.fan}/')
        if host:
            settings['control'] = self.server.room.desk
        page = self.server.template.replace('/*CONFIG*/null', json.dumps(settings))
        return self._send(page, kind='text/html')

    def do_POST(self):
        if not self._host() or self.path != '/round':
            return self._send({}, HTTPStatus.NOT_FOUND)
        if self.headers.get('Origin') != 'http://' + self.headers['Host']:
            return self._send({}, 403)
        if self.headers.get('Content-Type') != 'application/json' or 'Transfer-Encoding' in self.headers:
            return self._send({}, 415)
        try:
            n = int(self.headers.get('Content-Length', '0'))
            if not 0 < n <= 640:
                return self._send({}, 413)
            request = json.loads(self.rfile.read(n))
            return self._send(self.server.room.process(request, self._local()))
        except Refused as error:
            return self._send(dict(error=str(error)), 409)
        except (ValueError, RecursionError):
            return self._send(dict(error='Bad request.'), 400)


def launch():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--venue', type=ipaddress.IPv4Address, help='Optional trusted private LAN address')
    args = parser.parse_args()
    if args.venue and not any(args.venue in ipaddress.ip_network(net)
                              for net in ('192.168.0.0/16', '10.0.0.0/8', '172.16.0.0/12')):
        parser.error('Use an RFC1918 venue address.')
    # The default listener is loopback only. A separate private listener, if selected,
    # shares the round but never serves or accepts moderator controls.
    with Service(('127.0.0.1', args.port), str(args.venue or '127.0.0.1')) as service:
        satellite = None
        if args.venue:
            satellite = Service((str(args.venue), service.server_port), str(args.venue))
            satellite.room = service.room
            threading.Thread(target=satellite.serve_forever, daemon=True).start()
        print('Desk http://' + service.loop + '/desk', flush=True)
        print('Fans http://' + service.fan + '/', flush=True)
        try:
            service.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            if satellite:
                satellite.shutdown()
                satellite.server_close()


if __name__ == '__main__':
    launch()
