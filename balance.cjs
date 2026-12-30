'use strict'
require('./game/engine.js')
require('./src/core.js')
const Q=Crowd,A=require('node:assert/strict')
const paths=Array.from({length:512},(_,i)=>Q.face(i)),bits=paths.map(t=>t.split('G').length-1)
function inspect(x,y){
 let u=0,v=0,a=0,b=0,m=0,n=0,rows=[]
 for(let i=0;i<9;i++){
  let du=0,dv=0
  if(x[i]===y[i]&&x[i]==='G'){
   if(u<v)u+=(du=250)
   else if(v<u)v+=(dv=250)
   a=b=m=n=0
  }else{
   if(x[i]==='B'){u+=100+a;a=m=0}
   else a+=[200,260,320,380][Math.min(m++,3)]
   if(y[i]==='B'){v+=100+b;b=n=0}
   else b+=[200,260,320,380][Math.min(n++,3)]
  }
  if(i===8){u+=a;v+=b;a=b=0}
  rows.push([u,v,a,b,du,dv])
 }
 return {rows,lead:u-v}
}
const log=Array(11).fill(0),tied=Array(11).fill(0)
let least=512,weak='',best=0,most='',checks=0,tips=0,total=0,canonical=0
for(let z=0;z<512;z++){
 const y=paths[z],d=Q.chalk(y)
 const results=paths.map(x=>inspect(x,y))
 const loss=results.filter(r=>r.lead>0).length,w=results.filter(r=>r.lead<0).length
 if(loss<least){least=loss;weak=y}
 if(w>best){best=w;most=y}
 if(y==='GBGBGBGBG'){canonical={wins:w,losses:loss,ties:512-w-loss}}
 for(let m=0;m<512;m++){
   const seed=777777+z*512+m
   const x=paths[m],r=results[m],g=Q.ledger([x,y],seed)
   total++
   A.equal(g.lead,r.lead);A.equal(d.scores[m],r.lead)
   for(let i=0;i<9;i++){
    const [a,b]=g.rows[i]
    const row=r.rows[i]
    const facts=[a.bank,b.bank,a.load,b.load,a.bonus,b.bonus]
    for(let j=0;j<6;j++)A.equal(facts[j],row[j])
    checks++
   }
   if(r.lead>0)continue
   let target=10,high=-1
   for(let k=0;k<512;k++){
    if(results[k].lead<=0)continue
    const need=bits[k^m]
    if(need<target){target=need;high=results[k].lead}
    else if(need===target)high=Math.max(high,results[k].lead)
   }
   A.equal(d.dist[m],target);A.equal(results[d.plan[m]].lead,high)
   A.equal(bits[d.plan[m]^m],target)
   if(r.lead<0)log[target]+=2;else tied[target]++
   const puzzle=Q.rewind(z%2?[x,y]:[y,x],seed)
   if(!r.lead&&z%2===0)continue
   A.equal(puzzle.limit,target)
   A.equal(puzzle.base.lead,r.lead)
   let q=m
   for(let k=0;k<target;k++){
     A.equal(puzzle.notice(q),'LIVE')
     const hint=puzzle.hint(q)
     A(hint>=0&&hint<9);q^=1<<hint
     A.equal(bits[q^m],k+1);tips++
   }
   A.equal(puzzle.notice(q),'WIN');A(puzzle.value(q).lead>0)
 }
}
A(least>0);A.equal(log.reduce((s,t)=>s+t)+tied.reduce((s,t)=>s+t),262144)
console.log(JSON.stringify({total,checks,tips,least,weak,best,most,canonical,nonTies:log,ties:tied}))
for(let hard of [false,true]){
 let scores=[],ties=[]
 for(const a of paths){
 let w=0,t=0
 for(let seed=800400;seed<800912;seed++){
  let h=['',''],p=[Q.init(),Q.init()]
  for(const d of a){
   let v=Q.rival(seed,h,p,hard)
   p=Q.step(p,d,v).after;h[0]+=d;h[1]+=v
  }
  let j=Q.sum(p[0])-Q.sum(p[1]);w+=j>0;t+=j===0
 }
 scores.push(w);ties.push(t)
 }
 const m=Math.max(...scores),idx=scores.indexOf(m)
 console.log(hard?'pro':'training','best fixed sequence',paths[idx],m,'ties',ties[idx],'among 512 seeds. All wins and ties / 262144',scores.reduce((a,b)=>a+b),ties.reduce((a,b)=>a+b))
}
console.log('PASS exhaustive nine-gate records and independent scoring. Uniform enumerations only.')
