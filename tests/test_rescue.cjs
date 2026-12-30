'use strict'
const assert=require('node:assert/strict')
const {groups,race}=require('./roster.cjs')
require('../game/engine.js')
function bank(a,b){
 let total=0,cargo=0,n=0
 for(let i=0;i<9;i++){
  if(a[i]==='G'&&b[i]!=='G'){cargo+=Math.min(380,200+60*n++);continue}
  if(a[i]==='B')total+=cargo+100
  cargo=n=0
 }
 return total+cargo
}
const totals=([a,b])=>[bank(a,b),bank(b,a)]
const margin=t=>bank(...t)-bank(t[1],t[0])
const change=([a,b],i,x)=>[a.slice(0,i)+x+a.slice(i+1),b]
const cmd=(g,lane)=>g.safe===lane?'B':g.crown===lane?'G':'X'
const code=x=>({CLASH:'G',CROWN:'G',BANK:'B',IDLE:'-',STORM:'X'})[x.what]
let paths=0
function validate(p){
 const {choices:t,seed,options,opener:o}=p
 const before=JSON.stringify(p)
 assert.equal(options.filter(x=>x.after.lead>0).length,1)
 assert.equal(new Set(options.map(x=>x.i)).size,3)
 for(let i=0;i<9;i++){
   if(t[0][i]==='-'||t[1][i]==='-')continue
   for(const x of 'GBX')assert(margin(change(t,i,x))<=0)
 }
 for(const [j,e] of options.entries()){
  assert(o.i<e.i)
  assert(e.to!==e.from&&o.to!==o.from)
  const a=Flip.runway(p,j,true),b=Flip.runway(p,j)
  assert.deepEqual(a.route,Crown.circuit(seed));assert.deepEqual(b.route,a.route)
  assert.deepEqual(o.after.totals,totals(change(t,o.i,o.to)))
  for(const left of [0,1,2])for(const right of [0,1,2]){
    const first=cmd(a.route[o.i],left),last=cmd(b.route[e.i],right)
    const expected=change(change(t,o.i,first),e.i,last)
    const r=Flip.settle(p,j,right,left)
    assert.deepEqual(r.after.totals,totals(expected))
    assert.equal(r.after.lead,margin(expected))
    for(let n=0;n<2;n++)assert.equal(r.after.rows.map(row=>code(row[n])).join(''),expected[n])
    assert.equal(r.match,left===a.target&&right===b.target)
    assert.equal(r.won,r.match&&margin(expected)>0)
    if(r.match)assert.deepEqual(r.after,e.after)
    paths++
  }
 }
 assert.equal(JSON.stringify(p),before)
}
for(const sample of [null,1,[],[null,3],['---------','GGGGGGGGG'],['--BB--GGB','XBGGGGGGG'],['BBBBBBBBB','BBBBBBBBB']])assert.equal(Flip.rescue(sample,1),null)
let evaluated=0
for(const start of [1,20001]){
 let old=0,extra=0,total=0,tied=0
 for(let j=0;j<groups.length;j++){
  let a=0,b=0,n=0,eq=0
  const seen=new Set()
  for(let i=start;i<start+1024;i++){
    const t=race(i,j)
    seen.add(t.join('/'))
    const last=Flip.build(t,i,'LAST RACE')
    if(!margin(t)){eq++;assert(!last);assert(!Flip.rescue(t,i));continue}
    n++
    if(last){a++;continue}
    const p=Flip.rescue(t,i)
    if(!p)continue
    assert.equal(p.source,'LAST RACE')
    assert.deepEqual(p.choices,margin(t)>0?t.slice().reverse():t)
    if(start===20001||i<start+12)validate(p)
    else assert(p.options.some(e=>e.after.lead>0))
    b++
  }
  assert(b>0);old+=a;extra+=b;total+=n;tied+=eq;evaluated+=1024
  console.log(groups[j],JSON.stringify({patterns:seen.size,nonTie:n,ties:eq,single:a,pair:b,either:a+b}))
 }
 assert(extra>total*.1)
 console.log(JSON.stringify({start,total,tied,old,extra,both:old+extra,from:old/total,to:(old+extra)/total}))
}
console.log('PASS original rival, 7 unchanged decisions, independent scoring across',paths,'paired outcomes.',evaluated,'simulated games including ties.')
