'use strict'
// Two completely separate JS contexts, storage denied in the offline recipient.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
require('../game/engine.js')
const prepared=require('../game/download.js')
const {groups,race}=require('./roster.cjs')
const clean=x=>JSON.parse(JSON.stringify(x))
const base=fs.readFileSync(path.join(__dirname,'test_ui.cjs'),'utf8').split('const start = i =>')[0]
let source=base.replace("const realm = vm.createContext(env)",`
    if (offline) {
        env.OFFLINE_CHALLENGE=offline
        env.localStorage=new Proxy({},{get(){throw Error('unexpected persistence')}})
        env.BroadcastChannel=class {constructor(){throw Error('unexpected broadcast')}}
    } else {
        env.downloadRace=token=>save(token)
    }
    const realm=vm.createContext(env)`)
function setup(offline,save=()=>{}) {
    return new Function('require','__dirname','offline','save',source+';return sim;')(require,__dirname,offline,save)
}
const snapshots=p=>JSON.stringify({choices:p.choices,base:p.base,seed:p.seed,opener:p.opener,options:p.options})
for(const v of [undefined,{},true,'','R','P000002f6GGBBBBBBBBGGGBGGGX','R00000000GGGGGGGGGGGGGGGGGG','Rffffffff---------BBBBBBBBB','Rabcd1234-BBG-G-GGBB-XGGGBX','</script>', 'R'.repeat(1024)]){
    assert.equal(Pocket.load(v),null)
    assert.throws(()=>prepared(v))
}
let tested=0,one=0,both=0,swaps=0,skipped=0,retained=[]
for (let k=0;k<groups.length;k++) for(let n=0;n<188;n++){
    const seed=n===0?0:n===1?0xffffffff:(Math.imul(n+48030,1664525)+1013904223)>>>0
    const raw=race(n+48030,k)
    const p=Flip.build(raw,seed,'LAST RACE')||Flip.rescue(raw,seed)
    if(!p){skipped++;continue}
    const serialized=Pocket.pack(p),q=Pocket.load(serialized)
    assert.equal(serialized.length,27)
    assert.equal(q.source,'SAVED RACE')
    assert.equal(snapshots(q),snapshots(p))
    assert.equal(q.base.lead, -Math.abs(Flip.score(raw,seed).lead))
    assert.deepEqual(Crown.circuit(q.seed),Crown.circuit(seed))
    if(p.opener)both++;else one++
    if(p.side)swaps++
    tested++
    if(!retained.some(v=>!!v.opener===!!p.opener&&v.side===p.side))retained.push(p)
}
assert(tested>500&&one>180&&both>120&&swaps>150&&retained.length===4)
console.log('Round trips',tested,'one/two',one,both,'side swaps',swaps,'ineligible',skipped)
const sample=Pocket.pack(Pocket.example())
function checkFile(code){
    const html=prepared(code)
    assert(html.length<300000 && html.includes("connect-src 'none'"))
    assert(!html.includes('__TAPE__')&&!html.includes('script src=')&&!html.includes('download.js?v='))
    assert.equal((html.match(/data:audio\/mpeg;base64,/g)||[]).length,4)
    const parts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
    assert.equal(parts.length,6)
    for(const part of parts)new Function(part)
    assert(parts[0].endsWith('="'+code+'"'))
    for(const [i,k] of ['engine','sky','wings','view'].entries())assert.equal(parts[i+1].trim(),fs.readFileSync(path.join(__dirname,'../game',k+'.js'),'utf8').trim())
    assert.equal(parts[5].replace(/new Audio\(\{[^\n]+\}\[name\]\)/g,"new Audio(name + '.mp3')").trim(),fs.readFileSync(path.join(__dirname,'../game/app.js'),'utf8').trim())
    // Only one 27-byte token can differ, even after two other players take over.
    assert.equal(html.replace(code,'?'),prepared(sample).replace(sample,'?'))
}
let checks=0
for(const p of retained.concat([Pocket.example()])){
    const code=Pocket.pack(p);checkFile(code)
    for(const key of ['c','v'])for(const touch of [false,true]){
        const s=setup(code)({booth:true,storage:'blocked'})
        assert.equal(s.u.page,'pocket')
        assert.equal(s.u.ticket.standalone,true)
        assert.throws(()=>s.button('carry'))
        s.press('s');s.advance(15000);assert.equal(s.u.ticket.gate,8)
        s.press('ArrowLeft');s.frame(41);assert.equal(s.u.ticket.gate,7)
        s.press(' ');s.advance(2100);assert.equal(s.u.ticket.gate,8)
        s.tap('inspectPlay');s.frame(45);assert.equal(s.u.ticket.gate,0)
        s.press('Escape');s.frame(40);s.press('p');s.frame(40);assert.equal(s.u.page,'pocket')
        touch?s.tap(key==='v'?'tag':'call'):s.press(key)
        s.frame(33)
        const q=s.u.call;assert.equal(snapshots(q.challenge),snapshots(p))
        let choice=p.options.findIndex(e=>e.after.lead>0)
        touch?s.tap('pick'+choice):s.press((q.tag?'jkl':'asd')[choice])
        for(let i=0;i<(p.opener?2:1);i++){
            s.frame(40)
            let slot=q.flight.target
            touch?s.tap('aim'+slot):s.press((q.pilot?'jkl':'asd')[slot])
            s.advance(q.limit-40)
        }
        s.advance(2300);assert(q.landing.won)
        assert.deepEqual(clean(q.landing.after.totals),clean(p.options[choice].after.totals))
        assert.equal(s.writes+s.posts+s.messages.length,0)
        checks++
    }
}
const saves=[]
const sim=setup(null,code=>saves.push(code))
const s=sim({booth:true})
s.press('p');s.frame(40);s.press('s');s.frame(45)
assert.equal(saves[0],sample)
assert.match(s.nodes.ann.textContent,/DOWNLOAD REQUESTED/)
s.advance(60200);assert.equal(s.u.page,'home')
s.start('raid')
for(const [i,g] of s.u.rush.route.entries()){
    s.to(g.end-480)
    for(let n=0;n<2;n++)s.press(['asd','jkl'][n][['GGBBBBBBB','BGGGBGGGG'][n][i]==='G'?g.crown:g.safe])
}
s.to(21600);s.frame(50)
const old=JSON.stringify(s.u.crownTable)
s.tap('pocket');s.frame(42);s.tap('carry');s.frame(50)
assert.equal(saves.length,2)
assert.equal(saves[1][0],'R')
assert.equal(snapshots(Pocket.load(saves[1])),snapshots(s.u.offer))
assert.equal(JSON.stringify(s.u.crownTable),old)
assert(s.u.ticket.challenge.base.lead===-1120)
checkFile(saves[1])
console.log('PASS',checks,'offline finishes, both player counts, keyboard and touch. Export, reset, history, no scoring writes or relay.')
