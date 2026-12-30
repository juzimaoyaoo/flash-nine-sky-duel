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
function verify(g){
 const {s}=g,d=s.defense
 let good=true
 for(let i=0;i<d.targets.length;i++){
   const r=face(d.y^(d.targets[i]?(1<<(d.targets[i]-1)):0))
   assert.equal(r,d.rivals[i])
   const rows=recalc(face(s.code),r)
   same(rows,s.duels[i].rows.map(([a,b])=>[a.bank,a.load,b.bank,b.load]))
   const gap=rows[8][0]-rows[8][2]
   assert.equal(s.results[i],gap)
   if(gap<=0)good=false
 }
 assert.equal(s.won,good)
}
function finish(mode,x='GGBBBBBBB',y='BGGGBGGGG'){
 const g=pilot(),{s,act,frame,wait,point,center,keyboard}=g
 act(String(mode))
 for(let i=0;i<9;i++){
    assert.equal(s.page,'pick');assert.equal(s.n,i)
    const blue=x[i]==='G'?'d':'a',orange=y[i]==='G'?'l':'j'
    if(i%3===0)keyboard(blue);else point(center(blue),i%3===1?'mouse':'touch')
    if(mode===2){if(i%2)keyboard(orange);else point(center(orange),'touch')}
    keyboard(blue==='a'?'d':'a');keyboard(orange==='j'?'l':'j')
    frame(530);assert.equal(s.page,'fly')
    frame(620);wait(850)
 }
 assert.equal(s.page,'edit');assert.equal(s.lines[0],x)
 if(mode===2)assert.equal(s.lines[1],y)
 const row=recalc(...s.lines)[8];same(s.banks.map(b=>b.bank),[row[0],row[2]])
 act('c');assert.equal(s.page,'edit')
 return g
}
function solve(g){
 const {act,s}=g
 for(let i=0;i<4&&!s.won;i++){
   act('h',i%2?'key':'touch')
   assert(s.hint>=0,'missing help')
   act(String(s.hint+1),i%2?'mouse':'key')
   if(s.page==='counter')verify(g)
 }
 assert(s.won)
}
let passed=0,total=0
function test(title,run){total++;try{run();console.log('PASS',title);passed++}catch(e){console.log('FAIL',title,e.message);process.exitCode=1}}
for(const mode of [1,2,3])test('mode '+mode+' all nine gates, rewind, counter, all ledgers, replay, restart',()=>{
 const g=finish(mode),{s,act,wait}=g
 const original=[...s.lines],before=JSON.stringify(s.banks)
 if(mode===2){act('7');act('9');assert.equal(s.current.lead,90)}else solve(g)
 const solved=s.code
 g.double('c','mouse')
 assert.equal(s.page,'counter');assert(!s.drill);assert.equal(s.defense.x,solved);assert.equal(s.moves,0)
 assert.equal(s.defense.side,s.r.side);assert.equal(face(s.defense.y),s.r.rival)
 verify(g);solve(g);verify(g)
 act('i');assert(s.inspect>=0);act('v');act('i');assert.equal(s.inspect,-1)
 same(s.lines,original);assert.equal(JSON.stringify(s.banks),before)
 wait(500);act(' ','touch');assert.equal(s.mode,mode);assert.equal(s.page,'pick')
})
test('same visible canvas commands, buttons, live region and audio for four hidden lane combinations',()=>{
 const shots=[]
 for(const blue of ['a','d'])for(const orange of ['j','l']){
   const g=pilot();g.act('2');g.act(blue,'touch');const one=g.snapshot()
   g.act(orange,'mouse');assert.equal(g.s.page,'pick');same(g.s.lines,['',''])
   shots.push([one,g.snapshot()])
 }
 assert(shots.every(a=>a[0]===shots[0][0]&&a[1]===shots[0][1]))
})
for(const kind of ['touch','mouse'])test(kind+' double taps, stale events, wrong prefix, budget, hint and recovery',()=>{
 const g=pilot(),{s,act,frame,keyboard}=g,early=g.now()
 g.double('c',kind);assert.equal(s.page,'counter');assert.equal(s.moves,0);assert.equal(s.inspect,-1)
 same(s.results,[90,0,-10]);assert.equal(s.won,false);verify(g)
 keyboard('4',early-1);frame();assert.equal(s.moves,0)
 keyboard('1',g.now(),true);frame();assert.equal(s.moves,0)
 act('6',kind);act('h');assert.equal(s.hint,-2);assert.match(g.ann.textContent,/Undo/)
 act('8');act('9');assert.equal(s.used,3);assert(!s.won)
 const snapshot=s.code
 act('3',kind);assert(s.over>0);assert.equal(s.code,snapshot);assert.match(g.words(),/Undo/)
 act('r',kind);assert.equal(s.code,s.defense.x);assert.equal(s.used,0);assert.equal(s.over,0)
 act('h');assert(s.hint>=0);verify(g)
 const oldXY=g.center('1'),oldButton=g.hit(...oldXY)
 g.double('i',kind);assert(s.inspect>=0)
 const previous=s.inspect;g.point(oldXY,kind,oldButton);frame();assert.equal(s.inspect,previous)
 act('i');assert.equal(s.inspect,-1);solve(g);verify(g)
})
function checkReplay(g){
 const {s,ann}=g,d=s.defense
 const row=recalc(face(s.code),d.rivals[s.choice])[s.inspect]
 assert(ann.textContent.includes(row.join(', ')),'wrong announced ledger')
 const lead=row[0]+row[1]-row[2]-row[3]
 const expected=(lead>0?'+':'')+lead
 assert(g.words().includes('LEAD  '+expected)||g.words().includes('分差 '+expected),'wrong visible lead')
}
test('Q/W/E via score taps and keys, V in cards and replay, numeric inspection over all 27 rows',()=>{
 const g=pilot(),{s,act,ann}=g
 act('c')
 const code=s.code
 for(const type of ['key','mouse','touch'])for(const [j,k] of [...'qwe'].entries()){
   act(k,type);assert.equal(s.choice,j);assert.equal(s.code,code)
   assert(ann.textContent.includes(j?'Rival flips gate '+s.defense.targets[j]:'Original rival'))
 }
 act('v');assert.equal(s.choice,0)
 act('i','touch')
 for(let n=0;n<3;n++){
   assert.equal(s.choice,n)
   for(let i=1;i<=9;i++){
      act(String(i),['key','touch','mouse'][i%3]);assert.equal(s.inspect,i-1);checkReplay(g)
   }
   act('v',n===1?'touch':'key')
   assert.equal(s.inspect,(s.defense.targets[s.choice]||9)-1)
 }
 act('r');act('h');act(' ');assert.equal(s.code,code);assert.equal(s.assists,0)
 act('i');assert.equal(s.inspect,-1);assert.equal(s.used,0)
})
test('blur, hidden tab, pause and idle reset from both unfinished and completed inspection',()=>{
 const g=pilot(),{host,s,act,wait,document,frame}=g
 act('c');act('4');act('w');act('i');act('2')
 const before=[s.code,s.inspect,s.choice,s.age]
 host.blur();frame();assert(s.paused);act('v');act('5');wait(1100)
 same([s.code,s.inspect,s.choice,s.age],before)
 document.hidden=true;document.visibilitychange();document.hidden=false;document.visibilitychange();frame()
 act(' ');assert(!s.paused);checkReplay(g)
 act('z');assert.equal(document.documentElement.lang,'zh-CN');assert.match(g.ann.textContent,/返回/)
 act('i');act('r');solve(g);act('i');wait(17500);assert.equal(s.page,'counter')
 act('v','mouse');wait(44000);assert.equal(s.page,'counter');wait(1100);assert.equal(s.page,'ready')
 act('c');assert.equal(s.inspect,-1);assert.equal(s.used,0);wait(45100);assert.equal(s.page,'ready')
})
test('no counter can win: true two-pilot handoff, all ten variants and 90 individual rows',()=>{
 const g=finish(2,'BBBGGBBBB','GGGBBBBBB'),{s,act,wait}=g
 act('3');assert(s.won);act('c')
 assert.equal(s.defense.depth,0);assert(s.won);assert.equal(s.results.length,10)
 verify(g);assert.match(g.words(),/ALL NINE HELD/)
 const code=s.code
 act('1');act('h');act('r');assert.equal(s.code,code);assert.equal(s.used,0)
 const seen=new Set()
 act('i')
 for(let n=0;n<10;n++){
    seen.add(s.choice)
    for(let j=1;j<=9;j++){act(String(j),j%2?'touch':'key');checkReplay(g)}
    act('v',n%2?'mouse':'touch')
 }
 assert.equal(seen.size,10);act('i');assert(s.won);assert.equal(s.code,code)
 wait(17100);assert.equal(s.page,'ready')
})
test('quick move before first painted counter, delayed input from past view, repeated key',()=>{
 const g=pilot(),{s,keyboard,frame,act}=g
 keyboard('c');keyboard('3');frame(150)
 keyboard('4',g.now()-100);frame();assert.equal(s.used,0)
 act('h');const k=String(s.hint+1);keyboard(k);keyboard(k,g.now(),true);frame();assert.equal(s.used,1)
 const u=s.code;act('i');act('i');keyboard('4',g.now()-100);frame();assert.equal(s.code,u)
})
test('route inspection direct Q/W/E keys preserve edits while changing selected rival',()=>{
 const g=pilot(),{act,s}=g
 act('c');act('1');act('i')
 const u=s.code
 for(const [j,k] of [...'qwe'].entries()){
   act(k);assert.equal(s.choice,j);assert.equal(s.inspect,(s.defense.targets[j]||9)-1);checkReplay(g)
 }
 act('i');assert.equal(s.code,u);assert.equal(s.used,1)
})
test('successful card screen only advertises enabled controls',()=>{
 const g=pilot();g.act('c');solve(g)
 assert(!g.words().includes('Tap or use 1–9'));g.act('z');assert(!g.words().includes('按数字 1 到 9 改门'))
})

test('English and Chinese prediction and actual score agree for every step of the three-change practice',()=>{
 for(const lang of ['en','zh-CN']){
    const g=pilot(),{s,act}=g
    if(lang==='zh-CN')act('z')
    act('c')
    for(let i=0;i<3;i++){
      act('h')
      const predicted=s.defense.rivals.map(opp=>{
        const row=recalc(face(s.code^(1<<s.hint)),opp)[8]
        return row[0]-row[2]
      })
      assert(g.ann.textContent.includes(predicted.join(', ')))
      assert(g.words().includes(predicted.map(q=>q>0?'+'+q:String(q)).join('    ')))
      act(String(s.hint+1));same(s.results,predicted)
    }
    assert(s.won)
 }
})
test('two-pilot ordinary rewind H works before C, reset and retry in both locales',()=>{
 const g=finish(2)
 g.act('h');assert.match(g.ann.textContent,/Try gate/)
 g.act('z');g.act('r');g.act('h');assert.match(g.ann.textContent,/试改第/)
 solve(g);g.act('c');verify(g)
})
console.log('groups passed',passed,'of',total,'Simulated inputs. No browser, native audio or human session.')
