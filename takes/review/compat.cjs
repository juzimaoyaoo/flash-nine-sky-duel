'use strict'
const assert = require('node:assert/strict')
require('../../game/engine.js')
require('../../src/core.js')
require('../../src/stands.js')
const trials = require('./trials.json')
const data=trials.map(({lines,code,frames})=>{
  assert.equal(Stand.encode(lines),code)
  assert.deepEqual(Stand.decode(code),{lines,type:0})
  const {r,high}=Stand.challenge(code)
  const ledger=Crowd.ledger(lines)
  let state=[Crowd.init(),Crowd.init()]
  for(let i=0;i<9;i++){
    state=Crowd.step(state,lines[0][i],lines[1][i],i===8).after
    assert.deepEqual(state.map(v=>[v.bank,v.load,v.streak]),frames[i])
    assert.deepEqual(ledger.rows[i].map(v=>v.bank),frames[i].map(v=>v[0]))
  }
  assert.deepEqual(ledger.totals,frames[8].map(v=>v[0]))
  return {code,scores:ledger.totals,side:r.side,limit:r.limit,target:high}
})
process.stdout.write(JSON.stringify(data))
