'use strict'
// Offline input replay on the assembled page. Canvas draw operations and media
// playback are stubs. This is not evidence of native key or touch handling.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const file=process.argv[2]||path.join(__dirname,'../game/Crowd-Run.html')
const html=fs.readFileSync(file,'utf8'),src=html.split('<script>')[1].split('</script>')[0]
console.log('offline',require('node:crypto').createHash('sha256').update(html).digest('hex'))
const cut=src.indexOf('globalThis.CrowdView=display')
const renderEnd=src.indexOf('})()',cut)+4
if(cut<0)throw Error('Missing view')
const script=new vm.Script(src.slice(0,renderEnd)+
   '\n;Sky=()=>{};wing=()=>{};const ref=CrowdGame;CrowdGame=(...a)=>globalThis.sim=ref(...a);\n'+
   src.slice(renderEnd))
function run(){
  let now=1000,raf,labels=[]
  const make=()=>({style:{},setAttribute(){},matches(){return false},addEventListener(k,f){this[k]=f}})
  const c=new Proxy({createRadialGradient(){return{addColorStop(){}}},createLinearGradient(){return{addColorStop(){}}},fillText(v){labels.push(v)}},{get:(a,k)=>a[k]||(()=>{})})
  const field={width:1600,height:900,getContext:()=>c,getBoundingClientRect(){return{width:1600,height:900,x:0,y:0,top:0,left:0}}}
  const nav={replaceChildren(...b){this.buttons=b}}
  const ann={}, doc={...make(),documentElement:{},getElementById:k=>({c:field,buttons:nav,ann}[k]),createElement:()=>make()}
  const host={document:doc,crypto:{getRandomValues:a=>a.fill(7)},Audio:class{play(){return Promise.resolve()}},performance:{now:()=>now,timeOrigin:0},requestAnimationFrame:f=>raf=f,addEventListener:(k,f)=>host[k]=f}
  script.runInNewContext(host)
  function frame(t){now=t;labels=[];raf(now)}
  function key(k,t,stamp=t){
    now=t
    const e={timeStamp:stamp,key:k,code:'Key'+k,target:field,preventDefault(){}}
    host.keydown(e);host.keyup(e)
  }
  function tap(x,y,t){
    now=t
    const btn=nav.buttons.find(({style:a})=>{
      const l=parseFloat(a.left)*16,v=parseFloat(a.top)*9
      return x>=l&&x<=l+parseFloat(a.width)*16&&y>=v&&y<=v+parseFloat(a.height)*9
    })
    if(btn)btn.pointerdown({button:0,buttons:1,detail:1,pointerType:'touch',pointerId:t,clientX:x,clientY:y,timeStamp:t,target:btn,preventDefault(){}})
    return btn?.textContent
  }
  return {host,ann,doc,s:host.sim.s,frame,key,tap,labels:()=>labels}
}
let bad=0
function check(desc,ok,...info){console.log(ok?'PASS':'FAIL',desc,...info);if(!ok)bad++}
for(const [x,y] of [[260,740],[680,740],[680,668]]){
  const {s,tap,frame}=run()
  const a=tap(x,y,1010);frame(1026)
  const b=tap(x,y,1160)
  check('same point tapped twice '+x+','+y,(y===740&&!a&&!b&&s.page==='ready')||(s.page==='pick'&&!s.locked[0]&&(y!==668||s.mode===2)),a,b,s.locked)
}
{
 const {s,tap,frame,key}=run()
 key('2',1010);frame(1030)
 tap(650,767,1040);tap(1400,767,1040)
 frame(1550)
 check('independent simultaneous touches',s.lines.join('')==='GG',s.lines)
}
{
 const {s,key,frame}=run()
 key('2',1010);frame(1026)
 key('a',1100);key('j',1110)
 frame(1540);frame(2240);frame(2980)
 key('d',3012)
 check('last visible page still fly when pressing D',!s.locked[0],s.page,s.n,s.locked)
}
{
 const {s,key,frame}=run()
 key('2',1010);frame(1026)
 for(let t=1500;t<=6000;t+=500)frame(t)
 frame(6300)
 key('d',6440,6390)
 frame(6450)
 check('key 20ms before deadline, dispatch 30ms after',s.lines[0]==='G'&&!s.auto[0]&&s.auto[1],s.page,s.lines,s.auto)
 frame(7070)
 check('actual impact of delayed gold + automatic bank',s.banks[0].load===200&&s.banks[0].bank===0&&s.banks[1].bank===100,s.banks)
}
{
 const {s,key,frame,host}=run()
 key('2',1010);frame(1026)
 key('d',1100);key('l',1110);frame(1540)
 frame(2150);host.blur()
 frame(2350);frame(3000)
 check('blur freezes just before impact',s.paused&&s.age===610&&s.page==='fly',s.age)
 key('p',3010);frame(3020)
 check('resume reaches timed impact once',!s.paused&&s.banks===s.result.after,s.age)
}

{
 const {s,key,frame}=run()
 key('2',1010);frame(1026)
 for(let t=1500;t<=6000;t+=500)frame(t)
 frame(6300)
 key('d',6440,6410)
 frame(6450);frame(7070)
 check('deadline itself is late',s.auto.every(Boolean)&&s.banks.every(x=>x.bank===100&&x.load===0),s.lines)
}
for(const pair of ['dl','ld','aj','ja']) {
 const {s,key,frame}=run()
 key('2',1010);frame(1026)
 for(const k of pair)key(k,1200)
 frame(1540);frame(2160)
 const bank=pair.includes('d')?0:100
 check('same-frame keyboard '+pair,s.auto.every(x=>!x)&&s.lines.join('')===(bank?'BB':'GG')&&s.banks.every(x=>x.bank===bank&&x.load===0),s.lines)
}
function finish(){
 const sim=run(),{key,s,frame}=sim
 let t=1010
 key('2',t);frame(t+16)
 for(let i=0;i<9;i++){
   key('GBGGBBBBB'[i]==='G'?'d':'a',t+100)
   key('j',t+100)
   frame(t+530);frame(t+1150);frame(t+1850);frame(t+2000)
   t+=2000
 }
 frame(t+500)
 if(s.page!=='edit'||s.current.totals.join()!=='900,1260')throw Error('Did not reach known final')
 return {...sim,t:t+500}
}
{
 const {s,tap,frame,t}=finish()
 const a=tap(1155,805,t+10)
 frame(t+26)
 const b=tap(1155,805,t+160)
 check('double tap race again',s.page==='pick'&&s.mode===2&&s.n===0&&s.locked.every(x=>!x),a,b,s.locked)
 tap(650,767,t+180);tap(1400,767,t+180)
 frame(t+540)
 check('quick different points after race again',s.lines.join('')==='GG',s.lines)
}
{
 const {s,tap,key,frame,t}=finish()
 key('p',t+10);frame(t+26)
 const a=tap(800,510,t+60)
 frame(t+80)
 const b=tap(800,510,t+210)
 check('double tap resume should not flip gate 5',s.page==='edit'&&!s.paused&&s.used===0,a,b,s.used)
}
{
 const {s,tap,key,frame,t}=finish()
 key('p',t+10);frame(t+26)
 const a=tap(800,650,t+60)
 frame(t+80)
 const b=tap(800,650,t+210)
 check('double tap paused home should not launch game',s.page==='ready'&&!s.paused,a,b,s.page)
}
{
 const {s,key,frame,labels,t}=finish()
 key('4',t+10);frame(t+26)
 check('tie is not a win or loss',!s.won&&s.current.lead===0&&!labels().some(x=>/Still behind/i.test(x)),s.current.totals,labels().find(x=>/still behind|tie/i.test(x)))
 key('4',t+210);frame(t+226)
 check('zero flips restores instructions',s.used===0&&!labels().some(x=>/Biggest swing/i.test(x)),labels().find(x=>/Biggest swing|Tap a gate/i.test(x)))
}
{
 const {s,frame,key}=run()
 key('2',1010);frame(1200);key('d',1210,1100);frame(1220)
 check('first gate rejects stale input from before initial paint',!s.locked[0],s.locked)
 key('d',1240);frame(1250)
 check('fresh key at first gate can still lock',s.locked[0],s.locked)
}
{
 const {key,frame,ann,doc}=run()
 key('z',1010);frame(1026)
 check('Chinese ready and document language',doc.documentElement.lang==='zh-CN'&&ann.textContent.includes('挑战高手'))
 key('2',1100);frame(1130)
 const status=ann.textContent
 key('d',1170);frame(1200)
 check('spoken status in Chinese keeps a single locked choice private',status===ann.textContent&&status.includes('第 1 门'),status)
 key('p',1210);frame(1225)
 check('pause has localized resume instructions',ann.textContent.includes('空格继续'))
}
{
 const {s,key,frame,t,ann,doc}=finish()
 key('h',t+10);frame(t+26)
 check('English spoken hint matches engine',s.hint>=0&&ann.textContent.includes('Try gate '+(s.hint+1)+'.'))
 key('z',t+40);frame(t+55)
 check('same hint and deficit in Chinese',ann.textContent.includes('试改第 '+(s.hint+1)+' 门')&&ann.textContent.includes('落后 360 分'))
 for(let i=0;i<s.r.limit&&!s.won;i++){
    let tick=t+100+i*200
    key('h',tick);frame(tick+16)
    key(String(s.hint+1),tick+50);frame(tick+66)
 }
 check('announces the comeback',s.won&&ann.textContent.includes('翻盘成功'),ann.textContent)
 const now=t+100+s.r.limit*200
 key('z',now);frame(now+20)
 check('live language toggle',doc.documentElement.lang==='en'&&ann.textContent.includes('Win.'))
}
if(bad)process.exitCode=1
// Past the deadline, an event arriving after scores are visible cannot roll them back.
{
 const {s,frame,key}=run()
 key('2',1010);frame(1026)
 for(let t=1500;t<=6000;t+=500)frame(t)
 frame(6420);key('d',6440,6390)
 console.log('OBS key predates timeout but dispatched AFTER reveal:',s.lines.join('/'),s.auto)
}
