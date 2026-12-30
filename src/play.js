;(()=>{
'use strict'
const $=id=>document.getElementById(id),say=(id,t)=>$(id).textContent=t
const C=Crowd,game=()=>Pursuit.open(0,performance.now())
let cn=location.hash==='#cn',sound=true,session=game(),impact=false,until=0,last=-1,world=0
const small=matchMedia('(prefers-reduced-motion: reduce)')
const stage=$('sky'),ctx=stage.getContext('2d',{alpha:false})
const audio=Object.fromEntries(Object.entries(/*AUDIO*/).map(([name,uri])=>[name,new Audio(uri)]))
function ring(name){if(!sound)return;let a=audio[name];try{a.currentTime=0;a.volume=.38;a.play().catch(()=>{})}catch{}}
const t=(a,b)=>cn?b:a
const action=k=>k==='G'?t('Gold','冲冠'):t('Bank','存分')
const m=v=>v>0?'+'+v:v<0?'−'+(-v):'0'
function reason(h,end=false){
 if(h.x==='G'&&h.y==='G'){
  const drop=h.state.map(a=>a.load)
  return t('Clash! You lost '+drop[0]+', Orange lost '+drop[1]+'. ','相撞！你丢掉 '+drop[0]+'，橙队丢掉 '+drop[1]+'。')+(h.bonus<0?t('Equal banks. No bonus.','已存分相同，无奖励。'):h.bonus===0?t('Your lower bank earned 250.','你的存分少，补 250。'):t('Orange banked less and gained 250.','橙队存分少，补 250。'))
 }
 if(h.x==='G'&&end)return t('Gold collected. All remaining cargo is now safe.','抢冠成功。冲线后剩余货物全部存入。')
 if(h.x==='G')return t('You took '+(200+60*Math.min(3,h.state[0].streak))+' gold. A clash loses all cargo.','你抢到 '+(200+60*Math.min(3,h.state[0].streak))+' 分货物，相撞会丢掉全部货物。')
 return t('You saved '+(h.state[0].load+100)+'. Orange '+(h.y==='G'?'took gold.':'banked too.'),'你存下 '+(h.state[0].load+100)+' 分。橙队'+(h.y==='G'?'抢了金冠。':'也选择存分。'))
}
function paint(){
 const {s,data,trail}=session,d=data(),h=trail(),ready=s.phase==='ready',fly=s.phase==='fly',over=s.phase==='overall',done=!ready&&!fly
 const n=s.gate,win=h.lead>0,repair=d.repair(s.moves)
 const state=fly?h.steps.at(-1).state:h.state
 const diff=C.sum(state[0])-C.sum(state[1]),track=d.rival[n]
 document.documentElement.lang=cn?'zh-CN':'en'
 say('lang',t('中文','EN'));say('audio',sound?t('Sound on','声音开'):t('Muted','静音'))
 say('points',t('★ '+s.clean+' / 16','★ '+s.clean+' / 16'))
 say('flag',done?t('Finish','终点'):t('Gate '+(7+n)+' / 9','第 '+(7+n)+' 门 · 共 9 门'))
 say('pulse',fly?t('Locked in','已选定'):diff===0?t('Level','打平'):diff<0?t('Behind by '+(-diff),'落后 '+(-diff)):t('Ahead by '+diff,'领先 '+diff))
 for(const [i,id] of ['blue','orange'].entries()){
  const a=state[i]
  say(id,i?t('ORANGE','橙队'):t('YOU · BLUE','你 · 蓝队'))
  say(id+'Score',String(C.sum(a)))
  say(id+'Cargo',t(a.bank+' safe + '+a.load+' cargo','已存 '+a.bank+' ＋ 货物 '+a.load))
 }
 say('eyebrow',t('Pair '+(d.i+1)+' of 8   /   '+(d.j?'Rematch':'First flight'),'第 '+(d.i+1)+' 组，共 8 组　/　'+(d.j?'加赛':'首场')))
 let title,why
 if(over){
   title=t('Eight pairs cleared.','八组全部翻盘！')
   why=t('You won '+s.clean+' of 16 without a hint or a restart. '+s.rewinds+' rewinds in total.','你有 '+s.clean+' 局没有求助或重试就赢了。共回退 '+s.rewinds+' 次。')
 }else if(done){
   title=win?t('Blue wins by '+h.lead+'!','蓝队赢了 '+h.lead+' 分！'):h.lead===0?t('Tied. Take the lead.','平手。再多赢一分。'):t('Short by '+(-h.lead)+'.','还落后 '+(-h.lead)+' 分。')
   why=win?(d.j?t('You beat both versions of the same start.','两场开局相同，你都赢了。'):t('One more run. Orange will change only gate '+(d.change+7)+'. Can you win again?','加赛时橙队只会改第 '+(d.change+7)+' 门。你还能再赢吗？')):
   t('After your '+action(s.moves[repair])+' at gate '+(repair+7)+', even perfect play could only reach '+m(d.still(s.moves.slice(0,repair+1)))+'. Rewind to that choice.','第 '+(repair+7)+' 门选了'+action(s.moves[repair])+'，后面全选对也只能到 '+m(d.still(s.moves.slice(0,repair+1)))+'。回到这一步试试。')
 }else if(fly){
   title=t('Blue goes for ','蓝队选择')+action(s.moves[n])
   why=t('Orange chose '+action(track)+'.','橙队选择'+action(track)+'。')
 }else{
   title=n===0?(d.j?t('One move changed.','橙队只改了一步。'):t('Three gates to win.','还剩三门，帮蓝队翻盘。')):n===1?t('Two gates left.','还剩两门。'):t('Last gate.','最后一门。')
   why=n===0?(d.j?t('Same starting scores. Orange changed gate '+(7+d.change)+'. Earlier moves can matter.','起点相同，橙队改了第 '+(7+d.change)+' 门。你可能需要更早变招。'):t('You fly Blue. Beat Orange by the finish. Bank saves cargo. Take Gold to build a streak.','你是蓝队。存分保住货物，冲冠可连击。终点总分必须高于橙队。')):reason(h.steps.at(-1))
 }
 say('title',title);say('why',why)
 say('path',t('Orange’s plan  /  your moves below','上方橙队计划　/　下方你的操作'))
 for(let i=0;i<3;i++){
  say('g'+i,t('Gate '+(7+i),'第 '+(7+i)+' 门')+(d.j&&i===d.change?' ↺':''))
  say('m'+i,action(d.rival[i]))
  say('a'+i,s.moves[i]?t('You · ','你 · ')+action(s.moves[i]):i===n?t('Your move','轮到你'):'—')
  $('p'+i).classList.toggle('live',!done&&n===i)
 }
 for(const id of ['B','G']){$(id).hidden=done;$(id).disabled=fly}
 for(const id of ['s','r'])$(id).hidden=!done||win
 $('n').hidden=!done||!win||over;$('again').hidden=!over
 $('h').hidden=done;$('h').disabled=fly
 say('bank',t('Bank','存分'));say('grab',t('Gold','冲冠'))
 say('safe',state[0].load?t('Save '+state[0].load+' and add 100','存下 '+state[0].load+'，再加 100'):t('Secure +100','稳拿 100 分'))
 say('cargo',track==='B'?t('Carry +'+(200+60*Math.min(3,state[0].streak)),'带走 '+(200+60*Math.min(3,state[0].streak))+' 分'):t('Clash · drop cargo','相撞 · 双方丢货'))
 say('restart',t('Restart','重飞'));say('all',t('All three gates','从第七门开始'))
 say('rewind',t('Rewind','倒回'));say('redo',t('Back to gate '+(7+repair),'回到第 '+(7+repair)+' 门'))
 say('advance',s.which===15?t('My run','我的成绩'):d.j?t('Next pair →','下一组 →'):t('Rematch →','接受加赛 →'))
 say('go',s.which===15?t('View score','查看结果'):d.j?t('New starting scores','新的起始比分'):t('One move changes','橙队只改一步'))
 say('again',t('Start over','再来一轮'))
 say('h',s.help?t('Hide hint','隐藏提示'):t('Hint','提示'))
 const tip=s.help?(repair!==-1?t('Try rewinding after the finish. Gate '+(7+repair)+' closed the winning line.','第 '+(7+repair)+' 门已错过翻盘机会，飞完可回退。'):t('Try '+action(d.best.word[n])+'.','试试'+action(d.best.word[n])+'。')):
   d.rival.slice(n).includes('G')?t('Both choose Gold? Both lose cargo. Lower safe score gets 250. No bonus on a tie.','双方都冲冠就会相撞丢货。已存分低的一方加 250，同分不加。'):t('Gold grows with each pickup. Cargo is saved at the finish.','连续抢冠越抢越多。过终点自动存入剩下的货物。')
 say('helpcap',done?(over?t('Restart clears this run.','重新开始会清除本轮成绩。'):reason(h.steps.at(-1),true)):tip)
 $('review').hidden=!done
 if(!done)$('review').open=false
 if(done){
  say('replay',t('Check each gate','逐门复盘'))
  $('sheet').replaceChildren()
  for(const [i,line] of h.steps.entries()){
   const el=document.createElement('div');el.className='results';el.textContent=t('Gate '+(7+i)+'  ·  ','第 '+(7+i)+' 门　')+line.after.map(C.sum).join(' / ')+'  ·  '+reason(line,i===2);$('sheet').append(el)
  }
 }
 say('finished',done&&!over?(win&&!s.assisted?'★  ':'')+t('Replay code ','回放码 ')+s.attempts.at(-1).code:'')
 say('rules',t('Scoring, clashes and stars','得分、相撞和星星规则'))
 say('explain',t('Win on your first try without hints. Bank stores all cargo plus 100. Gold adds 200, 260, 320 then 380 each in a streak. A clash clears both streaks and all cargo. If the safe scores differ, the lower one gains 250.','不用提示也不重试，首飞获胜可得星。存分能保住货物再加 100。连续冲冠每次分别增加 200、260、320、此后 380。相撞清空双方的货物和连击，已存分低的一方补 250 分。'))
 say('explain2',t('A total includes unbanked cargo. At gate 9 all cargo is saved. Try a seven-digit finish code at the shared table. These are practice flights.','总分含未存入的货物，第九门后自动入账。把七位回放码输到同屏挑战中就能复现对局。这是练习模式。'))
 say('legend',t('A / D to fly  ·  H for a hint  ·  R to rewind  ·  N to advance','A / D 选择　H 提示　R 倒回　N 继续'))
 say('flight',t('Fly all nine ↗','飞完整九门 ↗'));say('room',t('Host a table ↗','同屏挑战 ↗'))
}
function send(id){
 const now=performance.now()
 if(id==='lang'){cn=!cn;paint();return}
 if(id==='audio'){sound=!sound;paint();return}
 if(id==='again'){
   if(session.s.phase==='overall'&&now>=until){session=game();paint()}
   return
 }
 if(!session.act(id,now))return
 if(session.s.phase==='fly'){impact=false;ring('launch')}
 if(session.s.phase==='overall')until=now+500
 paint()
}
for(const k of ['B','G','s','r','n','h','lang','audio','again'])$(k).addEventListener('click',()=>send(k))
addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
 const key={a:'B',d:'G',n:'n',r:'r',h:'h',s:'s'}[e.key.toLowerCase()]
 if(key){e.preventDefault();send(key)}
})
function step(now){
 const {s,trail}=session
 const fly=s.phase==='fly'
 if(fly&&!impact&&now-s.at>=470){
   impact=true
   const h=trail().steps.at(-1)
   ring(h.x===h.y&&h.x==='G'?'miss':'pass')
 }
 if(session.tick(now)){paint();if(s.phase==='finish'&&trail().lead>0)ring('perfect')}
 const moving=s.phase==='fly',still=small.matches
 const gap=now-last
 if(last<0||moving||fly||(!still&&gap>40)){
   world+=Math.max(0,Math.min(gap,60))*.001*(moving?1.8:1);last=now
   const d=session.data()
   paintChase(ctx,still?0:world,moving&&!still,now-s.at,s.moves[s.gate],d.rival[s.gate],still)
 }
 requestAnimationFrame(step)
}
paint()
requestAnimationFrame(step)
})()
