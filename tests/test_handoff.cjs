'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(process.argv[2]||(fs.existsSync(path.join(__dirname,'../game/app.js'))?path.join(__dirname,'..'):path.join(__dirname,'../../../重投-1227/Flow/FlashNine')))
const harness=fs.readFileSync(path.join(root,'tests/test_ui.cjs'),'utf8').split('const start = i =>')[0]
const sim=new Function('require','__dirname',harness+';return sim;')(require,path.join(root,'tests'))
let failed=0,passed=0;
function check(n,f){try{f();console.log('PASS',n);passed++}catch(e){console.log('FAIL',n,e.message);failed++}}
function start(){let s=sim(); s.press('c');s.frame(42);return s}
function pick(){let s=start();s.tap('pick'+s.u.call.challenge.options.findIndex(card=>card.after.lead>0));s.frame(45);return s}
for(const mode of ['raid','solo','bot','duel']){
 check(mode+' stale replay button after simultaneous home tap',()=>{
 const s=sim();s.start(mode);s.to(22000)
 assert.equal(s.u.page,'end')
 s.tap('menu');s.tap('watch');s.frame(50);assert.equal(s.u.page,'home')
 })
 check(mode+' stale double launch tap before frame',()=>{
 const s=sim();s.tap(mode);s.frame();s.tap('fly');const run=s.u.rush||s.u.run
 s.tap('fly');s.frame();assert.equal((s.u.rush||s.u.run).seed,run.seed)
 })
}
for(const input of ['key','touch']){
 check(input+' overdue card after 30s during RAF gap',()=>{
 const s=start();s.advance(29900);s.sleep(130);input==='key'?s.press('s'):s.tap('pick1');s.frame(35);assert.equal(s.u.page,'home')
 })
 check(input+' one frame delayed delivery of on-time turn',()=>{
 const s=pick();s.advance(3140);s.sleep(35);
 const p={timeStamp:s.ms-58}
 input==='key'?s.press('asd'[s.u.call.flight.target],'stroke',p):s.tap('aim'+s.u.call.flight.target,p)
 s.frame(16);assert.equal(s.u.call.landing.won,true)
 })
 check(input+' overdue turn after 3200ms',()=>{
 const s=pick();s.advance(3140);s.sleep(35)
 input==='key'?s.press('asd'[s.u.call.flight.target]):s.tap('aim'+s.u.call.flight.target)
 s.frame(16);assert.equal(s.u.call.landing.won,false)
 })
}
check('call lost to tab switch',()=>{
 const s=pick();s.advance(150);s.show(false);s.sleep(5200);s.show(true);s.frame(50)
 assert.equal(!!s.u.call?.landing,false)
})
check('stale pick does not override changed screen',()=>{
 const s=start();s.tap('pick1');s.tap('pick0');s.frame(26);assert.equal(s.u.call.pick,1)
})
check('last race remains available after practice',()=>{
 const s=sim();s.start('raid')
 const tape=['BGBGGGGBB','GGGGBBBBG']
 for(const [i,g] of s.u.rush.route.entries()){
  s.to(g.end-480);for(const side of [0,1])s.press(['asd','jkl'][side][tape[side][i]==='G'?g.crown:g.safe])
 }
 s.to(21600);assert.equal(s.u.offer.source,'LAST RACE')
 s.tap('menu');s.frame(33);s.tap('bot');s.frame(35);s.tap('coach');s.frame(35)
 s.to(21600);s.tap('menu');s.frame();s.tap('call');s.frame()
 assert.equal(s.u.call.challenge.source,'LAST RACE')
})
console.log({passed,failed})
const snapshot=s=>JSON.stringify([s.u.page,s.u.mode,s.u.names,s.u.mute,s.u.call?.pick,s.u.rush?.seed,s.u.run?.seed,s.u.paused,s.u.replay])
const scenes={
 home:s=>{}, setup:s=>{s.press('3');s.frame()},
 paused:s=>{s.start('raid');s.press('p');s.frame()},
 end:s=>{s.start('bot');s.to(21600)}, classic:s=>{s.start('duel');s.to(21600)},
 call:s=>{s.press('c');s.frame()}, result:s=>{s.press('c');s.frame();s.tap('pick1');s.frame();s.tap('aim0');s.advance(5500)},
 board:s=>{s.press('b');s.frame()}
}
for(const mode of ['solo','raid','duel','bot']){
 scenes['setup-'+mode]=s=>{s.tap(mode);s.frame()}
 scenes['end-'+mode]=s=>{s.start(mode);s.to(22000)}
 scenes['paused-'+mode]=s=>{s.start(mode);s.press('p');s.frame()}
}
for(const duplicate of ['setup','paused','end','classic'])delete scenes[duplicate]
const keys=s=>s.nodes.controls.children.map(k=>k.dataset.id)
let cases=0,fail=0,crash=0
for(const [scene,build]of Object.entries(scenes)){
 const original=sim();build(original)
 const ids=keys(original),errors=[]
 for(const a of ids)for(const b of ids)for(const kind of ['touch','assist','key']){
  const s=sim();build(s);const page=s.u.page
  s.tap(a,{pointerId:1})
  if(page===s.u.page)continue
  cases++
  const baseline=snapshot(s)
  try{
   if(kind==='touch')s.tap(b,{pointerId:2,isPrimary:false})
   else if(kind==='assist')s.button(b).emit('click',{detail:0})
   else s.press('Enter','stroke',{target:s.button(b)})
   if(snapshot(s)!==baseline){fail++;errors.push(a+'+'+b+'/'+kind+': changed')}
   s.frame(42)
  }catch(e){crash++;errors.push(a+'+'+b+'/'+kind+': '+e.message)}
 }
 console.log(scene,ids.join('/'),errors.length,errors.slice(0,8))
}
console.log({cases,fail,crash})
if(failed||fail||crash)process.exitCode=1
