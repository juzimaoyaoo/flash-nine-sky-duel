'use strict'
// Compare elapsed time, payouts and match state at different frame rates.
// Read the standalone file but strip the UI controller. No browser or network.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const file=process.argv[2]||path.join(__dirname,'../game/Crowd-Run.html')
const html=fs.readFileSync(file,'utf8'),src=html.split('<script>')[1].split('</script>')[0]
console.log('offline',require('node:crypto').createHash('sha256').update(html).digest('hex'))
const host={},stop=src.indexOf('})()',src.indexOf('globalThis.CrowdView=display'))+4
new vm.Script(src.slice(0,stop)).runInNewContext(host)
const A=require('node:assert/strict')
const x='GBGGBBBBB', y='BBBBBBBBB'
for(const dt of [1,16,33,67,125,250,333,500,730,800]){
  let row={frame:dt}
  for(const auto of [false,true]){
    const cues=[]
    const {s,tick,action,pause}=host.CrowdGame(()=>7,sound=>cues.push(sound))
    action('2')
    let gates=0,hits=0
    while(s.page!=='edit'){
      if(s.page==='pick'&&gates===s.n){
        if(!auto){
          action(x[gates]==='G'?'d':'a');action('j')
          // Each pilot's second choice during the same gate should be ignored.
          action(x[gates]==='G'?'a':'d');action('l')
        }
        gates++
      }
      const before=s.banks,clock=s.t,world=s.world,page=s.page
      tick(dt)
      A.equal(s.t-clock,dt); A(s.world>world)
      if(before!==s.banks){hits++;A.equal(page,'fly');A.equal(s.banks,s.result.after)}
      A(!s.paused&&s.t<=60000)
    }
    A.equal(gates,9);A.equal(hits,9)
    A.equal(s.lines.join(),[auto?y:x,y].join())
    A.equal(s.autoCount.join(),auto?'9,9':'0,0')
    A.equal(s.current.totals.join(),auto?'900,900':'900,1260')
    A.equal(cues.length,auto?10:28)
    row[auto?'idleMs':'instantMs']=s.t
    pause()
    const old=[s.t,s.age,s.world]
    for(let k=0;k<45;k++)tick(500)
    A.deepEqual(old,[s.t,s.age,s.world]);A(s.paused)
    action('p');A(!s.paused)
    action('h');A(s.hint>=0);action(String(s.hint+1));A(s.won)
    for(let k=0;k<33;k++)tick(500)
    A.equal(s.page,'edit');tick(500);A.equal(s.page,'ready')
    action('2');A.equal(s.autoCount.join(),'0,0')
    tick(801);A(s.paused);A.equal(s.age,0)
    for(let k=0;k<90;k++)tick(500)
    A.equal(s.page,'ready');A(!s.paused)
  }
  console.log(JSON.stringify(row))
}
console.log('PASS 20 matches, two fixed scenarios and ten frame cadences. 180 distinct single impact events. Timing uses frame-quantized phases.')
