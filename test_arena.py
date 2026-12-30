"""Run these checks from the extracted project or PyCharm with the Arena tests configuration."""
import concurrent.futures
import http.client
import itertools
import json
import threading
import time
import unittest

from arena import Challenge, Room, Refused, Service, decode, settle

ONE = 'a' * 32
OTHER = 'b' * 32


class Table(unittest.TestCase):
    def setUp(self):
        self.room = Room()
        self.spec = dict(action='open', code='0022341', desk=self.room.desk, turn='', seat=ONE)
        self.start = self.room.process(self.spec, True)
        self.turn = self.start['turn']
        self.pick = dict(action='pick', turn=self.turn, seat=ONE, mask=320)
        self.show = dict(action='show', seat=ONE, desk=self.room.desk, turn=self.turn)

    def test_known_results(self):
        self.assertEqual(decode('0022341'), (3, 494, 0))
        self.assertEqual(settle(3, 494), (950, 1820))
        for code, mask in [('0002112', 32), ('0002794', 128), ('0001936', 136), ('0002090', 160)]:
            puzzle = Challenge(code)
            self.assertEqual(puzzle.best, mask)
            self.assertEqual([k for k, v in puzzle.answers.items()
                              if k.bit_count() == puzzle.limit and v[0] > 0], [mask])

    def test_hold(self):
        self.assertNotIn('board', self.start)
        self.assertNotIn('best', self.start)
        got = self.room.process(self.pick, False)
        self.assertEqual(got, self.room.process(self.pick, False))
        self.assertEqual(got['mine'], dict(seat=1, mask=320))
        other = self.room.process(dict(action='watch', seat=OTHER), False)
        self.assertNotIn('mine', other)
        self.assertNotIn('board', other)
        self.assertEqual(other['count'], 1)
        for more in [dict(seat=OTHER), dict(seat='c'*32, mask=258)]:
            self.room.process(self.pick | more, False)
        result = self.room.process(self.show, True)
        self.assertEqual([r['rank'] for r in result['board']], [1, 2, 2])
        self.assertEqual([r['margin'] for r in result['board']], [170, 90, 90])
        self.assertEqual(self.room.process(self.pick, False), result)
        for x in [self.pick | dict(seat='d'*32), self.pick | dict(mask=258)]:
            with self.assertRaises(Refused):
                self.room.process(x, False)

    def test_invalid(self):
        for fake in [dict(mask=0), dict(mask=512), dict(mask=-1), dict(mask=True), dict(mask=1),
                     dict(margin=999), dict(seat='x'), dict(action='score'), dict(turn='')]:
            with self.assertRaises(Refused):
                self.room.process(self.pick | fake, False)
        for seat in ['wrong', '', None, self.room.desk, True, '猫']:
            with self.assertRaises(Refused):
                self.room.process(self.show | dict(desk=seat), seat != self.room.desk)
        with self.assertRaises(Refused):
            self.room.process(self.spec | dict(turn=self.turn), True)
        self.assertEqual(self.room.process(dict(action='watch', seat=ONE), False), self.start)

    def test_old_turn(self):
        self.room.process(self.pick, False)
        self.room.process(self.show, True)
        for bad in [None, '0000000', 22341, '0022342', 'X022341', '9999990', '００２２３４１']:
            with self.assertRaises(Refused):
                self.room.process(self.spec | dict(code=bad, turn=self.turn), True)
        new = self.room.process(self.spec | dict(turn=self.turn), True)
        self.assertNotEqual(new['turn'], self.turn)
        for req in [self.pick, self.show, self.spec | dict(turn=self.turn)]:
            with self.assertRaises(Refused):
                self.room.process(req, True)
        self.assertEqual(new['count'], 0)
        self.assertEqual(new['previous']['board'][0]['rank'], 1)
        self.assertEqual(new['previous']['board'][0]['margin'], 90)
        self.assertNotIn('mine', new['previous'])
        self.assertNotIn(ONE, json.dumps(new['previous']))
        self.assertEqual(self.room.process(dict(action='watch', seat=ONE), False), new)


class Network(unittest.TestCase):
    def setUp(self):
        self.s = Service(('127.0.0.1', 0))
        self.thread = threading.Thread(target=self.s.serve_forever, kwargs=dict(poll_interval=.03))
        self.thread.start()

    def tearDown(self):
        self.s.shutdown()
        self.thread.join()
        self.s.server_close()

    def call(self, route, obj=None, **headers):
        c = http.client.HTTPConnection('127.0.0.1', self.s.server_port, timeout=8)
        try:
            h = {'Content-Type': 'application/json', 'Origin': 'http://' + self.s.loop} | headers
            c.request('GET' if obj is None else 'POST', route, json.dumps(obj) if obj is not None else None, h)
            resp = c.getresponse()
            value = resp.read().decode('utf8')
            return resp.status, json.loads(value) if 'json' in resp.getheader('Content-Type') else value
        finally:
            c.close()

    def test_scope(self):
        self.assertIn(self.s.room.desk, self.call('/desk')[1])
        self.assertNotIn(self.s.room.desk, self.call('/')[1])
        self.assertNotIn(self.s.room.desk, self.call('/pilot')[1])
        self.assertIn('window.parent.postMessage', self.call('/pilot')[1])
        self.assertEqual(self.call('/arena.py')[0], 404)
        watch = dict(action='watch', seat=ONE)
        self.assertEqual(self.call('/round', watch, Origin='http://example.org')[0], 403)
        self.assertEqual(self.call('/round', watch, **{'Content-Type': 'text/plain'})[0], 415)
        self.assertEqual(self.call('/round', ['x'*800])[0], 413)
        self.assertEqual(self.call('/round', watch)[0], 200)
        self.assertEqual(self.call('/', Host='example.org')[0], 400)

    def test_crowd(self):
        def op(action, turn):
            req = dict(action=action, desk=self.s.room.desk, seat=ONE, turn=turn)
            if action == 'open':
                req['code'] = '0022341'
            code, value = self.call('/round', req)
            self.assertEqual(code, 200)
            return value
        start = op('open', '')
        possible = [sum(1 << i for i in pair) for pair in itertools.combinations(range(9), 2)]

        def submit(i: int):
            msg = dict(action='pick', seat=f'{i:032x}', turn=start['turn'], mask=possible[i % len(possible)])
            code, value = self.call('/round', msg)
            self.assertNotIn('board', value)
            self.assertEqual(code, 200)
            return value['mine']['seat']

        now = time.monotonic()
        with concurrent.futures.ThreadPoolExecutor(32) as work:
            ids = list(work.map(submit, [i for i in range(128) for _ in (0, 1)]))
        self.assertEqual(set(ids), set(range(1, 129)))
        self.assertEqual(ids[::2], ids[1::2])
        self.assertEqual(self.call('/round', dict(action='pick', seat=OTHER, turn=start['turn'], mask=320))[0], 409)
        final = op('show', start['turn'])
        self.assertEqual(final['count'], 128)
        self.assertEqual(len(final['board']), 128)
        self.assertEqual(final['board'][0]['margin'], 170)
        self.assertEqual(final['best'], 258)
        self.assertEqual(final['board'][0]['mask'], 258)
        for i in range(128):
            row = next(r for r in final['board'] if r['seat'] == ids[i*2])
            self.assertEqual(row['mask'], possible[i % 36])
            self.assertEqual(row['rank'], 1+sum(a['margin'] > row['margin'] for a in final['board']))
        print('Loopback, 32 HTTP workers, 128 seats, 256 locks, zero lost or duplicated, 129th refused.',
              round(time.monotonic()-now, 3), 'seconds')


if __name__ == '__main__':
    unittest.main(verbosity=2)
