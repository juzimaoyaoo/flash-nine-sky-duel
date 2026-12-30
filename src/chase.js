;(()=>{
'use strict'
const C=Crowd
// Six legal gates per pilot. Words start at the low bit, as in Crowd Run.
// A pair differs at exactly one opponent gate, never at the starting scores.
const seeds=[[0,3,0,2],[0,1,6,7],[34,23,2,6],[2,7,4,5],[48,11,1,5],[48,15,6,7],[2,63,5,7],[0,33,3,7]]
const play=m=>C.face(m).slice(0,3)
const cards=seeds.flatMap(([x,y,p,q],i)=>{
 const prefix=[x,y].map(n=>C.face(n).slice(0,6))
 let start=[C.init(),C.init()]
 for(let z=0;z<6;z++)start=C.step(start,prefix[0][z],prefix[1][z]).after
 return [p,q].map((n,j)=>{
  const rival=play(n),change=play(p^q).indexOf('G')
  const from=moves=>[prefix[0]+moves,prefix[1]+rival]
  function at(word){
    if(!/^[BG]{0,3}$/.test(word))throw Error('Three moves only')
    const steps=[]
    let state=start
    for(let k=0;k<word.length;k++){
      const next=C.step(state,word[k],rival[k],k===2)
      steps.push({x:word[k],y:rival[k],state,...next})
      state=next.after
    }
    return {steps,state,lead:C.sum(state[0])-C.sum(state[1])}
  }
  const options=Array.from({length:8},(_,m)=>play(m)).map(word=>({word,...at(word)}))
  const wins=options.filter(f=>f.lead>0)
  if(wins.length!==1||C.count(p^q)!==1||at('').lead>=0)throw Error('Broken card')
  const best=wins[0]
  const repair=word=>[...word].findIndex((k,n)=>k!==best.word[n])
  function still(word){return Math.max(...options.filter(v=>v.word.startsWith(word)).map(v=>v.lead))}
  return {index:i*2+j,i,j,start,rival,change,at,options,best,repair,still,from}
 })
})
function open(which=0,pre=0){
 const s={which,phase:'ready',moves:'',start:pre,now:pre,entered:pre,gate:0,at:0,attempts:[],help:false,assisted:false,completed:[],clean:0,rewinds:0,progress:0,book:null,ready:pre}
 const data=()=>cards[s.which]
 const trail=()=>data().at(s.moves)
 function act(key,time){
   if(time<s.now||s.phase==='fly'||time<s.ready)return false
   const d=data()
   if(s.phase==='ready'){
    if(key==="h"){s.now=time;s.ready=time+130;s.help=!s.help;if(s.help)s.assisted=true;return true}
    if(!['B','G'].includes(key))return false
    s.gate=s.moves.length;s.moves+=key;s.help=false
    s.phase='fly';s.at=time;s.now=time
    return true
   }
   if(s.phase!=='finish')return false
   const redo=d.repair(s.moves)
   if(key==='r'&&redo!==-1){
     s.moves=s.moves.slice(0,redo);s.gate=redo;s.assisted=true;s.rewinds++
   }else if(key==='n'&&redo===-1){
     if(s.which===cards.length-1){s.phase='overall';return true}
     s.which++;s.gate=0;s.moves='';s.assisted=false;s.entered=time
   }else if(key==='s'&&redo!==-1){
     s.moves='';s.gate=0;s.assisted=true
   }else return false
   s.now=time;s.phase='ready';s.ready=time+280;s.help=false
   return true
 }
 function tick(time){
   if(time<s.now)return false
   s.now=time
   if(s.phase!=='fly'||time-s.at<960)return false
   s.ready=time+130
   if(s.moves.length===3){
    const d=data(),f=trail(),win=f.lead>0
    s.phase='finish'
    const rec={id:s.which+1,line:s.moves,margin:f.lead,won:win,assisted:s.assisted,elapsed:Math.round(time-s.entered),code:Stand.encode(d.from(s.moves),0)}
    s.attempts.push(rec)
    if(win){
      s.completed.push(rec)
      if(!s.assisted)s.clean++
    }
   }else{
    s.gate=s.moves.length;s.phase='ready'
   }
   return true
 }
 return {s,data,trail,act,tick}
}
globalThis.Pursuit=Object.freeze({cards,open})
})()
