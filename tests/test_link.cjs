'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sim=new Function('require','__dirname',fs.readFileSync(path.join(__dirname,'test_ui.cjs'),'utf8').split('const start = i =>')[0]+';return sim;')(require,__dirname)
const initial=s=>JSON.stringify([s.u.table,s.u.crownTable,s.posts,s.writes])
function live(s){
 s.start('raid')
 const fixture=['GGBBBBBBB','BGGGBGGGG']
 for(const [i,g] of s.u.rush.route.entries()){
  s.to(g.end-480)
  for(let n=0;n<2;n++)s.press(['asd','jkl'][n][fixture[n][i]==='G'?g.crown:g.safe])
 }
 s.to(21600)
 assert.equal(s.u.offer.source,'LAST RACE')
 assert.equal(s.u.offer.base.lead,-1120)
 assert(s.u.offer.opener)
 return s.u.offer
}
let runs=0
for(const rate of [9,17,33,90,190])for(const mode of ['demo','real','solo'])for(const input of ['keyboard','touch'])for(const miss of ['none','opener','finish','card','firstIdle','lastIdle']){
 const s=sim({booth:true}),board=sim({board:true})
 const tag=mode!=='solo'
 let p=mode==='demo'?null:live(s)
 const old=initial(s)
 const push=(b,k)=>input==='touch'?s.tap(b):s.press(k)
 if(mode==='demo')push('double','x')
 else if(tag)push('tag','v')
 else push('call','c')
 s.frame(rate)
 const q=s.u.call
 if(p)assert.equal(q.challenge,p)
 p=q.challenge
 assert.equal(p.opener.i,0)
 assert.match(s.nodes.ann.textContent,/Two-gate rescue/)
 const best=p.options.findIndex(e=>e.after.lead>0)
 const idx=miss==='card'?(best+1)%3:best
 if(tag)s.press('d')
 assert.equal(q.pick,-1)
 push('pick'+idx,(tag?'jkl':'asd')[idx])
 const lead=q.flight.target
 if(tag){s.press('a');assert(!q.committed)}
 s.frame(rate)
 const stale=s.button('aim0')
 if(miss!=='firstIdle'){
   const t=miss==='opener'?(lead+1)%3:lead
   if(tag){s.press('k');assert(!q.committed)}
   push('aim'+t,'asd'[t])
 }
 if(rate===33){s.show(false);s.sleep(1300);s.show(true)}
 s.advance(q.limit-rate)
 assert.equal(q.pilot,tag?1:0)
 assert.equal(q.firstOK,!(miss==='opener'||miss==='firstIdle'))
 assert.equal(q.age,0)
 assert.match(s.nodes.ann.textContent,/Final leg/)
 stale.emit('pointerdown',{button:0,timeStamp:s.ms})
 if(tag)s.press('j')
 assert(!q.committed)
 assert.equal(q.flight.moves[0].length,1)
 s.frame(rate)
 if(tag){s.press('d');assert(!q.committed)}
 const m=miss==='finish'?(q.flight.target+1)%3:q.flight.target
 if(miss!=='lastIdle')push('aim'+m,(tag?'jkl':'asd')[m])
 s.advance(205)
 const payload=s.messages.at(-1)
 assert.equal(payload.call.remaining,q.remaining)
 assert.equal(payload.call.pilot,q.pilot)
 assert(!/"(names|moves|timeStamp|email|id)"/.test(JSON.stringify(payload)))
 board.receive(payload);board.frame(230)
 assert.equal(board.u.live.call.firstOK,q.firstOK)
 s.advance(q.limit+2300)
 assert.equal(q.landing.won,miss==='none',[rate,mode,input,miss])
 if(miss==='none'){
  assert.equal(q.remaining,-1020)
  assert.equal(q.landing.after.lead,40)
 }
 assert.equal(initial(s),old)
 push('nextCase',' ');s.frame(105)
 if(miss!=='none'){assert.equal(s.u.call.challenge,p);assert.equal(s.u.call.chain,0)}
 else{assert.equal(s.u.call.chain,1);assert(!s.u.call.challenge.opener)}
 assert.equal(initial(s),old)
 s.press('Escape');s.frame(200);assert.equal(s.messages.at(-1),null)
 runs++
}
for(const age of [3199,3200]){
 const s=sim();s.press('x');s.frame(20);s.press('j');s.frame(50);s.sleep(age-50);s.press('d');s.frame(3200-age)
 assert.equal(s.u.call.firstOK,age===3199)
 s.frame(70);s.show(false);s.sleep(45000);s.show(true);s.frame(33)
 assert.equal(s.u.page,'home')
}
console.log('PASS',runs,'two-leg relays: live final to puzzle, solo, team, touch, role locks, old inputs, missed cards, idle legs, mirror, scores, interruption, clock boundaries')
