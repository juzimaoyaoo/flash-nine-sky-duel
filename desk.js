;(()=>{
'use strict'
const local=!CONFIG, host=local||CONFIG.mode==='desk'
const $=id=>document.getElementById(id)
const put=(id,v)=>{$(id).textContent=v}
const show=(id,on)=>{$(id).hidden=!on}
const devices=new Map()
const memoryKey='flashNineRounds-'+(CONFIG?.mode||'demo')
if(!local)try{
 for(const [turn,nums]of JSON.parse(sessionStorage.getItem(memoryKey)||'[]'))
    if(typeof turn==='string'&&Array.isArray(nums))devices.set(turn,nums.filter(n=>Number.isInteger(n)&&n>0&&n<=128))
}catch{}
function keep(id,n){
 const list=devices.get(id)||[]
 if(!list.includes(n))list.push(n)
 devices.set(id,list)
 if(devices.size>2)devices.delete(devices.keys().next().value)
 if(!local)try{sessionStorage.setItem(memoryKey,JSON.stringify([...devices]))}catch{}
}
const rand=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
let seat=rand()
if(!local){
  try{
    const key='flashNineSeat-'+CONFIG.mode
    const prev=sessionStorage.getItem(key)
    if(prev&&/^[0-9a-f]{32}$/.test(prev))seat=prev
    sessionStorage.setItem(key,seat)
  }catch{}
}
let round=null, mask=0, version=0, busy=false, polling=false, online=true, lastRace=''
const bits=m=>m.toString(2).replaceAll('0','').length
const gateNames=m=>[1,2,3,4,5,6,7,8,9].filter(g=>m>>(g-1)&1).join(' + ')
const plus=n=>n>0?'+'+n:String(n)
const position=n=>'Seat '+String(n).padStart(2,'0')
const suffix=n=>n===1?'':'s'
function status(ok){
 online=ok
 $('mode').classList.toggle('warn',!online)
 put('mode',local?'Pass & play · offline':!online?'Reconnecting…':host?'Booth desk · live':'Fan seat · live')
}
function active(){return round&&round.puzzle&&!round.shown}
function canPlay(){return active()&&!round.mine}
function buttons(){
 const lock=busy||!online||!round
 $('open').disabled=lock||!!active()
 $('reveal').disabled=lock||!active()
 $('lock').disabled=lock||!canPlay()||bits(mask)!==round.puzzle.limit
 $('pass').disabled=lock
}
function banner(){
 if(!host)return
 const ready=lastRace?'Latest finish '+lastRace+'. '+(active()?'':'Next race '+$('code').value+'. '):''
 put('hostnote',ready+(local?'Pass one screen between fans. Each lock hides the picks until reveal.':'Fans join at '+CONFIG.url+'   ·   Open on another screen. Only the desk controls the reveal.'))
}
function tile(g){
 const c=round.puzzle,i=g-1
 const own=!!(((c.side?c.orange:c.blue)^mask)>>i&1),other=!!((c.side?c.blue:c.orange)>>i&1),changed=!!(mask>>i&1)
 const b=$('g'+g),a=own?'Gold':'Bank',r=other?'Gold':'Bank'
 b.setAttribute('aria-pressed',String(changed))
 b.setAttribute('aria-label','Gate '+g+' '+a+' vs '+r+(changed?', flipped':''))
 b.innerHTML='<span class=no>0'+g+'</span><svg class="icon '+(own?'gold':'bank')+'" viewBox="0 0 36 32" aria-hidden="true">'+
 (own?'<path fill="currentColor" d="M2 5L11 14L18 3L25 14L34 5L29 24H7ZM7 26H29V29H7Z"/>':'<path fill="none" stroke="currentColor" stroke-width="4" d="M18 3L31 16L18 29L5 16Z"/><path fill="currentColor" d="M18 10L24 16L18 22L12 16Z"/>')+'</svg><strong class="'+(own?'gold':'bank')+'">'+a.toUpperCase()+'</strong><span>vs '+r+'</span>'
}
function updatePicks(warning){
 const n=bits(mask),left=round.puzzle.limit-n
 put('note',warning||(left?'Flip '+left+' more gate'+suffix(left)+'. Your opponent repeats the original route.':'Ready. Tap a lit gate to undo. Lock once for this round.'))
 put('lock','Lock picks · '+n+'/'+round.puzzle.limit)
 $('clear').disabled=!mask||busy
 buttons()
}
function select(g){
 if(!canPlay()||busy)return
 const m=mask^(1<<(g-1))
 if(bits(m)>round.puzzle.limit)return updatePicks('You are out of flips. Tap a lit gate to undo.')
 mask=m
 tile(g);updatePicks()
}
for(let i=1;i<=9;i++){
 const el=document.createElement('button')
 el.className='tile';el.id='g'+i;el.onclick=()=>select(i)
 $('tiles').append(el)
}
function reveal(){
 const rows=round.board,c=round.puzzle
 const mine=rows.find(r=>r.seat===round.mine?.seat)
 const ours=devices.get(round.turn)||[]
 const first=rows[0],top=rows.filter(r=>r.rank===1)
 put('winner',!first?'No picks':first.margin<=0?'The lead survived':top.length===1?position(first.seat)+' wins':top.length+' seats share first')
 put('outcome',(first?'Top margin '+plus(first.margin)+'. ':'')+'Best possible '+plus(c.target)+' at '+gateNames(round.best)+'.')
 if(mine)put('cue',position(mine.seat)+' · #'+mine.rank+' of '+rows.length+' · '+plus(mine.margin)+' points. '+(mine.margin===c.target?'A perfect rescue.':mine.margin>0?'You flipped the result.':'Your jet needs a different line.'))
 const summary=r=>{put('review',position(r.seat)+' flipped '+gateNames(r.mask)+'. '+(c.side?'Orange':'Blue')+' scored '+r.left+' to '+r.right+' ('+plus(r.margin)+'). '+(r.margin===c.target?'Best possible.':(c.target-r.margin)+' points below the best line.'))}
 $('winners').replaceChildren()
 for(const r of rows){
   const line=document.createElement('div')
   line.className='seatline'+(r.rank===1?' win':'')+(ours.includes(r.seat)?' mine':'')
   line.innerHTML='<b>#'+r.rank+'</b><span>'+position(r.seat)+(ours.includes(r.seat)?' *':'')+'</span><button aria-label="Inspect seat '+r.seat+' gates">'+gateNames(r.mask)+'</button><strong>'+plus(r.margin)+'</strong>'
   line.querySelector('button').onclick=()=>summary(r)
   $('winners').append(line)
 }
 if(first)summary(mine||first);else put('review','The host can now open another race.')
}
function display(next){
 const old=round
 round=next
 put('count',round.count+' locked')
 if(old&&old.turn===round.turn&&old.shown===round.shown&&old.mine?.seat===round.mine?.seat){buttons();return}
 mask=0
 const prev=round.previous
 show('previous',!!prev)
 if(prev){
   const owned=devices.get(prev.turn)||[]
   const summary=prev.board.filter(r=>owned.includes(r.seat)).map(r=>position(r.seat)+' #'+r.rank+' ('+plus(r.margin)+')').join(' · ')
   put('lastlabel','Round '+prev.number+' · '+prev.code+' · '+(summary||'Last results')+' · Full list')
   put('history',prev.board.map(r=>'#'+r.rank+' '+position(r.seat)+' '+plus(r.margin)+' at '+gateNames(r.mask)).join('  /  ')||'No picks')
 }
 if(round.mine)keep(round.turn,round.mine.seat)
 const ours=devices.get(round.turn)||[]
 put('mine',ours.length?'This screen *   '+ours.map(position).join(', '):'')
 const c=round.puzzle
 show('setup',host&&!active());show('reveal',host&&active())
 show('play',!!canPlay());show('wait',!!active()&&!!round.mine);show('finish',round.shown);show('empty',!c)
 banner();buttons()
 if(!c){put('intro',host?'Use the film race, pick a twin or fly your own.':'Waiting for the host to open a race. No refresh needed.');return}
 document.body.classList.toggle('orange',!!c.side)
 put('tag','Round '+round.number+'   /   '+c.code+'   /   '+['Two pilots','Auto bank used','Vs CPU'][c.kind])
 put('head',round.shown?'The reveal':(c.scores[0]===c.scores[1]?'Break the tie':c.side?'Rescue Orange':'Rescue Blue'))
 put('cue',round.shown?'Everyone played the same race. Select a set of gates to check the finish.':'Play '+(c.side?'Orange':'Blue')+'. Flip '+c.limit+' gate'+suffix(c.limit)+' to get ahead. Can you reach +'+c.target+'?')
 $('score').innerHTML='<strong>Blue '+c.scores[0]+'</strong><strong>Orange '+c.scores[1]+'</strong>'
 put('state',round.shown?'Final standings':round.mine?'Waiting for reveal':'Tap to flip · 1 through 9')
 if(round.shown){reveal();return}
 if(round.mine){put('seat',position(round.mine.seat));return}
 for(let i=1;i<=9;i++)tile(i)
 updatePicks()
}
async function request(action,extra={}){
 if(busy||action==='watch'&&polling)return
 const read=action==='watch',seq=++version
 if(read)polling=true;else{busy=true;put('message','');buttons()}
 const data={seat,action,...extra}
 if(action==='switch')data.action='watch'
 else if(!read)data.turn=round.turn
 if(action==='open'||action==='show')data.desk=CONFIG?.control
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),4000)
 try{
   let r
   if(local)r=offline(data)
   else{
     const resp=await fetch('/round',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify(data)})
     r=await resp.json()
     if(!resp.ok&&!r.error)throw Error('Service error')
   }
   if(seq!==version)return
   if(r.error){put('message',r.error);return}
   if(!online||round?.turn!==r.turn)put('message','')
   status(true);display(r)
 }catch(error){
   if(seq!==version)return
   if(local)put('message','Check the seven-digit race code.')
   else{status(false);put('message','Connection interrupted. Waiting for the booth to confirm the round.')}
 }finally{
   clearTimeout(timer)
   if(read)polling=false;else busy=false
   buttons()
 }
}
$('clear').onclick=()=>{if(canPlay()&&!busy){mask=0;for(let i=1;i<=9;i++)tile(i);updatePicks()}}
$('lock').onclick=()=>{if(canPlay()&&bits(mask)===round.puzzle.limit)request('pick',{mask})}
$('pass').onclick=()=>{
 if(!active()||!round.mine||busy||!online)return
 seat=rand()
 if(!local)try{sessionStorage.setItem('flashNineSeat-'+CONFIG.mode,seat)}catch{}
 request('switch')
}
$('reveal').onclick=()=>{if(host&&active())request('show')}
$('open').onclick=()=>{
 if(!host||active())return
 const code=$('code').value.trim()
 if(!/^\d{7}$/.test(code))return put('message','Type all seven digits, including initial zeroes.')
 request('open',{code})
}
let manual=false
$('fixture').onchange=()=>{if($('fixture').value){$('code').value=$('fixture').value;manual=true;banner()}}
$('code').oninput=()=>{$('fixture').value='';manual=true;banner()}
$('captured').onclick=()=>{if(lastRace){$('code').value=lastRace;$('fixture').value='';manual=false;banner()}}
function fly(){
 const frame=$('pilot')
 if(!frame){
   const el=document.createElement('iframe')
   el.title='Flash Nine pilot screen';el.id='pilot';el.src=local?'Crowd-Run.html':'/pilot'
   $('pit').append(el)
 }
 const start=$('flight').hidden
 show('flight',start)
 put('race',start?'Hide pilot screen':'Fly a new race')
 if(start)$('pilot').focus()
}
$('race').onclick=fly
window.addEventListener('message',event=>{
 if(local||!host||!$('pilot')||event.origin!==location.origin||event.source!==$('pilot').contentWindow)return
 if(!/^\d{7}$/.test(event.data?.flight))return
 lastRace=event.data.flight
 if(!manual){$('code').value=lastRace;$('fixture').value=''}
 show('captured',true);put('captured','Use '+lastRace)
 banner()
})
window.addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
 if(/^[1-9]$/.test(e.key))select(+e.key)
})
status(true)
show('host',host);show('join',host&&!local);show('classic',local);show('pass',true)
if(host&&!local)$('join').href=CONFIG.url
if(local)$('flight').firstElementChild.textContent='Copy the seven digits at the finish, then type them above. The offline version uses just this screen.'
put('privacy',local?'Offline rehearsal · One screen · No results sent':'Session only · Your gates and an anonymous seat ID go to this booth. No account or prize verification.')
request('watch')
if(!local)setInterval(()=>{if(!document.hidden)request('watch')},1200)
})()
