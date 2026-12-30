const assert=require('node:assert/strict')
require('../game/engine.js');require('../src/core.js')
const C=Crowd
function search(need){
 const pool=[],count=Array(8).fill(0),begins=new Set(),types={},states=new Set()
 const words=Array.from({length:8},(_,m)=>C.face(m).slice(0,3))
 for(let x=0;x<64;x++)for(let y=0;y<64;y++){
  let st=[C.init(),C.init()]
  for(let k=0;k<6;k++)st=C.step(st,C.face(x)[k],C.face(y)[k]).after
  const delta=C.sum(st[0])-C.sum(st[1])
  if(delta>=0)continue
  const all=[]
  for(const [n,r] of words.entries()){
   const outcomes=words.map(w=>{
    let a=st
    for(let k=0;k<3;k++)a=C.step(a,w[k],r[k],k===2).after
    return C.sum(a[0])-C.sum(a[1])
   })
   const i=outcomes.indexOf(need)
   if(i<0||outcomes.lastIndexOf(need)!==i)continue
   all.push({i,n,outcomes})
  }
  for(const a of all)for(const b of all)if(a.i!==b.i&&b.n>a.n&&C.count(a.n^b.n)===1){
   const id=[a.i,b.i].sort().join('')
   const state=JSON.stringify(st)
   count[a.i]++;count[b.i]++;begins.add(x+'-'+y);states.add(state);types[id]=(types[id]||0)+1
   pool.push({x,y,delta,a,b,state})
  }
 }
 return {need,count,total:pool.length,states:states.size,prefixes:begins.size,types,pool}
}
module.exports=search
if (require.main===module)for(const n of [10,20,30,40,50,60,70,80,90,100,150,200]){let {pool,types,...counts}=search(n);console.log(JSON.stringify(counts))}
