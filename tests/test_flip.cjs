'use strict'
const assert=require('node:assert/strict')
require('../game/engine.js')

// Independent ledger. Sum each uninterrupted gold run only on a deposit or
// the final automatic bank. Storms and duels discard the whole open run.
function bank(a,b) {
    const awards=[0,200,460,780,1160,1540,1920,2300,2680,3060]
    let held=0,paid=0
    for(let i=0;i<9;i++){
        if(a[i]==='G'&&b[i]!=='G')held++
        else{
            if(a[i]==='B')paid+=100+awards[held]
            held=0
        }
    }
    return paid+awards[held]
}
function totals([a,b]){return [bank(a,b),bank(b,a)]}
let all=0,remixes=0,paths=0
function verify(tape,seed,entry=Flip.build(tape,seed)){
    all++
    assert.deepEqual(Flip.score(tape,seed).totals,totals(tape))
    if(!entry)return
    remixes++
    const p=entry
    assert.deepEqual(p.base.totals,totals(p.choices))
    assert(p.base.lead<0)
    assert.equal(new Set(p.options.map(e=>e.i)).size,3)
    assert.equal(p.options.filter(e=>e.after.lead>0).length,1)
    const before=JSON.stringify(p)
    for(const [k,e] of p.options.entries()){
        const flight=Flip.runway(p,k),g=flight.route[e.i]
        assert.equal(p.base.rows[e.i][1].lane,flight.rival)
        assert.equal(p.base.rows[e.i][0].lane,Crown.position(flight,0,500).lane)
        assert.notEqual(flight.target,p.base.rows[e.i][0].lane)
        for(const lane of [0,1,2]){
            paths++
            const code=g.crown===lane?'G':g.safe===lane?'B':'X'
            const changed=p.choices[0].split('')
            changed[e.i]=code
            const result=Flip.land(p,k,lane)
            assert.deepEqual(result.after.totals,totals([changed.join(''),p.choices[1]]))
            assert.equal(result.match,lane===flight.target)
            assert.equal(result.won,result.match&&result.after.lead>0)
            for(let j=0;j<9;j++){
                assert.equal(result.after.rows[j][1].lane,p.base.rows[j][1].lane)
                assert.equal(result.after.rows[j][0].lane,e.i===j?lane:p.base.rows[j][0].lane)
            }
        }
    }
    assert.equal(JSON.stringify(p),before)
}
for(const input of [null,[],['G','G'],['BBBBBBBBB','BBBBBBBBB'],['---------','GGGGGGGGG'],['BBX--BBBG','BBBGGGGGG']]){
    assert.equal(Flip.build(input),null)
}
for(let i=0;i<Flip.size;i++){
    const p=Flip.demo(i)
    assert(p)
    verify(p.choices,p.seed,p)
}
let state=733
function pick(){state=(Math.imul(22695477,state)+1)>>>0;return state>>>8}
for(let seed=0;seed<4096;seed++){
    const gen=()=>'-'.repeat(pick()%3).split('').concat(Array.from({length:9},()=>'GBGBX'[pick()%5])).slice(0,9).join('')
    verify([gen(),gen()],seed)
}
assert(remixes>1000)
console.log({all,remixes,paths})
