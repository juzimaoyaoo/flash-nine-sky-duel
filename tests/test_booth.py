"""Offline conformance and contention checks. Run with unittest discover -s tests."""
from __future__ import annotations

import datetime as dt
import http.client
import json
import os
import sqlite3
import sys
import tempfile
import threading
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from copy import deepcopy
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import booth

# Frozen results from the browser specification using Math.imul and >>>.
JS_VECTORS = {
    1: '121202101', 2: '202021212', 3: '121202020', 13: '020210102',
    33: '120120121', 42: '102012021', 123456789: '021020210',
    2147483648: '101020102', 4294967295: '120212012',
}


def replay(key=1, leads=(0,) * 9, second=None):
    def player(name, offsets):
        taps = [None] * 9
        for i, offset in enumerate(offsets):
            taps[i] = [int(JS_VECTORS[42][i]), 1900 - i * 75 - offset]
        return {'name': name, 'taps': taps}

    players = [player('A01', leads)]
    if second is not None:
        players.append(player('B02', second))
    return dict(id=f'{key:016x}', seed=42, players=players)


def grade(run):
    return booth.score_run(run)[0]


class ReplayTests(unittest.TestCase):
    def test_vectors_and_no_repeated_lane(self):
        for seed, expected in JS_VECTORS.items():
            self.assertEqual(''.join(map(str, booth.course(seed))), expected)
        for seed in range(1, 5001):
            path = booth.course(seed)
            self.assertEqual(len(path), 9)
            self.assertTrue(all(v in (0, 1, 2) for v in path))
            self.assertTrue(all(u != v for u, v in zip(path, path[1:])))
        self.assertEqual(sum(g + 500 for g in booth.GATES), 18900)

    def test_every_legal_millisecond_and_lane(self):
        run = replay(leads=[])
        taps = run['players'][0]['taps']
        count = 0
        for i in range(9):
            gate = 1900 - 75 * i
            for lane in range(3):
                for ms in range(gate + 1):
                    count += 1
                    taps[i] = [lane, ms]
                    r = grade(run)
                    target = 0
                    if lane == int(JS_VECTORS[42][i]) and ms >= 450:
                        target = 300 if ms >= gate - 160 else 180 if ms >= gate - 380 else 100
                    self.assertEqual((r['points'], r['hits'], r['perfect'], r['mean']),
                                     (target, int(target > 0), int(target == 300), gate - ms if target else 9999))
            taps[i] = None
        self.assertEqual(count, 43227)

    def test_two_sides_and_fractional_mean(self):
        run = replay(4, [160, 161, 380, 381, 0, 0], [])
        before = deepcopy(run)
        left, right = booth.score_run(run)
        self.assertEqual(run, before)
        self.assertEqual((left['side'], right['side']), (0, 1))
        self.assertEqual((left['points'], left['hits'], left['perfect']), (1360, 6, 3))
        self.assertAlmostEqual(left['mean'], 1082 / 6)
        self.assertEqual(right['mean'], 9999)
        self.assertEqual(grade(replay())['points'], 2700)

    def test_schema_and_client_score_rejection(self):
        for field, invalid in {
            'id': [1, '', 'G' * 16, 'A' * 16, '0' * 15, '0' * 17, '0' * 16 + '\n'],
            'seed': [True, False, 9.0, '1', 0, -1, 4294967296, None],
            'players': [None, True, {}, [], [None], [{}], replay()['players'] * 3]
        }.items():
            for value in invalid:
                with self.assertRaises(booth.Problem):
                    grade(dict(replay(), **{field: value}))
        for name in ['AB', 'ABCD', 'ABC\n', 'aBc', ' 42', 'A_1', '你好吗', 12, {}, None]:
            run = replay()
            run['players'][0]['name'] = name
            with self.assertRaises(booth.Problem):
                grade(run)
        for v in (None, True, 'x', [], [None] * 8, [None] * 10):
            run = replay()
            run['players'][0]['taps'] = v
            with self.assertRaises(booth.Problem):
                grade(run)
        for v in (0, {}, False, [], [1], [1, 1, 1], [True, 100], [3, 450], [-1, 450],
                  [0, -1], [0, 1301], [1, False], [1, 2.0], [2, '1000']):
            run = replay()
            run['players'][0]['taps'][8] = v
            with self.assertRaises(booth.Problem):
                grade(run)
        for run in [None, [], {}, dict(replay(), score=2700), dict(replay(), at=1),
                    dict(replay(), players=[dict(replay()['players'][0], points=2700)])]:
            with self.assertRaises(booth.Problem):
                grade(run)

    def test_ambiguous_json(self):
        for raw in (b'{"id":1,"id":2}', b'{"x":{"id":1,"id":1}}', b'NaN', b'Infinity',
                    b'1.0', b'1e1000', b'\xff', b'[', b'[' * 1500 + b']' * 1500):
            with self.assertRaises(booth.Problem):
                booth.decode_run(raw)


class TemporaryBooth(unittest.TestCase):
    def setUp(self):
        location = tempfile.TemporaryDirectory(dir=os.getenv('FLASHNINE_QA_DIR'))
        self.addCleanup(location.cleanup)
        self.root = Path(location.name)
        self.bucket = self.root / 'private'
        self.now = dt.datetime(2026, 12, 26, 23, 59, 59, 500000,
                               tzinfo=dt.timezone(dt.timedelta(hours=8)))

    def clock(self):
        return self.now


class PersistenceTests(TemporaryBooth):
    def setUp(self):
        super().setUp()
        self.store = booth.Booth(self.bucket, self.clock)

    def test_empty_and_restart_and_conflict(self):
        self.assertEqual(self.store.board(), dict(day='2026-12-26', scores=[], plays=0))
        run = replay(5, [0, 1], [1, 0])
        first = self.store.record(run)
        scores = first['scores']
        self.assertEqual(first['plays'], 1)
        self.assertEqual([x['side'] for x in scores], [0, 1])
        self.assertEqual(scores[0]['at'], int(self.now.timestamp() * 1000))
        self.assertEqual(set(scores[0]), {'name', 'points', 'perfect', 'hits', 'mean', 'at', 'id', 'side'})
        self.now += dt.timedelta(milliseconds=100)
        fresh = booth.Booth(self.bucket, self.clock)
        self.assertEqual(fresh.record(dict(reversed(list(run.items())))), first)
        with self.assertRaises(booth.Problem) as ctx:
            fresh.record(dict(run, seed=99))
        self.assertEqual(ctx.exception.status, 409)
        self.assertEqual(self.store.board(), first)
        with closing(fresh.connect()) as db:
            columns = [r[1] for r in db.execute('pragma table_info(receipts)')]
            self.assertEqual(columns, ['id', 'digest', 'day'])

    def test_order_cutoff_retention_and_nonleader_retry(self):
        for key, leads in [(1, [400, 400, 400]), (2, [154]), (3, [2]), (4, [180, 180])]:
            state = self.store.record(replay(key, leads))
        self.assertEqual([int(r['id'], 16) for r in state['scores']], [4, 3, 2, 1])
        for k in range(5, 15):
            state = self.store.record(replay(k))
        self.assertEqual(state['plays'], 14)
        self.assertEqual(len(state['scores']), 9)
        self.assertEqual(self.store.record(replay(1, [400, 400, 400])), state)
        with closing(self.store.connect()) as db:
            self.assertEqual(db.execute('SELECT count(*) FROM leaders').fetchone()[0], 9)
            self.assertEqual(db.execute('PRAGMA integrity_check').fetchone()[0], 'ok')

    def test_local_midnight_and_late_retry(self):
        run = replay(1, [], [])
        self.store.record(run)
        self.now += dt.timedelta(milliseconds=500)
        reset = self.store.record(run)
        self.assertEqual(reset, dict(day='2026-12-27', scores=[], plays=0))
        self.assertEqual(self.store.record(replay(2))['plays'], 1)
        self.assertEqual(len(self.store.board()['scores']), 1)

    def test_atomic_rollback_on_interrupted_second_insert(self):
        with closing(self.store.connect()) as db:
            db.executescript("""CREATE TRIGGER fail_second BEFORE INSERT ON leaders
                WHEN NEW.side=1 BEGIN SELECT RAISE(ABORT, 'interrupted'); END;""")
        run = replay(12, [2], [3])
        with self.assertRaises(sqlite3.IntegrityError):
            self.store.record(run)
        self.assertEqual(self.store.board(), dict(day='2026-12-26', scores=[], plays=0))
        with closing(self.store.connect()) as db:
            db.execute('DROP TRIGGER fail_second')
        self.assertEqual(len(self.store.record(run)['scores']), 2)

    def test_concurrent_distinct_instances(self):
        other = booth.Booth(self.bucket, self.clock)
        with ThreadPoolExecutor(max_workers=4) as workers:
            result = list(workers.map(lambda k: (other if k % 2 else self.store).record(replay()), range(24)))
        self.assertTrue(all(board == result[0] for board in result))
        self.assertEqual(result[0]['plays'], 1)


class HttpTests(TemporaryBooth):
    def setUp(self):
        super().setUp()
        self.game = self.root / 'game'
        self.game.mkdir()
        (self.game / 'index.html').write_text('flight deck')
        (self.game / 'board.html').write_text('score screen')
        (self.game / 'assets').mkdir()
        (self.game / 'assets' / 'pilot.js').write_text('42')
        (self.game / '.secret').write_text('private')
        self.server = booth.create_server(self.bucket, 0, self.game, self.clock)
        self.addCleanup(self.server.server_close)
        self.worker = threading.Thread(target=self.server.serve_forever,
                                       kwargs=dict(poll_interval=.01), daemon=True)
        self.worker.start()
        self.addCleanup(self.worker.join, 2)
        self.addCleanup(self.server.shutdown)
        self.port = self.server.server_port
        self.origin = 'http://127.0.0.1:' + str(self.port)

    def request(self, method, path, body=None, headers=None):
        if isinstance(body, dict):
            body = json.dumps(body).encode()
        h = {'Content-Type': 'application/json; charset=UTF-8'}
        h.update(headers or {})
        with closing(http.client.HTTPConnection('127.0.0.1', self.port, timeout=10)) as c:
            c.request(method, path, body=body, headers=h)
            res = c.getresponse()
            return res.status, dict(res.getheaders()), res.read()

    def test_static_only_and_head(self):
        for path, text in [('/', 'flight deck'), ('/board.html', 'score screen'),
                           ('/assets/pilot.js?v=2', '42')]:
            code, head, body = self.request('GET', path)
            self.assertEqual((code, body), (200, text.encode()))
            self.assertEqual(head['X-Content-Type-Options'], 'nosniff')
            self.assertEqual(head['Cross-Origin-Resource-Policy'], 'same-origin')
            self.assertEqual(self.request('HEAD', path)[2], b'')
        self.assertEqual(self.request('HEAD', '/api/board')[2], b'')
        self.assertEqual(self.request('GET', '/api/run')[0], 404)

    def test_paths_and_links(self):
        for path in ['/../private/scores.sqlite3', '/%2E%2E/private/scores.sqlite3',
                     '/%252e%252e/private/scores.sqlite3', '/assets/../index.html',
                     '/%2Fetc/passwd', '/%5C..%5cfile', '/assets//pilot.js',
                     '/.secret', '/%2esecret', '//index.html', '/assets/', '/assets',
                     '/booth.py', '/a%00b', '/%aa', '/%', '/a:b', '/missing']:
            self.assertEqual(self.request('GET', path)[0], 404, path)
        with self.assertRaises(ValueError):
            booth.create_server(self.game / 'private', 0, self.game)
        if os.name == 'posix':
            (self.game / 'file').symlink_to(self.bucket / 'scores.sqlite3')
            (self.game / 'dir').symlink_to(self.bucket, target_is_directory=True)
            (self.game / 'in').symlink_to(self.game / 'index.html')
            os.link(self.game / 'index.html', self.game / 'other')
            for path in ['/file', '/dir/scores.sqlite3', '/in', '/other']:
                self.assertEqual(self.request('GET', path)[0], 404)
            self.assertRaises(ValueError, booth.create_server, self.bucket, 0, self.game / 'dir')

    def test_origin_and_size_and_invalid_replay(self):
        for headers, want in [
            ({'Host': 'example.net'}, 403), ({'Origin': 'null'}, 403),
            ({'Origin': self.origin + '99'}, 403), ({'Origin': 'https://example.net'}, 403),
            ({'Sec-Fetch-Site': 'cross-site'}, 403), ({'Sec-Fetch-Site': 'same-site'}, 403),
            ({'Content-Type': 'text/plain'}, 415), ({'Content-Type': 'application/x-www-form-urlencoded'}, 415),
            ({'Content-Encoding': 'gzip'}, 400), ({'Transfer-Encoding': 'chunked'}, 400),
            ({'Content-Length': '-1'}, 400), ({'Content-Length': '4097'}, 413)]:
            code, fields, _ = self.request('POST', '/api/run', replay(), headers)
            self.assertEqual(code, want)
            self.assertNotIn('Access-Control-Allow-Origin', fields)
        self.assertEqual(self.request('OPTIONS', '/api/run')[0], 405)
        self.assertEqual(self.request('POST', '/api/run', b'{')[0], 400)
        self.assertEqual(self.request('POST', '/api/run', dict(replay(), points=9000))[0], 400)
        self.assertEqual(json.loads(self.request('GET', '/api/board')[2])['plays'], 0)

    def test_browser_post_reload_conflict(self):
        request = replay(6, [0, 1, 2], [10, 20])
        headers = {'Origin': self.origin, 'Sec-Fetch-Site': 'same-origin'}
        first = self.request('POST', '/api/run', request, headers)
        self.assertEqual(first[0], 200)
        self.assertEqual(first[2], self.request('GET', '/api/board')[2])
        self.assertEqual(first[2], self.request('POST', '/api/run', request, headers)[2])
        self.assertEqual(self.request('POST', '/api/run', replay(6), headers)[0], 409)
        result = json.loads(first[2])
        self.assertEqual(result['plays'], 1)
        self.assertEqual([r['points'] for r in result['scores']], [900, 600])

    def test_pressure(self):
        count = int(os.getenv('FLASHNINE_STRESS_RUNS', '48'))
        self.assertGreaterEqual(count, 9)

        def post(i):
            state = replay(i % count + 1, [i % count % 160] * 9, [180] * 9)
            code, _, raw = self.request('POST', '/api/run', state, {'Origin': self.origin})
            self.assertEqual(code, 200)
            board = json.loads(raw)
            self.assertEqual(len(board['scores']), min(9, 2 * board['plays']))
            return board['plays']

        start = time.monotonic()
        with ThreadPoolExecutor(max_workers=8) as workers:
            results = list(workers.map(post, range(count * 3)))
        self.assertEqual(max(results), count)
        final = json.loads(self.request('GET', '/api/board')[2])
        self.assertEqual(final['plays'], count)
        self.assertEqual(len(final['scores']), 9)
        self.assertEqual(len({(s['id'], s['side']) for s in final['scores']}), 9)
        self.assertEqual([s['mean'] for s in final['scores']], sorted(k % 160 for k in range(count))[:9])
        print(f'Loopback pressure: {count * 3} POSTs, {count} distinct runs, 8 clients, '
              f'{time.monotonic() - start:.3f}s, 9 leaders.')


if __name__ == '__main__':
    unittest.main()
