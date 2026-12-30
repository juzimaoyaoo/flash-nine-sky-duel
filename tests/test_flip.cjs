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
const signatures=new Set([Flip.demo(0).choices.join('')])
const counts=new Map(),gateCounts=Array(9).fill(0)
const order=[]
assert.deepEqual(Flip.draw(0),Flip.demo(0))
for(let n=1;n<=Flip.deckSize;n++){
    const p=Flip.draw(n)
    verify(p.choices,p.seed,p)
    assert(!signatures.has(p.choices.join('')))
    signatures.add(p.choices.join(''));order.push(p.seed)
    const k=p.options.findIndex(e=>e.after.lead>0)
    const e=p.options[k]
    const flight=Flip.runway(p,k)
    const second=-p.options.map(v=>v.after.lead).sort((x,y)=>y-x)[1]
    const tier=second>100?0:second>0?1:2
    assert.equal(n%3,tier)
    const key=[e.kind,k,flight.target,tier].join('|')
    counts.set(key,1+(counts.get(key)||0))
    gateCounts[e.i]++
    assert.equal(new Set(p.options.map(e=>e.kind)).size,3)
    assert.equal(new Set(p.options.map(e=>e.swing)).size,3)
    assert(p.options.filter(e=>e.swing>0).length>=2)
    for(const [i,c] of p.options.entries()){
        const f=Flip.runway(p,i)
        const landing=Flip.land(p,i,f.target)
        const q={challenge:p,landing,pick:i,flight:f,attempts:1}
        const message=Flip.coach(q)
        if(i===k)assert(message.includes(String(e.swing)))
        else{
            assert(message.includes(String(-p.base.lead)))
            assert(Flip.coach({...q,attempts:2}).includes('Try '+'ASD'[k]+' at gate '+(e.i+1)+'.'))
        }
        q.landing=Flip.land(p,i,(f.target+1)%3)
        assert(Flip.coach(q).includes('Aim for '+'ASD'[f.target]))
        delete q.flight
        assert(Flip.coach(q).includes('Aim for '+'ASD'[f.target]))
    }
}
assert.equal(Flip.deckSize,729)
assert.equal(counts.size,81)
assert([...counts.values()].every(n=>n===9))
assert(gateCounts.every(n=>n>0))
for(const offset of [1,23,242,243,555]){
    const rotated=order.map((v,i)=>Flip.draw(i+1,offset).seed)
    assert.deepEqual(rotated,order.map((v,i)=>order[(i+offset*3)%order.length]))
}
assert.equal(Flip.draw(730).seed,order[0])
console.log({deck:Flip.deckSize,distinct:signatures.size,strata:counts.size,gateCounts,flightPaths:Flip.deckSize*9})
let state=733
function pick(){state=(Math.imul(22695477,state)+1)>>>0;return state>>>8}
for(let seed=0;seed<4096;seed++){
    const gen=()=>'-'.repeat(pick()%3).split('').concat(Array.from({length:9},()=>'GBGBX'[pick()%5])).slice(0,9).join('')
    verify([gen(),gen()],seed)
}
assert(remixes>1000)
console.log({all,remixes,paths})
