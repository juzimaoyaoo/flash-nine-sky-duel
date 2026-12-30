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
    const found=buttons.nodes.filter(({style:r})=>x>=16*parseFloat(r.left)&&x<=16*(parseFloat(r.left)+parseFloat(r.width))&&y>=9*parseFloat(r.top)&&y<=9*(parseFloat(r.top)+parseFloat(r.height)))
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
// Enumerate all prefixes with an independent scorer. Do not trust the deck IDs,
// side assignments, legal-move test, or the totals used to render the results.
const g=pilot(),api=g.host.LastGate,live=new Map()
const key=(b,k)=>b.join(',')+k
let streams=0
for(let x=0;x<256;x++)for(let y=0;y<512;y++){
   const a=face(x),o=face(y),p=recalc(a,o),q=recalc(a.slice(0,8)+'G',o)
   streams++
   const gaps=[p,q].map(t=>t[8][0]-t[8][2])
   if(Math.max(...gaps)>0&&Math.min(...gaps)<=0)live.set(key(p[7],o[8]),gaps)
}
assert.equal(streams,131072);assert.equal(live.size,2248);assert.equal(api.size,live.size)
const bins=[0,0],seen=new Set()
for(let i=0;i<api.size;i++){
 const h=api.card(i)
 const b=h.b.flatMap(a=>[a.bank,a.load])
 const p=key(b,h.r)
 assert(!seen.has(p));seen.add(p)
 same(live.get(p),h.paths.map(x=>x.gap))
 for(let j=0;j<2;j++){
    const rows=recalc(h.x+'BG'[j],h.y+h.r),v=h.paths[j]
    same(rows[7],b)
    same(rows[8],[v.a,0,v.o,0])
    if(v.gap>0)bins[j]++
 }
}
same(bins,[695,1553])
console.log('PASS',streams,'histories.',seen.size,'different finishes.',bins,'unique bank or gold wins.',api.size*2,'settlements')
let n=0,bit=0,words=0
const shoe=api.deal(()=> (++words%2===1 ? (bit<<31) : (Math.imul(++n,3266489917)>>>0))>>>0)
const ids=new Set()
for(let i=0;i<1390;i++){
   bit=i%2
   const h=i?shoe.draw():shoe.home()
   assert.equal(h.round,i%3+1)
   if(i>=3)assert.ok(h.paths[bit].gap>0)
   assert(!ids.has(h.i));ids.add(h.i)
   shoe.settle(h,h.paths[0].gap>0?0:1);shoe.settle(h,0)
   assert.equal(h.score,h.round)
}
console.log('PASS',ids.size,'unique choices in alternating bag test. Forced bit tested both ways.')
for(let k=0;k<8;k++){
 const u=pilot(),{s,act,frame,wait,ann}=u
 if(k%2)act('z')
 const pick=k%3===0?'key':k%3===1?'touch':'mouse'
 for(let i=0;i<3;i++){
    wait(580)
    assert.equal(s.page,'ready');assert.equal(s.hand.i,i)
    assert(ann.textContent.includes(i===2?'260':'200'))
    const j=k>>i&1
    act('ad'[j],pick);act('ad'[1-j],pick==='key'?'key':'key')
    assert.equal(s.hand.choice,j);assert.equal(s.page,'finale')
    u.host.blur();frame();assert(s.paused);wait(810)
    assert.equal(s.page,'finale');act('p');wait(740)
    assert.equal(s.page,'result');assert(ann.textContent.includes('A '+s.hand.paths[0].a))
    const tally=[0,1,1].filter((a,l)=>l<=i&&a===(k>>l&1)).length
    assert.equal(s.hand.score,tally)
    act('n',pick)
 }
 assert.equal(s.hand.round,1);assert.equal(s.hand.score,0);assert(s.hand.i>=3)
 wait(90100);assert.equal(s.hand.i,0)
 act('d');wait(46100);assert.equal(s.page,'ready')
 act('a');wait(1000);act('2',pick)
 assert.equal(s.page,'pick');assert.equal(s.mode,2);assert.equal(s.locked[0],false)
}
console.log('PASS 8 introduction paths, both languages, loss of focus, keyboard, simulated taps, clean restart and two-player skip')
