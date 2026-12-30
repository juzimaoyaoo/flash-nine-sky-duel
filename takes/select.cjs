'use strict'
const fs=require('node:fs')
const full=require('./count.cjs')(100),C=Crowd
const loss=(v)=>Math.abs(v-100)
function greedy(st,n){
 let m=0
 for(let k=0;k<3;k++){
  const play=b=>C.step(st,b,C.face(n)[k],k===2).after
  const a=play('B'),b=play('G')
  const d=([x,y])=>loss(C.sum(x)-C.sum(y))
  if(d(a)>d(b)){m|=1<<k;st=b}else st=a
 }
 return m
}
const keep=new Set(),list=[]
for(let v of full.pool){
 const {a,b,state}=v
 const id=state+a.n+b.n
 if(keep.has(id))continue
 keep.add(id)
 const earlier=Math.log2((a.i^b.i)&-(a.i^b.i))<Math.log2(a.n^b.n)
 const easy=[a,b].map(t=>+(greedy(JSON.parse(state),t.n)===t.i))
 list.push({...v,early:+earlier,easy:easy[0]+easy[1],both:+(a.outcomes.some(n=>n>100)&&b.outcomes.some(n=>n>100))})
}
let seed=301229
function rand(){return ((seed=(1664525*seed+1013904223)>>>0)/4294967296)}
let cost=0,ans=null
function value(rows){
 const freq=Array(8).fill(0),p=[0,0,0],r=Array.from({length:8},()=>Array(8).fill(0)),sk=new Set(),pair=new Set()
 const masks=new Set();let extra=0;let easy=0,early=0,both=0
 for(const row of rows){
  sk.add(row.state)
  pair.add([row.a.i,row.b.i].sort().join())
  for(const h of [row.a,row.b]){
   freq[h.i]++;masks.add(h.outcomes.join());extra+=+h.outcomes.some(n=>n>100)
   for(let k=0;k<3;k++)p[k]+=h.i>>k&1
   r[h.n][h.i]++
  }
  easy+=row.easy;early+=row.early;both+=row.both
 }
 const boss=r.reduce((z,u)=>z+Math.max(...u),0)
 return 60*(16-masks.size)+4*(16-extra)+300*(8-sk.size)+70*(8-pair.size)+300*Math.abs(p[2]-8)+15*(Math.abs(p[1]-9)+Math.abs(p[0]-9))+50*freq.slice(1).reduce((z,i)=>z+Math.max(0,2-i,i-3),0)+27*Math.max(0,5-early)+21*Math.max(0,easy-4,2-easy)+12*(8-both)+4*boss-early
}
for(let test=0;test<85;test++){
 let rows=Array.from({length:8},()=>list[Math.floor(rand()*list.length)])
 for(let j=0,v=value(rows);j<3000;j++){
  const next=rows.slice();next[Math.floor(rand()*8)]=list[Math.floor(rand()*list.length)]
  const w=value(next)
  if(w<v||rand()<Math.exp((v-w)/(65*(1-j/3000)))){rows=next;v=w}
  if(!ans||v<cost){cost=v;ans=rows}
 }
}
const deck=[]
for(const {x,y,a,b,delta,early,easy,both} of ans.sort((a,b)=>b.easy-a.easy||a.early-b.early||b.delta-a.delta)){
 deck.push([x,y,a.n,b.n])
 console.log([x,y,a.n,b.n],delta,'=>',a.i,b.i,early,easy,both)
}
console.log('total',cost,list.length)
fs.writeFileSync('deck.json',JSON.stringify(deck)+'\n')
