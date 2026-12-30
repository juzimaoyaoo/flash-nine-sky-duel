;(()=>{
'use strict'
const field=document.getElementById('c'),c=field.getContext('2d',{alpha:false}),nav=document.getElementById('buttons'),ann=document.getElementById('ann')
const audio=Object.fromEntries(Object.entries(/*SOUNDS*/).map(([key,url])=>[key,new Audio(url)]))
const chime=k=>{try{const a=audio[k];a.currentTime=0;a.volume=.43;a.play().catch(()=>{})}catch{}}
const game=CrowdGame(()=>crypto.getRandomValues(new Uint32Array(1))[0],chime),s=game.s
if(globalThis.location?.hash==='#stands')game.action('t')
let prev=performance.now(),focus='',last='',epoch=0,stamp=prev,lastCall='',slow=0
const held=new Set()
let drawn=-1,entry=null
function press(k,time,pointer){
 const now=performance.now()
 const when=Number.isFinite(time)&&time>0&&time<=now+1?Math.min(time,now):now
 if(k!=='escape'&&(drawn!==epoch||when<stamp-1))return
 if(pointer&&entry&&when-entry.when<=420){
   if(!Number.isFinite(entry.x+entry.y+pointer.clientX+pointer.clientY)||Math.hypot(entry.x-pointer.clientX,entry.y-pointer.clientY)<32)return
 }
 const serial=epoch
 // Settle at the time delivered by the input device, not the end of a slow handler.
 // A new action screen must actually have painted before either pilot can lock.
 advance(Math.max(prev,when))
 if(k!=='escape'&&epoch!==serial)return
 const old=s.serial;game.action(k)
 if(old!==s.serial){
    stamp=now;focus='';epoch++
    entry=pointer?{when,x:pointer.clientX,y:pointer.clientY}:null
 }
}
function advance(now){
 const old=s.serial,dt=Math.max(0,now-prev)
 prev=now
 game.tick(dt)
 if(old!==s.serial){stamp=now;focus='';epoch++}
}
function announce(){
 const cn=s.cn
 if(s.page==='stands')return Stand.voice(s)
 if(s.paused)return cn?'已暂停。按空格继续。':'Paused. Space to resume.'
 if(s.page==='ready'||s.page==='result'){
    const h=s.hand,[a,b]=h.b,clash=h.r==='G'
    const amount=200+60*Math.min(3,(clash?b:a).streak)
    const info=cn?'第 '+h.round+' 道末门。蓝队已存 '+a.bank+'，货物 '+a.load+'。橙队已存 '+b.bank+'，货物 '+b.load+'。橙队将'+(clash?'冲冠，独抢能存下货物再加 '+amount+'。':'存分，蓝队冲冠加 '+amount+'。'):
       'Final gate '+h.round+' of 3. Blue bank '+a.bank+', cargo '+a.load+'. Orange bank '+b.bank+', cargo '+b.load+'. Orange will '+(clash?'go for gold. Alone it banks cargo plus '+amount+'. ':'bank, leaving '+amount+' for Blue. ')
    const options=cn?'按 1 单人挑战，2 同屏双人，3 挑战高手，C 反击练习。':'Press 1 for solo, 2 for two pilots, 3 for pro, C for a counter drill.'
    if(s.page==='ready')return info+(cn?'按 A 存分，保住货物加 100。按 D 冲冠。相撞都丢货，已存较少者加 250，平手无奖。':'A saves cargo plus 100. D takes gold. On a clash both lose cargo. Lower bank gains 250, none if tied. ')+options
    return info+(cn?'你选了 ':'You chose ')+(h.choice?'D':'A')+'. '+h.paths.map((z,i)=>(i?'D ':'A ')+z.a+' / '+z.o).join('. ')+(cn?'。命中 '+h.score+' 次。按 N 下一题。':'. Correct '+h.score+'. N for next. ')+options
 }
 if(s.page==='pick'){
    const [a,b]=s.banks
    if(cn)return '第 '+(s.n+1)+' 门。蓝方存分 '+a.bank+'，携带 '+a.load+'。对方存分 '+b.bank+'，携带 '+b.load+'。'
    return 'Gate '+(s.n+1)+'. Blue bank '+a.bank+', cargo '+a.load+'. Rival bank '+b.bank+', cargo '+b.load
 }
 if(s.page==='counter'){
    const d=s.defense
    const side=d.side?(cn?'橙队':'Orange'):(cn?'蓝队':'Blue')
    const q=d.targets[s.choice],fixed=q?(cn?'对手只改第 '+q+' 门。':'Rival flips gate '+q+'. '):(cn?'对手保持原样。':'Original rival. ')
    if(s.inspect>=0){
        const [a,b]=s.duels[s.choice].rows[s.inspect]
        const row=cn?'第 '+(s.inspect+1)+' 门。已存和携带分别为 ':'Gate '+(s.inspect+1)+'. Bank and cargo '
        const orig=s.duels[0].rows[s.inspect][1]
        const compare=(cn?'。对方含货物原来与现在分别为 ':'. Rival total before and now ')+[orig.bank+orig.load,b.bank+b.load].join(', ')
        return fixed+row+[a.bank,a.load,b.bank,b.load].join(', ')+compare+(cn?'。按 I 返回。':'. I returns to cards.')
    }
    const intro=cn?side+'。三个分差都必须大于零。已改 '+s.used+' 门，最多 '+d.depth+' 门。':'Defend '+side+'. Win all three. '+s.used+' of '+d.depth+' flips. '
    let msg=!d.depth?(cn?'对手任改一门，你都能赢。':'Every single counter fails. '):intro
    msg+=(cn?'分差依次为 ':'Margins ')+s.results.join(', ')+(cn?'。':'. ')+fixed
    if(s.won)msg+=cn?'守住了。':'Lead held. '
    else if(s.over||s.hint===-2)msg+=cn?'撤销或按 R 重置。':'Undo or reset with R.'
    else if(s.hint>=0)msg+=(cn?'试改第 '+(s.hint+1)+' 门。改后分差 ':'Try gate '+(s.hint+1)+'. Next margins ')+d.scores(s.code^1<<s.hint).join(', ')
    return msg
 }
 if(s.page!=='edit')return ''
 const lead=s.current.lead
 let msg=cn?(s.r.side?'橙方':'蓝方')+'翻盘。'+(lead===0?'打平':(lead<0?'落后 ':'领先 ')+Math.abs(lead)+' 分')+'。已改 '+s.used+' 门，限改 '+s.r.limit+' 门。'+(s.won?'翻盘成功。':''):
   'Rewind '+(s.r.side?'Orange':'Blue')+'. Margin '+lead+', '+s.used+' of '+s.r.limit+' moves. '+(s.won?'Win.':'')
 if(!s.won){
    if(s.hint===-2||s.over)msg+=cn?'撤销一处已改选择，或按 R 重置。':'Undo a change or press R to reset.'
    else if(s.hint>=0)msg+=cn?'试改第 '+(s.hint+1)+' 门。':'Try gate '+(s.hint+1)+'.'
 }
 if(s.finished)msg+=(cn?' 看台码 ':' Stands code ')+s.finished.split('').join(' ')
 return msg
}
let format=false
function paint(){
 const fan=s.page==='stands',W=fan?720:1600,H=fan?1280:900
 if(format!==fan){
    format=fan
    field.width=W;field.height=H
    document.getElementById('stage')?.classList.toggle('fan',fan)
 }
 c.setTransform(field.width/W,0,0,field.height/H,0,0)
 const controls=CrowdView(c,s,focus)
 if(drawn!==epoch)stamp=Math.max(stamp,prev)
 drawn=epoch
 const sig=epoch+':'+controls.map(o=>o.label).join(',')
 if(sig!==last){
    last=sig
    if(document.documentElement)document.documentElement.lang=s.cn?'zh-CN':'en'
    field.setAttribute?.('aria-label',fan?(s.cn?'看台挑战，点选门号。':'In the Stands. Select a gate.'):s.cn?'闪电九门。蓝方按 A 存分或 D 冲冠。橙方按 J 存分或 L 冲冠。':'Flash Nine. Blue A bank or D gold. Orange J bank or L gold.')
    const serial=epoch
    nav.replaceChildren(...controls.map(({x,y,w,h,k,label})=>{
        const b=document.createElement('button')
        b.type='button';b.textContent=label;b.setAttribute('aria-label',s.cn&&k==='m'?(s.muted?'打开音效':'关闭音效'):label)
        Object.assign(b.style,{left:x/(W/100)+'%',width:w/(W/100)+'%',top:y/(H/100)+'%',height:h/(H/100)+'%'})
        const act=e=>{e.preventDefault();if(serial===epoch)press(k,e.timeStamp,e)}
        b.addEventListener('pointerdown',e=>{if(e.button===0)act(e)})
        b.addEventListener('click',e=>{if(!e.detail)act(e)})
        b.addEventListener('pointerenter',()=>{focus=k});b.addEventListener('pointerleave',()=>{if(focus===k)focus=''})
        return b
    }))
 }
 const call=announce()
 if(call&&call!==lastCall){ann.textContent=call;lastCall=call}
}
function frame(){
 const now=performance.now()
 if(s.page!=='stands'&&now-prev>38&&now-prev<250&&++slow===24){field.width=1120;field.height=630}
 advance(now);paint();requestAnimationFrame(frame)
}
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
 const k=e.key.toLowerCase()
 if(s.page!=='stands'&&['enter','backspace','x','0'].includes(k))return
 if(!['escape',' ','n','0','t','x','backspace','enter','1','2','3','4','5','6','7','8','9','h','p','c','v','i','q','w','e','m','r','z','a','d','j','l'].includes(k))return
 if((k===' '||k==='enter')&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
 e.preventDefault()
 if(e.repeat||held.has(e.code))return
 held.add(e.code);press(k,e.timeStamp)
})
addEventListener('keyup',e=>held.delete(e.code))
const away=()=>{held.clear();game.pause();focus='';epoch++;stamp=performance.now()}
addEventListener('blur',away)
document.addEventListener('visibilitychange',()=>{if(document.hidden)away();else prev=performance.now()})
paint();requestAnimationFrame(frame)
})()
