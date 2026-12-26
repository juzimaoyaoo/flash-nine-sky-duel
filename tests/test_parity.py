"""Check the shipped JS engine against the real Python desk, using only loopback."""
from __future__ import annotations

import datetime as dt
import http.client
import json
import os
import subprocess
import sys
import tempfile
import threading
import unittest
from collections import Counter
from contextlib import closing
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT))
import booth


class ReplayParity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        node = os.getenv('FLASHNINE_NODE', 'node')
        raw = subprocess.check_output([node, str(HERE / 'vectors.cjs')], cwd=ROOT, timeout=30)
        cls.dataset = json.loads(raw)
        cls.cases = cls.dataset['rows']

    def test_01_course_clock_inputs(self):
        self.assertEqual(len(self.cases), 1280)
        self.assertEqual(Counter(v['mode'] for v in self.cases),
                         Counter(boundary=320, solo=320, duel=320, echo=320))
        self.assertEqual(tuple(self.dataset['gates']), booth.GATES)
        self.assertEqual(self.dataset['starts'], [sum(g + 500 for g in booth.GATES[:i]) for i in range(9)])
        self.assertEqual(self.dataset['duration'], sum(g + 500 for g in booth.GATES))
        self.assertEqual(len(set(v['live']['run']['id'] for v in self.cases)), 1280)
        seeds = {v['live']['run']['seed'] for v in self.cases}
        self.assertTrue({1, 42, 2147483647, 2147483648, 4294967295} <= seeds)
        seen = [set() for _ in range(9)]
        for case in self.cases:
            live = case['live']
            if case['mode'] == 'boundary':
                for i, tap in enumerate(live['run']['players'][0]['taps']):
                    if not tap:
                        seen[i].add(None)
                    elif tap[0] == live['lanes'][i]:
                        seen[i].add(tap[1])
        for i, gate in enumerate(booth.GATES):
            self.assertTrue({None, 0, 449, 450, 451, gate - 381, gate - 380, gate - 379,
                             gate - 161, gate - 160, gate - 159, gate - 1, gate} <= seen[i])

    def check_trace(self, trace):
        run = trace['run']
        lanes = booth.course(run['seed'])
        self.assertEqual(lanes, trace['lanes'])
        players = run['players']
        self.assertEqual(len(players), len(trace['pilots']))
        # Evaluate one gate at a time through the real, unmodified server
        # validator. Then submit each prefix to check the running totals.
        for side, pilot in enumerate(players):
            expected = trace['pilots'][side]
            self.assertEqual(len(expected['awards']), 9)
            self.assertEqual(len(expected['progress']), 9)
            for i, tap in enumerate(pilot['taps']):
                isolated = [None] * 9
                isolated[i] = tap
                single = dict(run, players=[dict(pilot, taps=isolated)])
                detail = booth.score_run(single)[0]
                award = expected['awards'][i]
                self.assertEqual(detail['points'], award[0])
                self.assertEqual(detail['hits'], int(award[0] > 0))
                self.assertEqual(detail['perfect'], int(award[1] == 'PERFECT'))
                if detail['hits']:
                    self.assertEqual(detail['mean'], award[2])
                    self.assertEqual(award[1], {300: 'PERFECT', 180: 'GREAT', 100: 'SAFE'}[detail['points']])
                else:
                    self.assertEqual(detail['mean'], 9999)
                    reason = 'MISSED' if tap is None else ('TOO SOON' if tap[1] < 450 else 'OFF LINE')
                    self.assertEqual(award[1], reason)
                prefix = pilot['taps'][:i + 1] + [None] * (8 - i)
                now = booth.score_run(dict(run, players=[dict(pilot, taps=prefix)]))[0]
                self.assertEqual([now[k] for k in ('points', 'hits', 'perfect', 'mean')], expected['progress'][i])
        all_scores = booth.score_run(run)
        self.assertEqual(all_scores, [p['final'] for p in trace['pilots']])
        return all_scores

    def test_02_ring_prefix_final_and_ghost(self):
        live_pilots = ghosts = echo_clones = 0
        wins = Counter()
        for index, case in enumerate(self.cases):
            with self.subTest(index=index, mode=case['mode']):
                scores = self.check_trace(case['live'])
                live_pilots += len(scores)
                if case['mode'] != 'echo':
                    self.assertIsNone(case['ghost'])
                    continue
                ghost = case['ghost']
                last = self.cases[index - 1]
                self.assertEqual(last['mode'], 'duel')
                old = last['live']['run']
                winner = min(booth.score_run(old),
                             key=lambda r: (-r['points'], -r['perfect'], r['mean'], r['side']))['side']
                wins[winner] += 1
                self.assertEqual(ghost['run'], dict(old, players=[old['players'][winner]]))
                self.assertEqual(len(scores), 1)
                self.assertEqual(case['live']['lanes'], ghost['lanes'])
                self.assertEqual(case['live']['run']['seed'], old['seed'])
                self.assertNotEqual(scores[0]['id'], old['id'])
                ghost_score = self.check_trace(ghost)[0]
                self.assertEqual(ghost_score, dict(booth.score_run(old)[winner], side=0))
                if case['live']['run']['players'][0]['taps'] == ghost['run']['players'][0]['taps']:
                    for k in ('points', 'perfect', 'mean', 'hits'):
                        self.assertEqual(ghost_score[k], scores[0][k])
                    echo_clones += 1
                ghosts += 1
        self.assertEqual((live_pilots, ghosts), (1600, 320))
        self.assertTrue(wins[0] > 0 and wins[1] > 0)
        self.assertGreaterEqual(echo_clones, 107)
        print(f'Parity: {len(self.cases)} flights, {live_pilots} live pilot traces, {ghosts} ghost traces '
              f'({wins[0]} left winners, {wins[1]} right winners), {echo_clones} exact rematches, '
              f'{(live_pilots + ghosts) * 9} individual gate checks and running totals.')

    def test_03_real_loopback_board(self):
        # Temporary storage is separate from both the shipped game and event data.
        scratch = Path(os.getenv('FLASHNINE_QA_DIR') or ROOT.parent / 'BoothQA')
        scratch.mkdir(exist_ok=True)
        temp = tempfile.TemporaryDirectory(dir=scratch)
        self.addCleanup(temp.cleanup)
        path = Path(temp.name)
        timestamp = self.cases[0]['at']

        def now():
            return dt.datetime.fromtimestamp(timestamp / 1000).astimezone()

        server = booth.create_server(path, port=0, clock=now)
        self.addCleanup(server.server_close)
        thread = threading.Thread(target=server.serve_forever, kwargs={'poll_interval': .015}, daemon=True)
        thread.start()
        self.addCleanup(thread.join, 2)
        self.addCleanup(server.shutdown)
        origin = f'http://127.0.0.1:{server.server_port}'

        def api(payload=None, status=200):
            with closing(http.client.HTTPConnection('127.0.0.1', server.server_port, timeout=8)) as conn:
                headers = {'Origin': origin, 'Sec-Fetch-Site': 'same-origin'}
                if payload is None:
                    conn.request('GET', '/api/board', headers=headers)
                else:
                    headers['Content-Type'] = 'application/json'
                    body = json.dumps(payload, separators=(',', ':')).encode('utf-8')
                    conn.request('POST', '/api/run', body=body, headers=headers)
                res = conn.getresponse()
                self.assertEqual(res.status, status)
                raw = res.read()
            return json.loads(raw)

        self.assertEqual(api(), dict(day=self.dataset['day'], scores=[], plays=0))
        for count, case in enumerate(self.cases, 1):
            timestamp = case['at']
            run = case['live']['run']
            expected = case['board']
            self.assertEqual(expected['plays'], count)
            self.assertEqual(api(run), expected, f'upload mismatch on flight {count}')
            self.assertEqual(api(), expected, f'second screen mismatch on flight {count}')
        self.assertGreater(len(self.cases), 0)
        last = self.cases[-1]
        expected = last['board']
        # An old flight must stay idempotent even after falling off the board.
        self.assertFalse(any(r['id'] == self.cases[0]['live']['run']['id'] for r in expected['scores']))
        self.assertEqual(api(self.cases[0]['live']['run']), expected)
        self.assertEqual(api(last['live']['run']), expected)
        # A duel winner rendered as a ghost still carries the original ID.
        # Reposting just the ghost would change the original two-pilot replay.
        self.assertIn('error', api(last['ghost']['run'], 409))
        self.assertEqual(api(), expected)
        self.assertEqual(booth.Booth(path, now).board(), expected)
        print('HTTP: all 1,280 real engine POSTs and 1,280 GET snapshots match Flight.merge. '
              'Two retries, a rejected ghost-only post and a database reopen preserved the board.')


if __name__ == '__main__':
    unittest.main()
