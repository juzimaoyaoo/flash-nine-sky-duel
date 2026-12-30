'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs')
require('./game/engine.js');require('./src/core.js');require('./src/stands.js');require('./src/chase.js')
const {cards,open}=Pursuit,stats={},choices=Array(8).fill(0)
let frames=0,paths=0,greedy=0,future=0,rewinds=0,repeats=0
function simulate([u,v]){
 let safe=[0,0],cargo=[0,0],collect=[200,200]
 const lines=[]
 for(let k=0;k<u.length;k++){
   const a=u[k],b=v[k]
   if(a==='G'&&b==='G'){
    if(safe[0]!==safe[1])safe[+(safe[0]>safe[1])]+=250
    cargo=[0,0];collect=[200,200]
   }else for(let i=0;i<2;i++){
     if((i?v:u)[k]==='B'){safe[i]+=100+cargo[i];collect[i]=200;cargo[i]=0}
     else {cargo[i]+=collect[i];collect[i]=Math.min(380,collect[i]+60)}
   }
   if(k===8){safe=safe.map((b,i)=>b+cargo[i]);cargo=[0,0]}
   lines.push([safe[0],cargo[0],safe[1],cargo[1]])
 }
 return lines
}
const keys=x=>x.flatMap(v=>[v.bank,v.load])
function move(g,k){
 const {s}=g,t=Math.max(s.now,s.ready)+100
 assert(g.act(k,t))
 assert(!g.act(k,t+1))
 if(s.phase==='fly'){
  assert(!g.tick(t+959));assert(!g.act(k,t+959))
  assert(g.tick(t+961));assert(!g.act(k,t+964))
 }
}
const logs=[]
for(const d of cards){
 const prev=cards[d.index^1]
 assert.deepEqual(keys(d.start),keys(prev.start))
 assert.notEqual(d.best.word,prev.best.word)
 assert.equal([...d.rival].filter((c,i)=>prev.rival[i]!==c).length,1)
 if(prev.best.word.includes(' '))throw Error()
 if(d.at(prev.best.word).lead>0)repeats++
 if(d.j&&d.repair(prev.best.word)<d.change)future++
 let live=''
 for(let i=0;i<3;i++)live+=d.at(live+'G').lead>d.at(live+'B').lead?'G':'B'
 greedy+=+(d.at(live).lead>0)
 logs.push([d.index+1,d.rival,d.best.word,d.best.lead,d.at(prev.best.word).lead,live,d.at(live).lead])
 for(const [i,h] of d.options.entries()){
   const all=simulate(d.from(h.word))
   assert.deepEqual(keys(d.start),all[5])
   const match=Crowd.ledger(d.from(h.word))
   assert.deepEqual(match.totals,[all[8][0],all[8][2]])
   assert.equal(match.lead,h.lead)
   if(h.lead>0)choices[i]++
   const g=open(d.index)
   for(const [j,m] of [...h.word].entries()){
     move(g,m)
     assert.deepEqual(keys(g.trail().state),all[6+j])
     assert.equal(g.s.gate,Math.min(2,j+1))
     frames++
   }
   assert.equal(g.s.phase,'finish')
   assert.deepEqual(Stand.decode(g.s.attempts[0].code).lines,d.from(h.word))
   if(h.lead<=0){
    const pos=d.repair(h.word)
    assert(d.still(h.word.slice(0,pos))>0&&d.still(h.word.slice(0,pos+1))<=0)
    move(g,'r');assert.equal(g.s.moves,h.word.slice(0,pos))
    for(const m of d.best.word.slice(pos))move(g,m)
    assert(g.s.assisted);assert.equal(g.s.clean,0);rewinds++
   }
   assert.equal(g.trail().lead,d.best.lead)
   move(g,'n')
   assert.equal(g.s.phase,d.index===15?'overall':'ready')
   paths++
 }
}
for(const lag of [8,16,33,100,500,5000]){
 const g=open()
 for(const d of cards){
  if(d.index%2===0)move(g,'h')
  for(const m of d.best.word){
   const t=g.s.now+500
   assert(g.act(m,t))
   for(let dt=0;dt<960+lag;dt+=lag)g.tick(t+dt)
   assert.notEqual(g.s.phase,'fly')
  }
  move(g,'n')
 }
 assert.equal(g.s.completed.length,16);assert.equal(g.s.clean,8)
}
assert.equal(repeats,0);assert.equal(paths,128);assert.equal(rewinds,112)
console.log(JSON.stringify({paths,frames,rewinds,choices,greedy,future,repeats,logs},null,1))
