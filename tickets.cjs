'use strict'
require('./game/engine.js')
require('./src/core.js')
require('./src/stands.js')
require('./src/chase.js')
const output=[]
for(const d of Pursuit.cards)for(const h of d.options){
 const lines=d.from(h.word),code=Stand.encode(lines)
 const {r,high}=Stand.challenge(code)
 output.push({code,scores:h.state.map(p=>p.bank),margin:h.lead,side:r.side,limit:r.limit,target:high})
}
console.log(JSON.stringify(output))
