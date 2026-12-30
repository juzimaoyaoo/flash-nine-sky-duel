// Reachable final gates. Each four-character word encodes the two eight-gate
// paths and Orange's last choice. No answer or bank total comes from the deck.
;(()=>{
'use strict'
const C=Crowd
function card(i){
  if(!Number.isInteger(i)||i<0||4*i>=FinishDeck.length)throw Error('Missing finish')
  const moves=parseInt(FinishDeck.slice(4*i,4*i+4),36).toString(2).padStart(17,'0').replaceAll('1','G').replaceAll('0','B')
  const x=moves.slice(0,8),y=moves.slice(8,16),r=moves[16]
  let b=[C.init(),C.init()]
  for(let n=0;n<8;n++)b=C.step(b,x[n],y[n]).after
  const paths=['B','G'].map(k=>{
     const q=C.step(b,k,r,true),[a,o]=q.after.map(u=>u.bank)
     return {a,o,gap:a-o,bonus:q.bonus}
  })
  if(paths.filter(z=>z.gap>0).length!==1)throw Error('Ambiguous finish')
  return {i,b,x,y,r,paths}
}
const size=FinishDeck.length/4
// A uniform draw on the state space would reward always pressing D.
// Keep separate bags with equal odds and no repeated card until a refill.
let catalog
function bags(){
   if(!catalog){
      catalog=[[],[]]
      for(let i=0;i<size;i++)catalog[card(i).paths[0].gap>0?0:1].push(i)
   }
   return catalog.map(a=>a.slice())
}
function deal(seed){
  let total=0,score=0,deck
  function draw(){
     let index
     if(total<3)index=total
     else{
        if(!deck)deck=bags().map(a=>a.filter(i=>i>=3))
        if(deck.some(a=>!a.length))deck=bags()
        const pile=deck[seed()>>>31]
        const j=Math.floor((seed()>>>0)/4294967296*pile.length)
        index=pile[j]
        pile[j]=pile[pile.length-1]
        pile.pop()
     }
     const round=total%3+1
     if(round===1)score=0
     const first=total===0
     total++
     return {...card(index),round,score,choice:-1,first}
  }
  function home(){total=0;deck=null;return draw()}
  function settle(h,k){
      if(h.choice!==-1)return
      h.choice=k
      if(h.paths[k].gap>0)score++
      h.score=score
  }
  return {home,draw,settle}
}
globalThis.LastGate={deal,card,size}
})()
