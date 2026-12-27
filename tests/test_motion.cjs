'use strict'
const assert=require('node:assert/strict')
require('../game/engine.js')
require('../game/view.js')
const sim=globalThis.Crown,road=globalThis.flightRoad
const near=(a,b,e=1e-8)=>assert(Math.abs(a-b)<e, a+' vs '+b)
const run=sim.create(6,['ICE','JET'],false)
let samples=0
for(const fps of [24,30,60,90,120,144]){
    let last=road(run,0)
    for(let f=1;f*1000/fps<=sim.total;f++){
        const ms=f*1000/fps,scene=road(run,ms)
        for(const {i,d,strength} of scene.gates){
            assert(d>=last.gates[i].d)
            assert(strength>=0&&strength<=1)
            assert(Number.isFinite(scene.Y(d)))
            if(i>0&&d<2.5)assert(d<scene.gates[i-1].d)
            samples++
        }
        last=scene
    }
}
for(const [i,gate] of run.route.entries()){
    const a=road(run,gate.end-1),b=road(run,gate.end),c=road(run,gate.end+1)
    near(b.gates[i].d,1)
    assert(a.gates[i].strength===1&&c.gates[i].strength===1)
    assert(Math.abs(a.Y(a.gates[i].d)-c.Y(c.gates[i].d))<1.1)
    if(i<8){
        assert(road(run,gate.end-450).gates[i+1].strength>.45)
        assert(c.gates[i+1].strength>.9)
    }
    assert(road(run,gate.end+150).gates[i].strength>.8)
    assert(road(run,gate.end+680).gates[i].strength===0)
}
// Interrupted and reversed turns. Compare instantaneous logical position
// against a zero-order hold and check continuity of the drawn turn.
let turns=0
for(let i=0;i<240;i++){
    const r=sim.create(i,['ICE','JET'],false)
    for(let j=0;j<2;j++){
        for(let n=0;n<50;n++)sim.steer(r,400+n*(i%17+3),j,(n+i+j)%3)
        for(const [ms,lane] of r.moves[j]){
            const p=t=>sim.position(r,j,t)
            const a=p(ms-.01),b=p(ms),c=p(ms+.01)
            assert.equal(b.lane,lane)
            near(a.x,c.x,.00023)
            near(b.x-a.x,c.x-b.x,.0000001)
            near(a.bank,c.bank,.00033)
            assert(b.x>=-1e-9&&b.x<=2+1e-9)
            turns++
        }
        near(sim.position(r,j,2000).x,r.moves[j].at(-1)[1])
    }
}
console.log('PASS',samples,'gate projections across six frame rates, nine continuous crossings,',turns,'turns')
