'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const sim=new Function('require','__dirname',fs.readFileSync(path.join(__dirname,'test_ui.cjs'),'utf8').split('const start = i =>')[0]+';return sim;')(require,__dirname)
const keys=['asd','jkl']
const lane=q=>q.flight.target
const win=q=>q.challenge.options.findIndex(e=>e.after.lead>0)
const snapshot=s=>JSON.stringify([s.u.table,s.u.crownTable,s.posts,s.writes])
let handoffs=0
for(const method of ['keys','touch','mixed'])for(const rate of [17,33,76,137]){
 const s=sim({booth:true}),wall=sim({board:true})
 const first=snapshot(s)
 if(method==='keys')s.press('v');else s.tap('tag')
 s.frame(rate)
 for(let n=0;n<6;n++){
  const q=s.u.call
  assert(q.tag);assert.equal(q.caller,1-n%2)
  assert.equal(q.pilot,n%2)
  assert.equal(q.limit,[3200,2400,1600][n%3])
  assert.equal(q.chain,n%3)
  const c=keys[q.caller],p=keys[q.pilot]
  assert.match(s.nodes.ann.textContent,/Tag Team/)
  for(const k of p)s.press(k)
  s.press('3')
  assert.equal(q.pick,-1)
  assert.equal(s.u.page,'call')
  const idx=win(q)
  assert.equal(s.button('pick'+idx)['aria-label'][0],c[idx].toUpperCase())
  if(method==='touch')s.tap('pick'+idx);else s.press(c[idx])
  // Anything before the first visible flight frame is not a lane choice.
  for(const k of c+p)s.press(k)
  assert.equal(q.committed,false)
  s.frame(rate)
  assert.equal(q.pick,idx)
  const target=lane(q)
  for(const k of c)s.press(k)
  assert(!q.committed)
  assert(s.button('aim'+target)['aria-label'].includes(p[target].toUpperCase()))
  if(method==='keys')s.press(p[target]);else s.tap('aim'+target)
  s.press(p[(target+1)%3]);s.tap('aim'+(target+2)%3)
  assert(q.committed)
  s.frame(110)
  assert.equal(q.jet.lane,target)
  const snapshot=s.messages.at(-1);assert(!/"(moves|names|id|timeStamp)"/.test(JSON.stringify(snapshot)))
  wall.receive(snapshot);wall.frame(230)
  assert.equal(wall.u.live.call.pilot,q.pilot)
  assert.equal(wall.u.live.call.committed,true)
  s.advance(q.limit-rate-110+2200)
  assert(q.landing.won);assert.equal(q.chain,n%3+1)
  if(n===0)assert.equal(q.landing.after.lead,100)
  s.press(' ');s.frame(rate)
  handoffs++
 }
 s.press('Escape');s.frame(rate);assert.equal(snapshot(s),first)
 assert.equal(s.messages.at(-1),null)
 wall.advance(5100);assert(!wall.u.live)
}
for(const mode of ['bad call','wrong lane','no input','deadline','early','background']){
 const s=sim()
 s.press('v');s.frame(25)
 const q=s.u.call
 s.press(mode==='bad call'?'j':'k');s.frame(50)
 if(mode==='bad call')s.press('a')
 if(mode==='wrong lane'){s.press('d');s.press('a')}
 if(mode==='deadline'||mode==='early'){s.sleep(mode==='deadline'?3150:3149);s.press('a')}
 if(mode==='background'){s.show(false);s.sleep(20000);s.show(true);s.frame(20);s.press('a')}
 s.advance(5520)
 const ok=['early','background'].includes(mode)
 assert.equal(q.landing.won,ok,mode)
 assert.equal(q.landing.match,ok||mode==='bad call')
 assert.equal(q.landing.match||s.nodes.ann.textContent.includes('Pilot 1 needed A'),true)
 s.press(' ');s.frame(25)
 if(!ok){
  assert.equal(s.u.call.challenge,q.challenge)
  assert.equal(s.u.call.caller,1)
  assert.equal(s.u.call.attempts,mode==='bad call'?2:1)
 }
}
{
 const s=sim()
 s.start('raid')
 const tape=['BGBGGGGBB','GGGGBBBBG']
 for(const [i,g] of s.u.rush.route.entries()){
  s.to(g.end-480)
  for(let n=0;n<2;n++)s.press(keys[n][tape[n][i]==='G'?g.crown:g.safe])
 }
 s.to(21600)
 const last=s.u.offer,first=snapshot(s)
 assert(last);s.tap('tag');s.frame(33)
 const q=s.u.call
 assert.equal(q.challenge,last)
 s.press('jkl'[win(q)]);s.frame(50);s.press('asd'[lane(q)])
 s.advance(5600)
 assert(q.landing.won)
 assert.equal(snapshot(s),first)
}
console.log('PASS '+handoffs+' role handoffs, 3 input paths × 4 frame periods, locked lane, six edge cases, mirror timeout, real duel handoff and unchanged board.')
