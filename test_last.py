"""Check every score and replay against the independent booth service."""
from pathlib import Path
import json
import subprocess
import unittest

from arena import Challenge, Room


def node(name):
    return subprocess.check_output(['node',name],cwd=Path(__file__).parent,text=True)


class LastThree(unittest.TestCase):
    def test_all_paths(self):
        stats=json.loads(node('audit-last.cjs'))
        self.assertEqual(stats['paths'],128)
        self.assertEqual(stats['repeats'],0)
        self.assertEqual(stats['rewinds'],112)

    def test_desks(self):
        rows=json.loads(node('tickets.cjs'))
        self.assertEqual(len(rows),128)
        for idx,row in enumerate(rows):
            p=Challenge(row['code'])
            for key in ('scores','side','limit','target'):
                self.assertEqual(p.card[key],row[key])
            left,right=p.card['scores']
            self.assertEqual(left-right,row['margin'])
            room=Room()
            req={'desk':room.desk,'seat':'m'*32,'turn':''}
            shared=room.process(dict(req,action='open',code=row['code']),True)
            self.assertEqual(shared['puzzle'],p.card)
            self.assertNotIn('board',shared)
            req['turn']=shared['turn']
            room.process(dict(action='pick',seat='p'*32,turn=req['turn'],mask=p.best),False)
            result=room.process(dict(req,action='show'), True)
            self.assertEqual(result['board'][0]['margin'],row['target'])
            self.assertEqual(result['board'][0]['rank'],1)

    def test_interaction(self):
        self.assertIn('PASS embedded game 32',node('drive.cjs'))


if __name__=='__main__':
    unittest.main(verbosity=2)
