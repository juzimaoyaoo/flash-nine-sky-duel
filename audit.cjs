'use strict'
require('./game/engine.js')
require('./src/core.js')
require('./src/counter.js')
const A=require('node:assert/strict')
const ids=Array.from({length:512},(_,i)=>i)
const n=ids.map(i=>i.toString(2).split('1').length-1)
// An independent calculation on masks. Each row is the player's score difference.
function margin(x,y){
 let u=0,v=0,a=0,b=0,j=0,k=0
 for(let i=1;i<=256;i*=2){
    if((x&i)&&(y&i)){
        if(u<v)u+=250
        else if(u>v)v+=250
        a=b=j=k=0
    }else{
        if(x&i)a+=[200,260,320,380][Math.min(j++,3)]
        else{u+=a+100;a=j=0}
        if(y&i)b+=[200,260,320,380][Math.min(k++,3)]
        else{v+=b+100;b=k=0}
    }
 }
 return u+a-v-b
}
const table=ids.map(y=>ids.map(x=>margin(x,y)))
let all=0,plans=0,advances=0,first=0,strict=0,ties=0,blind=0,instant=0,random=0,blindBest=0
const stats=()=>[0,0,0,0],edits=stats(),alone=stats(),hintFirst=stats(),weight=stats()
const bymask=ids.map(()=>0)
for(let y of ids){
 const scores=table[y],T=Counter.book(y)
 const cols=Array.from({length:10},(_,i)=>table[i?y^2**(i-1):y])
 const firstPlans=Crowd.chalk(Crowd.face(y))
 const from=ids.map(()=>0),live=ids.map(()=>0)
 for(let p of ids){
   if(scores[p]>0)continue
   const w=scores[p]<0?2:1
   from[firstPlans.plan[p]]+=w
   for(let u of ids)if(scores[u]>0&&n[u^p]===firstPlans.dist[p])live[u]++
 }
 for(let i=0;i<10;i++)A.deepEqual(Array.from(T[i]),cols[i])
 for(let x of ids){
    if(scores[x]<=0)continue
    all++;const q=Counter.puzzle(x,y,0,9,T)
    edits[q.depth]++;weight[q.depth]+=from[x];alone[q.depth]+=live[x]>0?1:0
    const active=q.targets.map(t=>cols[t])
    const exact=u=>active.every(s=>s[u]>0)
    if(!q.depth){
       A.equal(active.length,10);A(exact(x));A.equal(q.hint(x),-1)
       continue
    }
    A(q.targets.length===3&&q.targets[0]===0&&q.targets[1]>0&&q.targets[2]>q.targets[1])
    A(!exact(x));A.deepEqual(q.start,active.map(s=>s[x]))
    strict+=active.slice(1).every(s=>s[x]<0);ties+=active.slice(1).every(s=>s[x]===0)
    let count=0,den=0,reachable=new Set(),wins=new Set()
    for(let u of ids){
       let d=n[u^x]
       if(d>q.depth)continue
       den+=d===q.depth
       if(!exact(u))continue
       A.equal(d,q.depth)
       count++;bymask[u^x]++
       wins.add(u)
       const change=u^x
       for(let m=change;;m=(m-1)&change){
          reachable.add(m^x)
          if(!m)break
       }
    }
    A(count>0);A.equal(count,q.solutions)
    plans+=count;random+=count/den
    const both=x^2**(q.targets[1]-1)^2**(q.targets[2]-1)
    if(q.depth===2){blind++;instant+=wins.has(both)}
    for(const u of reachable){
       let tip=q.hint(u)
       if(wins.has(u)){A.equal(tip,-1);continue}
       A(tip>=0&&tip<9)
       let v=u^2**tip
       A(reachable.has(v)&&n[v^x]===n[u^x]+1);advances++
    }
    for(let i=0;i<9;i++)if(!reachable.has(x^2**i))A.equal(q.hint(x^2**i),-2)
    if(x%83===0){
       const shown=q.value(x)
       for(let u=0;u<3;u++)A.equal(shown[u].lead,q.start[u])
    }
 }
}
A.equal(all,119274);A.equal(weight.reduce((p,h)=>p+h),262144)
for(let q=1;q<4;q++){
 const z=bymask.map((v,u)=>n[u]===q?v:0)
 const high=Math.max(...z);const m=z.indexOf(high)
 console.log('Budget',q,'best fixed flips (1-based)',Array.from({length:9},(_,i)=>i+1).filter(i=>(m>>(i-1))&1).join(','),'wins',high,'of',edits[q])
 blindBest+=high
}
console.log(JSON.stringify({all,edits,reachableDistinct:alone,firstRoundRecommended:weight,strict,ties,plans,advances,flipHighlightedWins:instant,flipHighlightedN:blind,bestFixed:blindBest,meanBlind:(random/(all-edits[0])).toFixed(7)}))
console.log('PASS recomputation using independent masks. No human sessions counted.')
