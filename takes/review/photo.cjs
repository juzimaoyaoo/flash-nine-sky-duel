'use strict'
const fs=require('node:fs')
const assert=require('node:assert/strict')
const source=fs.readFileSync(__dirname+'/../Photo-Finish.html','utf8')
const start=source.lastIndexOf(';(()=>{',source.indexOf('const seeds=[['))
const stop=source.indexOf('})()',source.indexOf('globalThis.Pursuit='))+4
assert(start>0&&stop>start)
require('../../game/engine.js');require('../../src/core.js');require('../../src/stands.js')
require('node:vm').runInThisContext(source.slice(start,stop))
const cases=require('./cases.json')
const trials=require('./trials.json')
let rewinds=0,overshoots=0,under=0
for(const t of trials){
  const game=Pursuit.open(t.case-1)
  const d=game.data(),c=cases[t.case-1],winner=t.moves===c.solution
  assert.equal(d.rival,c.rival)
  assert.equal(d.best.word,c.solution)
  assert.equal(d.best.lead,100)
  const move=k=>{
    const now=Math.max(game.s.now,game.s.ready)+1
    assert(game.act(k,now))
    if(game.s.phase==='fly')assert(game.tick(now+1000))
  }
  for(const k of t.moves)move(k)
  const end=game.s.attempts[0]
  assert.equal(end.code,t.code)
  assert.equal(end.margin,c.leads[t.moves])
  assert.equal(end.won,winner)
  if(!winner){
    const gate=[...t.moves].findIndex((m,i)=>m!==c.solution[i])
    const wrong=t.moves.slice(0,gate+1)
    const possible=trials.filter(x=>x.case===t.case&&x.moves.startsWith(wrong))
    const nearest=Math.min(...possible.map(x=>Math.abs(c.leads[x.moves]-100)))
    assert.equal(d.still(wrong),nearest)
    assert(nearest>0)
    assert.equal(d.still(wrong.slice(0,-1)),0)
    assert.equal(d.repair(t.moves),gate)
    assert(!game.act('n',game.s.now+300))
    move('r')
    assert.equal(game.s.moves,t.moves.slice(0,gate))
    for(const k of c.solution.slice(gate))move(k)
    assert(game.s.attempts[1].won)
    assert.equal(game.s.clean,0)
    if(end.margin>100)overshoots++
    else under++
    rewinds++
  }
  assert.equal(game.s.completed.length,1)
  move('n')
}
assert.equal(rewinds,112)
console.log({paths:trials.length,rewinds,overshoots,under})
