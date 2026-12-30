"""Independent scorer, then evaluate shortcuts and cross-check official replay interfaces."""
from itertools import product
from pathlib import Path
from collections import Counter,defaultdict
import json, subprocess, sys
root=Path(__file__).resolve().parent
deck=json.loads((root.parent/'deck.json').read_text())
assert len(deck)==8
words=lambda n:[''.join(s) for s in product('BG',repeat=n)]
routes=words(3)
def asword(v,n):
    assert type(v)==int and 0<=v<2**n
    return format(v,'0%db'%n)[::-1].translate(str.maketrans('01','BG'))
def number(s):
    return int(s[::-1].translate(str.maketrans('BG','01')),2)
# Recompute the full race from scratch. A streak has a fixed face value by its length.
cargo=(0,200,460,780,1160,1540,1920,2300,2680,3060)
def race(blue,orange):
    bank=[0,0]
    streak=[0,0]
    frames=[]
    assert len(blue)==len(orange)==9
    for k,pair in enumerate(zip(blue,orange)):
        if pair==('G','G'):
            streak=[0,0]
            if bank[0]!=bank[1]: bank[bank.index(min(bank))]+=250
        else:
            for i,move in enumerate(pair):
                if move=='G': streak[i]+=1
                else:
                    bank[i]+=100+cargo[streak[i]]
                    streak[i]=0
        if k==8:
            bank=[bank[i]+cargo[streak[i]] for i in (0,1)]
        frames.append([[bank[i],0 if k==8 else cargo[streak[i]],streak[i]] for i in (0,1)])
    return frames
def delta(frame):
    a,b=frame
    return sum(a[:2])-sum(b[:2])
cases=[]
trials=[]
for i,(x,y,p,q) in enumerate(deck):
    a,b=asword(x,6),asword(y,6)
    assert bin(p^q).count('1')==1
    for j,n in enumerate((p,q)):
        rival=asword(n,3)
        byprefix={}
        for moves in routes:
            lines=[a+moves,b+rival]
            frames=race(*lines)
            for k,frame in enumerate(frames[5:]):
                path=moves[:k]
                assert byprefix.setdefault(path,delta(frame))==delta(frame)
            code=str(11*(512*number(lines[0])+number(lines[1])+1)).zfill(7)
            trials.append(dict(case=len(cases)+1,moves=moves,lines=lines,code=code,frames=frames))
        valid=[s for s in routes if byprefix[s]==100]
        assert len(valid)==1,(i,j,rival,valid)
        assert byprefix['']<0
        cases.append(dict(pair=i+1,leg=j+1,rival=rival,solution=valid[0],leads=byprefix))
assert len(set(row['code'] for row in trials))==128
def simulate(c,horizon,metric='near',tie='B'):
    path=''
    for k in range(3):
        depth=min(3-k,horizon)
        def cost(s):
            d=c['leads'][path+s]
            return abs(d-100) if metric=='near' else -d
        opts=words(depth)
        best=min(map(cost,opts))
        moves={s[0] for s in opts if cost(s)==best}
        path+=tie if len(moves)>1 else next(iter(moves))
    return path
def hits(strategy):
    return sum(strategy(c)==c['solution'] for c in cases)
def by_feature(key):
    counts=defaultdict(Counter)
    for c in cases: counts[key(c)][c['solution']]+=1
    return dict(hits=sum(max(ct.values()) for ct in counts.values()),table={k:dict(v) for k,v in counts.items()})
def mark(c): return c['solution']
def rival(c): return c['rival']
def invert(s): return s.translate(str.maketrans('BG','GB'))
def first_diff(a,b):
    return next((k+7 for k in range(3) if a[k]!=b[k]),10)
changes=[(first_diff(mark(a),mark(b)),first_diff(rival(a),rival(b))) for a,b in zip(cases[::2],cases[1::2])]
stats={'unique':len(cases),'routes':len(trials),'prefix_lead':[c['leads'][''] for c in cases[::2]],
       'rematch_reuse':sum(a==10 for a,b in changes),'adjust_earlier':sum(a<b for a,b in changes),
       'first_changed_gate_blue_vs_orange':changes,
       'fixed':{w:hits(lambda c:w) for w in routes},
       'fixed_first_two_best_last':{w:sum(mark(c)[:2]==w for c in cases) for w in words(2)},
       'mirror':hits(rival),'opposite':hits(lambda c:invert(rival(c))),
       'best_by_rival_fitted':by_feature(rival),
       'best_by_final_rival_fitted':by_feature(lambda c:rival(c)[-1]),
       'best_by_leg_fitted':by_feature(lambda c:str(c['leg'])),
       'best_by_initial_lead_fitted':by_feature(lambda c:str(c['leads'][''])),
       'solution_positions':[dict(Counter(mark(c)[i] for c in cases)) for i in range(3)],
       'more_than_one_positive_route':sum(sum(c['leads'][w]>0 for w in routes)>1 for c in cases),
       'over_100_possible':sum(max(c['leads'][w] for w in routes)>100 for c in cases)}
for depth in (1,2,3):
    for metric in ('near','maximize'):
        for tie in ('B','G'):
            name=f'{metric}_{depth}_tie_{tie}'
            for c in cases:c[name]=simulate(c,depth,metric,tie)
            stats[name]=hits(lambda c:c[name])
# Which set of per-gate functions of the opponent's concurrent action does best?
maps=['BB','GG','BG','GB']
def local(c,m):
    return ''.join(m[i][int(x=='G')] for i,x in enumerate(rival(c)))
stats['best_local_rule_per_gate_fitted']=max((hits(lambda c:local(c,m)),m) for m in product(maps,repeat=3))
stats['best_local_rule_first_two_best_last_fitted']=max((sum(local(c,m)[:2]==mark(c)[:2] for c in cases),m[:2]) for m in product(maps,repeat=3))
stats['last_gate_only_best_by_opponent']=sum(max(Counter(mark(c)[2] for c in cases if rival(c)[2]==m).values()) for m in 'BG')
stats['repeat_except_final']=sum(a==9 for a,b in changes)
stats['change_only_same_gate_as_opponent']=sum(sum(x!=y for x,y in zip(mark(c),mark(d)))==1 and a==b for c,d,(a,b) in zip(cases[::2],cases[1::2],changes))
stats['last_actions_by_rival']={w:dict(Counter(mark(c)[2] for c in cases if rival(c)[2]==w)) for w in 'BG'}
stats['deck']=deck
stats['overshot']=sum(c['leads'][w]>100 for c in cases for w in routes)
stats['short']=sum(c['leads'][w]<100 for c in cases for w in routes)
def dump(name,data):
    (root/name).write_text(json.dumps(data,indent=2)+'\n')
dump('cases.json',cases)
dump('trials.json',trials)
dump('stats.json',stats)
print(json.dumps(stats))
for c in cases: print(c['pair'],c['leg'],rival(c),mark(c),c['near_1_tie_B'],c['near_2_tie_B'],[c['leads'][w] for w in routes])
if sys.version_info < (3,10):
    raise SystemExit('The original room service requires Python 3.10 or newer.')
sys.dont_write_bytecode=True
sys.path.insert(0,str(root.parents[1]))
from arena import Room
js=json.loads(subprocess.check_output(['node',str(root/'compat.cjs')]))
assert len(js)==len(trials)
room=Room()
host=dict(desk=room.desk,seat='h'*32,turn='')
rewind_stats=Counter()
for k,(trial,ticket) in enumerate(zip(trials,js),1):
    opened=room.process(dict(host,action='open',code=trial['code']),True)
    host['turn']=opened['turn']
    assert opened['number']==k and 'board' not in opened
    if k>1: assert opened['previous']['code']==trials[k-2]['code']
    a,b=map(number,trial['lines'])
    x,y=[f[0] for f in trial['frames'][-1]]
    side=int(x>y)
    mine,foe=(b,a) if side else (a,b)
    # Every possible edited route in the historical room, ranked by the room's original goal.
    wins=[]
    for mask in range(1,512):
        final=race(asword(mine^mask,9),asword(foe,9))[-1]
        if delta(final)>0:wins.append((mask.bit_count(),-delta(final),mask,final))
    budget,neg_goal,best,final=min(wins)
    goal=-neg_goal
    puzzle=dict(code=trial['code'],kind=0,blue=a,orange=b,scores=[x,y],side=side,limit=budget,target=goal)
    assert opened['puzzle']==puzzle
    assert ticket=={k:puzzle[k] for k in ticket}
    pick=room.process(dict(action='pick',seat='f'*32,turn=host['turn'],mask=best),False)
    assert pick['mine']['mask']==best and 'board' not in pick
    reveal=room.process(dict(host,action='show'),True)
    assert reveal['best']==best and reveal['board']==[dict(seat=1,mask=best,margin=goal,left=final[0][0],right=final[1][0],rank=1)]
    rewind_stats[budget]+=1
stats.update(old_room_replays=len(js),old_room_flip_counts=dict(rewind_stats),original_frames_checked=len(js)*9,
             leading_zero=sum(t['code'].startswith('0') for t in trials),alternate_routes=len(js)*511,
             distinct_outcomes=len({tuple(c['leads'][w] for w in routes) for c in cases}),
             distinct_six_gate_states=len({str(t['frames'][5]) for t in trials}))
dump('stats.json',stats)
print('PASS',len(js),'room replays',rewind_stats)
