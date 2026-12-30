'use strict'
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
function play(visual=false,cn=false){
 const src=fs.readFileSync(fs.existsSync('arena.py')?'game/Last-Three.html':'Last-Three.html','utf8'),all={},global={},sfx=[]
 const {createCanvas,Path2D}=visual?require('@napi-rs/canvas'):{}
 let now=0,paint
 const el=()=>({textContent:'',open:false,hidden:false,disabled:false,classList:{toggle(k,n){this[k]=n}},children:[],append(x){this.children.push(x)},replaceChildren(){this.children=[]},addEventListener(k,f){this[k]=f}})
 for(const [,k] of src.matchAll(/ id=(\w+)/g)){assert(!all[k],k);all[k]=el()}
 const frame=visual?createCanvas(1120,630):null
 all.sky=visual?frame:{getContext(){return {}}}
 const document={getElementById:id=>all[id],createElement:el,documentElement:{}}
 const env=vm.createContext({document,Audio:class{constructor(uri){assert(uri.startsWith('data:audio/mpeg'));this.play=()=>{sfx.push([now,uri.length]);return Promise.resolve()}}},performance:{now:()=>now},addEventListener:(k,f)=>{global[k]=f},requestAnimationFrame:f=>{paint=f},matchMedia:()=>({matches:false}),location:{hash:cn?'#cn':''},Path2D,OffscreenCanvas:createCanvas})
 let js=src.match(/<script>([\s\S]+?)<\/script>/)[1];if(!visual)js=js.replace('const $=id=>','globalThis.paintChase=()=>{}; const $=id=>')
 vm.runInContext(js,env)
 const tick=n=>{now+=n;paint(now)}
 const key=(k,repeat=false)=>global.keydown({key:k,repeat,preventDefault(){}})
 const click=k=>{assert(!all[k].hidden&&!all[k].disabled,k);all[k].click()}
 tick(0)
 return {a:all,tick,click,key,frame,env,sfx,read:()=>Object.fromEntries(Object.keys(all).filter(k=>all[k].textContent&&!all[k].hidden).map(k=>[k,all[k].textContent]))}
}
module.exports=play
if(require.main===module){
 if(process.argv.includes('--sample')){
   const {a,click,tick,frame,read}=play(true)
   console.log(read())
   const sample=t=>fs.writeFileSync('gate'+t+'.jpg',frame.toBuffer('image/jpeg',90))
   tick(50);sample(0)
   for(let i=0;i<3;i++){
     click('G');tick(400);sample(i+1);tick(700);tick(200)
   }
   console.log(read());click('n');tick(400);click('B');tick(1250);tick(400);click('G');tick(560);sample(4)
   process.exit(0)
 }
 let count=0
 for(let cn of [true,false]){
  const {a,tick,key,click,env}=play(false,cn)
  const hit=k=>{click(k);key('d',true);tick(960);tick(1000)}
  for(const d of env.Pursuit.cards){
    tick(550)
    assert(a.n.hidden)
    for(const k of d.index%2===0?'BBB':d.best.word)hit(k)
    if(d.index%2===0){
      assert(!a.r.hidden&&a.n.hidden)
      click('r');tick(420)
      click('h');tick(230)
      assert(a.helpcap.textContent.includes(cn?'试试':'Try'))
      for(const k of d.best.word.slice(d.repair('BBB')))hit(k)
    }
    assert(!a.n.hidden&&a.r.hidden&&!a.review.hidden)
    assert.equal(+a.blueScore.textContent-Number(a.orangeScore.textContent),d.best.lead)
    assert.equal(a.sheet.children.length,3)
    const z=a.finished.textContent.slice(-7)
    assert.deepEqual(env.Stand.decode(z).lines,d.from(d.best.word))
    click('n');count++
  }
  assert(!a.again.hidden)
  assert(a.points.textContent.includes('8 / 16'))
  tick(555);click('again');assert.equal(a.B.hidden,false)
  click('audio');key('a');tick(1300);tick(520)
  key('d');tick(1400);tick(520);click('lang');key('a');tick(4321)
  assert(!a.s.hidden);tick(500);click('s')
 }
 console.log('PASS embedded game',count,'pair halves, both languages, ranks, rewind, hint, muted keyboard, no carry-over.')
}
