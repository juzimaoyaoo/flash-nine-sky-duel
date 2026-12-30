'use strict'
// Portable offline test. Instrument only the game reference and drawing/audio sinks.
// The standalone event handlers, buttons, match, scoreboard and captions run as shipped.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict')
const file=process.argv[2]||path.resolve(__dirname,'../game/Crowd-Run.html')
const html=fs.readFileSync(file,'utf8')
console.log('offline',require('node:crypto').createHash('sha256').update(html).digest('hex'))
const page=html.split('<script>')[1].split('</script>')[0]
const p=page.indexOf('})()',page.indexOf('globalThis.CrowdView=display'))+4
const app=new vm.Script(page.slice(0,p)+`
;const gameRef=CrowdGame,viewRef=CrowdView
CrowdGame=(...args)=>globalThis.observed=gameRef(...args)
CrowdView=(...args)=>globalThis.boxes=viewRef(...args)
wing=(ctx,...args)=>report('wing',...args)
Sky=(ctx,...args)=>report('sky',...args)
`+page.slice(p))
const same=(x,y)=>assert.equal(JSON.stringify(x),JSON.stringify(y))
function pilot(seed=767){
 let time=2000,next,draw=[],words=[],tones=[]
 const report=(...args)=>draw.push(args)
 const node=()=>({style:{},setAttribute(k,v){this[k]=v},addEventListener(k,v){this[k]=v}})
 const grad={addColorStop(...a){report('color',...a)}}
 const ctx=new Proxy({createLinearGradient:()=>grad,createRadialGradient:()=>grad,fillText(...args){words.push(args[0]);report('text',...args)}},
   {get:(a,k)=>a[k]||((...args)=>report(k,...args)),set:(a,k,v)=>{report(k,v);a[k]=v;return true}})
 const c={...node(),width:1600,height:900,getContext:()=>ctx},ann={},buttons={replaceChildren(...b){this.nodes=b}}
 const document={...node(),documentElement:{},getElementById:k=>({c,ann,buttons})[k],createElement:node}
 const host={document,report,performance:{now:()=>time},crypto:{getRandomValues:x=>x.fill(seed)},requestAnimationFrame:f=>next=f,
    Audio:class{constructor(url){this.url=url}play(){tones.push(this.url.slice(-100));return Promise.resolve()}},addEventListener(k,f){host[k]=f}}
 app.runInNewContext(host)
 const s=host.observed.s
 function frame(dt=40){
    assert(dt<=800)
    time+=dt;draw=[];words=[];next(time)
 }
 function wait(n){while(n>700){frame(700);n-=700}frame(n)}
 function keyboard(key,stamp=time,repeat=false){
    const e={key,code:'Key'+key,repeat,target:c,timeStamp:stamp,preventDefault(){}}
    host.keydown(e);host.keyup(e)
 }
 function center(k){
    const i=host.boxes.findIndex(q=>q.k===k)
    assert(i>=0,'Missing '+JSON.stringify(k)+' on '+s.page+' '+words.join(' '))
    const b=host.boxes[i]
    return [b.x+b.w/2,b.y+b.h/2]
 }
 function hit(x,y){
    const ux=c.width/100,uy=c.height/100
    const found=buttons.nodes.filter(({style:r})=>x>=ux*parseFloat(r.left)&&x<=ux*(parseFloat(r.left)+parseFloat(r.width))&&y>=uy*parseFloat(r.top)&&y<=uy*(parseFloat(r.top)+parseFloat(r.height)))
    assert(found.length<2,'overlapping controls')
    return found[0]
 }
 function point([x,y],kind='touch',button=hit(x,y),stamp=time){
    if(!button)return
    const e={button:0,buttons:1,clientX:x,clientY:y,pointerType:kind,pointerId:Math.round(x),detail:1,timeStamp:stamp,target:button,preventDefault(){}}
    button.pointerdown(e);button.click(e)
 }
 function act(k,kind='key'){if(kind==='key')keyboard(k);else point(center(k),kind);frame()}
 function double(k,kind){
    const xy=center(k);point(xy,kind);frame(125);point(xy,kind);frame(70)
 }
 function snapshot(){
    return JSON.stringify([draw,buttons.nodes.map(b=>[b.textContent,b['aria-label'],b.style]),ann.textContent,c['aria-label'],tones])
 }
 return {s,host,ann,document,frame,wait,keyboard,act,center,hit,point,double,snapshot,now:()=>time,words:()=>words.join('|')}
}
// Independent settlement for all displayed variants, including terminal automatic deposits.
function recalc(x,y){
 const points=[0,0],loads=[0,0],chain=[0,0],rows=[]
 for(let i=0;i<9;i++){
   const moves=[x[i],y[i]]
   if(moves.join('')==='GG'){
     if(points[0]!==points[1])points[points[0]<points[1]?0:1]+=250
     loads.fill(0);chain.fill(0)
   }else moves.forEach((m,j)=>{
     if(m==='G')loads[j]+=[200,260,320,380][Math.min(chain[j]++,3)]
     else{points[j]+=loads[j]+100;loads[j]=chain[j]=0}
   })
   if(i===8)for(let j=0;j<2;j++){points[j]+=loads[j];loads[j]=0}
   rows.push([points[0],loads[0],points[1],loads[1]])
 }
 return rows
}
const face=m=>Array.from({length:9},(_,i)=>m&(1<<i)?'G':'B').join('')
for(const mode of ['key','touch']){
 const g=pilot(),p=pilot(33)
 const send=k=>g.act(k,mode),doit=k=>p.act(k,mode)
 const feed=s=>{for(const ch of s)send(ch)}
 const grade=g=>g.s.fan.grade
 send('2')
 for(let i=0;i<9;i++){
    send('ddaaaaaaa'[i]);send('jllljllll'[i]);g.frame(570);g.frame(740);g.frame(748)
 }
 const t=g.s.finished
 assert.equal(t,'0022341')
 assert(g.words().replace(/\s/g,'').includes(t))
 g.wait(500);send(' ')
 assert.equal(g.s.page,'pick');assert(g.words().replace(/\s/g,'').includes(t))
 assert.equal(g.s.lastRace,t)
 doit('t');p.wait(500);doit('enter');assert.equal(p.s.warn,'invalid')
 for(const k of '0022342')doit(k)
 doit('enter');assert.equal(p.s.warn,'invalid');assert(!p.s.fan)
 doit('backspace');doit('1')
 assert.equal(p.s.ticket,t);doit('enter')
 const r=p.s.fan.r
 same(r.base.totals,[950,1820])
 assert.equal(r.limit,2)
 assert.equal(p.s.fan.high,170)
 assert.equal(p.s.fan.type,0)
 console.log('PASS',mode,'second offline instance matches host while pilots fly')
 doit('7');doit('enter')
 assert.equal(p.s.warn,'short');assert(!grade(p))
 p.wait(500)
 doit('i');assert.match(p.ann.textContent,/250/);assert(p.s.rules)
 p.keyboard('8');p.keyboard('enter');assert(!grade(p))
 doit('m');doit('z');assert.match(p.ann.textContent,/连/)
 assert(p.s.muted)
 p.wait(500);doit('i')
 assert.equal(p.s.fan.mask,64)
 doit('9');doit('1');assert.equal(p.s.warn,'full')
 assert.equal(p.s.fan.mask,320)
 assert(!p.s.fan.first);assert(!p.s.fan.grade)
 doit('z');assert(!p.ann.textContent.includes('90.'))
 const stale=p.now()-100
 doit('enter')
 assert.deepEqual(Array.from(grade(p).totals),[1000,910])
 p.keyboard('r',stale);p.frame();assert.equal(grade(p).lead,90)
 p.keyboard('enter');assert.equal(p.s.fan.attempts,1)
 p.wait(500);doit('r');doit('2');doit('9');doit('enter')
 assert.equal(grade(p).lead,170)
 p.wait(500);doit('r');doit('1');doit('2');doit('enter')
 assert(grade(p).lead<0)
 assert.equal(p.s.fan.first.lead,90)
 assert.equal(p.s.fan.best.lead,170)
 assert.equal(p.s.fan.attempts,3)
 assert.equal(g.s.lastRace,t)
 console.log('PASS',mode,'locks, bilingual help, stale event, first / best / current')
 p.wait(500);doit('t');p.wait(500);doit('x')
 assert(p.s.fan.example);assert(!p.s.fan.first)
 doit('i');doit('escape');doit('t');assert(!p.s.rules);assert(!p.s.fan)
 send('escape');send('t');send('v')
 assert.equal(g.s.fan.code,t)
 send("t");feed("123");g.keyboard("r");g.frame()
 assert.equal(g.s.ticket,'')
 console.log('PASS',mode,'example, last race, unrelated host unaffected')
}
for(const [mode,auto,expected]of [['1',0,2],['2',1,1],['2',9,-1],['1',9,-1]]){
 const g=pilot()
 g.act(mode)
 for(let i=0;i<9;i++){
    if(i>=auto){g.act('a');if(mode==='2')g.act('j')}
    while(g.s.page==='pick')g.frame(111)
    while(g.s.page==='fly')g.frame(111)
 }
 if(expected<0)assert.equal(g.s.finished,'')
 else assert.equal(g.host.Stand.decode(g.s.finished).type,expected)
 console.log('PASS','race',mode,'timeouts',auto,'type',expected)
}
