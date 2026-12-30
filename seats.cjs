// Recompute every ticket, every legal outcome, and the best result at minimum cost.
'use strict'
const assert=require('node:assert/strict')
require('./game/engine.js')
require('./src/core.js')
require('./src/stands.js')
const lines=Array.from({length:512},(_,m)=>m.toString(2).padStart(9,'0').split('').reverse().map(x=>x==='1'?'G':'B').join(''))
const cost=lines.map(x=>x.split('G').length-1)
const dist=[0,0,0,0,0,0,0,0,0,0],spread=dist.slice()
let swaps=0,subs=0,different=0,unique=0,tied=0,pairs=0
for(let i=0;i<786432;i++){
 const routes=[lines[i>>9&511],lines[i&511]],type=i>>18
 const n=11*(i+1),t=Stand.encode(routes,type)
 assert.equal(t,n.toString().padStart(7,'0'))
 const d=Stand.decode(t)
 assert(d&&d.lines[0]===routes[0]&&d.lines[1]===routes[1]&&d.type===type)
 for(let p=1;p<=1000000;p*=10){
   const a=Math.floor(n/p)%10,b=Math.floor(n/p/10)%10
   for(let digit=0;digit<10;digit++)if(digit!==a){
     const wrong=n+(digit-a)*p
     if(wrong%11===0||Stand.decode(String(wrong).padStart(7,'0')))throw Error('digit')
     subs++
   }
   if(p!==1000000&&a!==b){
     assert.equal(Stand.decode(String(n+9*p*(a-b)).padStart(7,'0')),null)
     swaps++
   }
 }
}
for(const t of [0,null,[],{},'002234','00022341','-022341','       ','0000000','8650763','9999990','１２３４５６７','0022341\n'])assert.equal(Stand.decode(t),null)
function lead(a,b){
 let x=0,y=0,h=0,k=0,r=0,s=0
 for(let p=1;p<512;p*=2){
   if((a&b&p)!==0){
     if(x<y)x+=250;else if(y<x)y+=250
     h=k=r=s=0
   }else{
     if(a&p)h+=Math.min(380,200+60*r++);else{x+=100+h;h=r=0}
     if(b&p)k+=Math.min(380,200+60*s++);else{y+=100+k;k=s=0}
   }
 }
 return x+h-y-k
}
for(let b=0;b<512;b++){
 const ref=lines.map((_,a)=>lead(a,b)),book=Crowd.chalk(lines[b])
 for(let a=0;a<512;a++){
   assert.equal(ref[a],book.scores[a])
   if(ref[a]>0)continue
   const weight=ref[a]===0?1:2
   if(weight===1)tied++
   let low=10,max=-1,min=1e6,count=0
   for(let alt=0;alt<512;alt++){
     if(ref[alt]<=0)continue
     const k=cost[alt^a]
     if(k<low){low=k;max=-1;min=1e6;count=0}
     if(k===low){max=Math.max(max,ref[alt]);min=Math.min(min,ref[alt]);count++}
   }
   assert(low>0&&low<=9)
   assert.equal(low,book.dist[a]);assert.equal(low,cost[book.plan[a]^a]);assert.equal(max,ref[book.plan[a]])
   if(min<max){different+=weight;spread[low]+=weight}
   if(count===1)unique+=weight
   pairs+=weight;dist[low]+=weight
 }
}
assert.equal(pairs,262144)
console.log(JSON.stringify({tickets:786432,subs,swaps,pairs,tied,unique,different,dist,spread}))
