/* A fan has just found a win. The rival sees it and proposes two separate counters.
   A safe line must beat the original and BOTH answers. No training or connectivity. */
;(()=>{
'use strict'
const C=Crowd, routes=Array.from({length:512},(_,i)=>C.face(i)), size=routes.map((_,i)=>C.count(i))
const allowed=Array.from({length:4},(_,i)=>size.flatMap((q,d)=>q===i?[d]:[]))
const book=y=>Array.from({length:10},(_,t)=>C.margins(routes[t?y^(1<<(t-1)):y]))
const mask=(i,j)=>(1<<(i-1))|(1<<(j-1))
function choose(x,T){
  const best=T[0][x]
  if(best<=0)throw Error('Need an actual winning line')
  const risks=[]
  for(let i=1;i<=9;i++)if(T[i][x]<=0)risks.push(i)
  if(!risks.length)return {turns:[],depth:0,plans:[x]}
  let chosen=null,high=-Infinity
  for(let i=1;i<=8;i++)for(let j=i+1;j<=9;j++){
    const a=T[i],b=T[j],p=T[0]
    const hits=(a[x]<=0)+(b[x]<=0)
    if(!hits)continue
    for(let depth=1;depth<=3;depth++){
      const plans=[]
      for(const delta of allowed[depth]){
         const u=x^delta
         if(a[u]>0&&b[u]>0&&p[u]>0)plans.push(u)
      }
      if(!plans.length)continue
      // Prefer two changes. Never make flipping both illuminated gates a general strategy.
      const easy=plans.includes(x^mask(i,j))
      const points=({1:0,2:50000,3:40000})[depth]+(easy?0:100000*(depth>1))+
                   hits*14500+((a[x]<0)+(b[x]<0))*11000-Math.min(25,Math.abs(plans.length-3))*120-Math.max(a[x],b[x])*.11-Math.min(a[x],b[x])*.01
      if(points>high){
          high=points
          const min=u=>Math.min(p[u],a[u],b[u])
          plans.sort((u,v)=>min(v)-min(u)||u-v)
          chosen={turns:[i,j],depth,plans}
      }
      break
    }
  }
  if(!chosen)throw Error('No short line')
  return chosen
}
const lined=(y,t)=>routes[t?y^1<<(t-1):y]
function puzzle(x,y,side,seed=1,T=book(y)){
 const {turns,depth,plans}=choose(x,T)
 const targets=depth?[0,...turns]:Array.from({length:10},(_,i)=>i)
 const rivals=targets.map(t=>lined(y,t))
 const scores=u=>targets.map(t=>T[t][u])
 const value=u=>rivals.map(q=>C.ledger([routes[u],q],seed))
 function hint(u){
    const change=u^x,plan=plans.find(q=>((q^x)&change)===change)
    if(plan===undefined)return -2
    if(u===plan)return -1
    let high=-Infinity,idx=-1
    for(let j=0;j<9;j++){
       const b=1<<j
       if(!((u^plan)&b))continue
       const p=Math.min(...scores(u^b))
       if(p>high){high=p;idx=j}
    }
    return idx
 }
 const start=scores(x)
 return {x,y,side,targets,rivals,depth,scores,value,hint,start,solutions:plans.length}
}
globalThis.Counter=Object.freeze({choose,book,puzzle,lined})
})()
