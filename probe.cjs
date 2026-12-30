'use strict'
require('./game/engine.js');require('./src/core.js')
const C=Crowd
function roll(a,b,N=6,st=[C.init(),C.init()]){
 for(let j=0;j<N;j++)st=C.step(st,a[j],b[j],N===3&&j===2).after
 return st
}
const groups={},total=Array(8).fill(0),pair={},cases=[],pool=[]
for(let x=0;x<64;x++)for(let y=0;y<64;y++){
 const paths=[x,y].map(n=>C.face(n).slice(0,6)),st=roll(...paths),delta=C.sum(st[0])-C.sum(st[1])
 if(delta>=0)continue
 const list=[]
 for(let k=0;k<8;k++){
  const b=C.face(k).slice(0,3),res=Array.from({length:8},(_,i)=>{const [u,v]=roll(C.face(i),b,3,st);return u.bank-v.bank})
  const wins=res.filter(z=>z>0).length
  groups[wins]=(groups[wins]||0)+1
  if(wins===1){const a=res.findIndex(z=>z>0);list.push({a,k,res});total[a]++}
 }
 for(const i of list)for(const j of list)if(i.a!==j.a&&i.k<j.k){
  const gap=C.count(i.k^j.k),key=gap+' '+C.count(i.a^j.a)
  pair[key]=(pair[key]||0)+1
  if(gap===1)cases.push({x,y,delta,st,i,j})
 }
}
console.log(groups,total,pair,cases.length)
const signatures={}
cases.forEach(({i,j})=>{let k=[i.a,j.a].sort().join('');signatures[k]=(signatures[k]||0)+1})
console.log(signatures)
require('node:fs').writeFileSync('examples.json',JSON.stringify(cases))
