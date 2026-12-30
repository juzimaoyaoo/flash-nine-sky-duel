'use strict'
const groups=['untrained','patient','reads CPU','late start','uneven','banks vs CPU']
function race(seed,mode){
 const cpu=mode===2||mode===5
 let s=Math.imul(seed,1597334677)>>>0
 function f(){s=(Math.imul(s,1664525)+1013904223)>>>0;return s/2**32}
 const r=Crown.create(seed,['ICE','JET'],cpu)
 for(const [i,g] of r.route.entries()){
   for(const side of (cpu?[0]:[0,1])){
    const n=f()
    if(mode===3&&side===0&&i<2)continue
    const code=mode===0||mode===3?'GBX'[Math.floor(n*3)]:mode===1?(n<.72?'B':'G'):mode===4?(side?(n<.75?'G':'B'):(n<.65?'B':'G')):mode===2?'G':'B'
    Crown.steer(r,g.end-1200,side,{G:g.crown,B:g.safe,X:g.storm}[code])
   }
   if(cpu){
     const t=g.end-350
     Crown.rival(r,t)
     if(mode===2&&(Crown.position(r,1,t).lane===g.crown||Crown.state(r,t).pilots[0].load>=460))Crown.steer(r,g.end-290,0,g.safe)
     Crown.rival(r,g.end)
   }
 }
 return Flip.record(r)
}
module.exports={groups,race}
