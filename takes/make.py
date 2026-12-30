from pathlib import Path as P
import hashlib,json,os
os.chdir(P(__file__).resolve().parent)
base=P('../game/Last-Three.html').read_text()
assert hashlib.sha256(base.encode()).hexdigest()=='2e6702e551f188bb3c52857a7bb1900d2e993061aac5de6ce654ef75f6c3db3f'
def setOne(k,v):
 global base
 assert base.count(k)==1,k
 base=base.replace(k,v)
def line(start,new):
 matches=[a for a in base.splitlines() if a.startswith(start)]
 assert len(matches)==1,(start,len(matches))
 setOne(matches[0],new)
deck=json.loads(P("deck.json").read_text())
assert len(deck)==8
line('const seeds=[[','const seeds='+json.dumps(deck))
line('  const wins=options','  const wins=options.filter(f=>f.lead===100)')
line('  function still(word)',"  function still(word){return Math.min(...options.filter(v=>v.word.startsWith(word)).map(v=>Math.abs(v.lead-100)))}")
setOne('f=trail(),win=f.lead>0','f=trail(),win=f.lead===100')
setOne('win=h.lead>0','win=h.lead===100')
setOne("&&trail().lead>0)ring('perfect')","&&trail().lead===100)ring('perfect')")
setOne('· Last Three</title>','· Photo Finish</title>')
setOne('LAST THREE','PHOTO FINISH')
setOne('</style>',P('camera.css').read_text()+'</style>')
setOne('<div class=scores>','''<div id=mark><span id=cut></span><div class=rail><i id=cursor></i></div><strong id=target></strong></div><div class=scores>''')
line(" say('pulse',",''' say('pulse',m(diff)+t('  /  target +100','  /  目标 +100'))
 const spot=Math.round(50+Math.max(-49,Math.min(49,(diff-100)/8)))
 $('cursor').style.left=spot+'%'
 $('skybox').classList.toggle('hit',done&&win)
 say('cut',done&&win?t('PRINT IT','成片'):diff===100?t('ON MARK','正好'):t('GAP','距目标'))
 say('target',diff===100?t('Exact','命中'):diff>100?t('Over by '+(diff-100),'多 '+(diff-100)+' 分'):t('Need '+(100-diff),'差 '+(100-diff)+' 分'))''')
line("   title=win?",'''   title=win?t('Cut! Exactly +100.','好，正好赢 100 分！'):h.lead>100?t('Too far ahead.','赢得太多了。'):t('Short by '+(100-h.lead)+'.','离目标还差 '+(100-h.lead)+' 分。')''')
line("   why=win?",'''   why=win?(d.j?t('You matched both shots. Keep the same lead on a new track.','两次都拍到了。下一组换条赛道。'):t('Shoot it again. Orange will change gate '+(d.change+7)+'. Keep the lead at exactly 100.','再拍一条。橙队只改第 '+(d.change+7)+' 门，终点还要正好赢 100 分。')):''')
line("   t('After your ",'''   t('After '+action(s.moves[repair])+' at gate '+(repair+7)+', even the closest finish was '+d.still(s.moves.slice(0,repair+1))+' points off. Rewind there.','第 '+(repair+7)+' 门选了'+action(s.moves[repair])+'，之后怎么飞最少也会偏 '+d.still(s.moves.slice(0,repair+1))+' 分。回到这一门再试。')''')
line("   title=n===0?",'''   title=n===0?(d.j?t('One change. Same shot.','再拍一次，橙队变招了。'):t('Win by exactly 100.','正好赢 100 分。')):n===1?t('Two gates left.','还剩两门。'):t('Hit the mark.','最后一门，对准刻度。')''')
line("   why=n===0?",'''   why=n===0?(d.j?t('Orange changed gate '+(7+d.change)+'. The finish still has to match the first take.','橙队换了第 '+(7+d.change)+' 门的选择，两次冲线分差要完全一致。'):t('Fly Blue for a film crew. The script says Blue finishes 100 ahead. A bigger win ruins the shot.','你替蓝队拍一场飞行戏。剧本要求冲线时领先橙队 100 分，赢多了也要重拍。')):reason(h.steps.at(-1))''')
setOne("t('Eight pairs cleared.','八组全部翻盘！')","t('That’s a wrap!','八场都拍好了！')")
setOne("t('You won '+s.clean+' of 16 without a hint or a restart. '","t('You hit the target in '+s.clean+' of 16 shots without a hint or a restart. '")
setOne('局没有求助或重试就赢了。','次没有求助或重试就命中。')
setOne(' closed the winning line.', ' put +100 out of reach.')
setOne('已错过翻盘机会','已错过 +100')
setOne('Win on your first try without hints.', 'Hit exactly +100 on your first try without hints.')
setOne('不用提示也不重试，首飞获胜可得星。','不用提示也不重试，第一次就正好赢 100 分可得星。')
setOne('Try a seven-digit finish code at the shared table. These are practice flights.', 'The replay code restores the scores at the shared table. There, either side can win by any margin.')
setOne('把七位回放码输到同屏挑战中就能复现对局。这是练习模式。','七位回放码能在同屏挑战中还原比分。同屏按普通胜负规则玩。')
setOne('href="Crowd-Run.html"','href="../Crowd-Run.html"')
setOne('href="Crowd-Final.html"','href="../Crowd-Final.html"')
setOne("say('restart',t('Restart','重飞'))","say('restart',t('Retake','重拍'))")
setOne("t('Rematch →','接受加赛 →')","t('Take two →','再拍一次 →')")
setOne("t('Pair '+(d.i+1)+' of 8   /   '+(d.j?'Rematch':'First flight'),'第 '+(d.i+1)+' 组，共 8 组　/　'+(d.j?'加赛':'首场'))","t('Scene '+(d.i+1)+' of 8   /   Take '+(1+d.j),'第 '+(d.i+1)+' 场，共 8 场　/　第 '+(d.j+1)+' 条')")
P('Photo-Finish.html').write_text(base)
print(hashlib.sha256(base.encode()).hexdigest())
