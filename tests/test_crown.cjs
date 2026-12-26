const assert=require('node:assert/strict')
require('../game/engine.js')
const C=globalThis.Crown
const scores={gold:[],safe:[],bluff:[],read:[],left:[]}
function trial(seed,style){
    const r=C.create(seed,['FLY','JET'],true)
    for(let [i,g] of r.route.entries()){
        assert.equal(new Set([g.safe,g.crown,g.storm]).size,3)
        assert.notEqual(r.route[i-1]?.crown,g.crown)
        const go=(dt,l)=>C.steer(r,g.end-dt,0,l)
        go(1200,style==='left'?0:style==='safe'?g.safe:g.crown)
        C.rival(r,g.end-350)
        const threat=C.position(r,1,g.end-350).lane===g.crown
        const me=C.state(r,g.end-350).pilots[0]
        if(style==='bluff'&&i%3===2)go(300,g.safe)
        if(style==='read'&&(threat||me.load>=460))go(290,g.safe)
        C.rival(r,g.end)
    }
    const s=C.state(r,C.total)
    const copy=C.create(seed,r.names,true)
    copy.moves[0]=r.moves[0]
    C.rival(copy,C.total)
    assert.deepEqual(copy.moves,r.moves)
    assert.deepEqual(C.state(copy,C.total),s)
    assert.equal(s.pilots[0].load,0)
    if(style==='safe')assert.equal(s.pilots[0].bank,900)
    return s.pilots[0].bank-s.pilots[1].bank
}
for(const [policy,results] of Object.entries(scores)){
    for(let seed=0;seed<1024;seed++) results.push(trial(seed,policy))
    const wins=results.filter(x=>x>0).length
    console.log(policy,'wins',wins,'ties',results.filter(x=>x===0).length,'mean delta',Math.round(results.reduce((a,b)=>a+b)/results.length))
    assert(wins<1024)
}
const r=C.create(123,['AAA','BBB'],false)
assert.equal(C.state(r,C.total).pilots[0].bank,0)
r.route.forEach((g,i)=>{
    C.steer(r,g.end-1,0,g.crown)
    C.steer(r,g.end-1,1,i===2?g.crown:g.safe)
})
const state=C.state(r,C.total)
assert.equal(state.log[2][0].amount,-460)
assert.equal(state.log[2][1].what,'CLASH')
assert.equal(state.pilots[1].bank,800)
assert.equal(state.pilots[0].bank,200+260+320+380*3)
assert.equal(C.steer(r,C.ends[8],0,0),false)
assert.equal(C.state(r,C.ends[0]-1).log.length,0)
console.log('PASS 5120 races, deterministic rival and replays, idle, exact boundaries, clash and auto-bank')
