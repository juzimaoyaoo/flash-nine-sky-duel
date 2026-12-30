'use strict'
// The exact generated JS, DOM and timing sinks in memory, and a real loopback room.
// No external browser, account, timers that wait for a human, or outside requests.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const crypto=require('node:crypto'),{spawn}=require('node:child_process'),readline=require('node:readline')
const base=fs.existsSync('game')?'game/':''
require('./../'+base+(base?'':'FlashNine/game/')+'engine.js')
require('../src/core.js')
require('../src/stands.js')
function node(tagName='DIV'){
 const e={tagName,children:[],disabled:false,hidden:false,style:{},classList:{toggle(){}},textContent:'',value:'',
  setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},append(el){this.children.push(el)},focus(){},replaceChildren(){this.children=[]},
  querySelector(){return this.inspect??=node('BUTTON')}}
 e.firstElementChild={}
 return e
}
async function runUI(page,url='',storage=new Map()){
 const listeners={},dom={},body=node()
 for(const [,id]of page.matchAll(/ id=["']?([A-Za-z0-9-]+)/g))dom[id]=node()
 dom.code.value='0022341'
 let tick,conn=true,pending=[],stale,drop=false
 const client={crypto:crypto.webcrypto,AbortController,setTimeout,clearTimeout,
   document:{getElementById:id=>dom[id]||dom.tiles.children.find(t=>t.id===id)||dom.pit.children.find(t=>t.id===id),body,createElement:node,hidden:false},
   window:{addEventListener:(k,v)=>listeners[k]=v},
   sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},location:{origin:url},setInterval:fn=>tick=fn,
   fetch:(route,options)=>{
     assert.equal(route,'/round')
     if(!conn)return Promise.reject(Error('offline'))
     const promise=fetch(url+route,{...options,headers:{...options.headers,Origin:url}}).then(async response=>{
       const data=await response.json()
       if(drop){drop=false;throw Error('lost receipt')}
       if(stale){const hold=stale;stale=null;await hold}
       return {ok:response.ok,json:async()=>data}
     })
     pending.push(promise.catch(()=>{}))
     return promise
   }}
 vm.createContext(client)
 for(const [,s]of page.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(s,client)
 const flush=async()=>{while(pending.length)await Promise.all(pending.splice(0));await new Promise(setImmediate)}
 const get=client.document.getElementById
 async function tap(id){const t=get(id);assert(t&&!t.disabled&&!t.hidden,id+' unavailable');t.onclick();await flush()}
 await flush()
 return {tap,get,flush,dom,watch:async()=>{await tick();await flush()},online:v=>conn=v,lose:()=>drop=true,
 send:(origin,frame,code)=>listeners.message({origin,source:frame,data:{flight:code}})}
}
const val=(c,id)=>c.get(id).textContent
const play=async(c,mask)=>{for(let i=0;i<9;i++)if(mask>>i&1)await c.tap('g'+(i+1));await c.tap('lock')}
async function pass(){
 const host=await runUI(fs.readFileSync(base+'Crowd-Final.html','utf8'))
 const {tap,dom}=host
 dom.code.value='3333333'
 await tap('open');assert.match(val(host,'message'),/Check/)
 for(const [code,a,b] of [['0022341',320,258],['0002112',128,32],['0002794',32,128],['0001936',160,136],['0002090',136,160]]){
  dom.code.value=code;await tap('open');assert(!dom.play.hidden);assert(dom.finish.hidden)
  const puzzle=Stand.challenge(code)
  await play(host,a);assert(dom.play.hidden);assert(dom.finish.hidden)
  await tap('pass');assert(!dom.play.hidden);assert(dom.wait.hidden)
  assert.equal(host.get('g9')['aria-pressed'],'false')
  await play(host,b)
  assert.equal(val(host,'count'),'2 locked')
  await tap('reveal')
  assert.match(val(host,'winner'),/Seat 02 wins/)
  assert(val(host,'outcome').includes('+'+puzzle.high))
  dom.winners.children[1].inspect.onclick()
  assert(val(host,'review').includes('Seat 01'))
 }
 console.log('PASS five offline two-seat reveals, reset and inspection')
}
async function run(){
 await pass()
 const server=spawn(process.env.PYTHON||'python3',['-B','-u','arena.py','--port','0'],{stdio:['ignore','pipe','inherit']})
 try{
   const lines=readline.createInterface({input:server.stdout})
   const x=await new Promise((ok,no)=>{lines.once('line',ok);server.once('error',no);server.once('exit',()=>no(Error('server exited')))})
   lines.close()
   const origin=x.split(' ')[1].replace('/desk','')
   assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
   const html=async path=>(await fetch(origin+path)).text()
   const seat=await html('/'),desk=await runUI(await html('/desk'),origin)
   const records=new Map(),john=await runUI(seat,origin,records),kim=await runUI(seat,origin)
   await desk.tap('race')
   const frame=desk.get('pilot')
   frame.contentWindow={}
   desk.send('https://example.org',frame.contentWindow,'0002112');desk.send(origin,{},'0002112')
   assert.equal(desk.dom.code.value,'0022341')
   desk.send(origin,frame.contentWindow,'0002112');assert.equal(desk.dom.code.value,'0002112')
   desk.dom.fixture.value='0002794';desk.dom.fixture.onchange()
   desk.send(origin,frame.contentWindow,'0022341')
   assert.equal(desk.dom.code.value,'0002794')
   await desk.tap('captured')
   assert.equal(desk.dom.code.value,'0022341')
   await desk.tap('open');await john.watch();await kim.watch()
   john.lose()
   await play(john,320)
   assert.match(val(john,'message'),/Connection/)
   await john.watch();assert.equal(val(john,'seat'),'Seat 01')
   const resumed=await runUI(seat,origin,records)
   assert.equal(val(resumed,'seat'),'Seat 01')
   assert(resumed.dom.play.hidden)
   kim.online(false);await kim.watch();assert(kim.dom.lock.disabled)
   kim.online(true);await kim.watch()
   await play(kim,258);await desk.watch()
   assert.equal(val(desk,'count'),'2 locked')
   for(const c of [desk,john,kim])assert(c.dom.finish.hidden)
   await desk.tap('reveal');await john.watch();await kim.watch()
   for(const c of [desk,john,kim]){
      assert(!c.dom.finish.hidden)
      assert.match(val(c,'winner'),/Seat 02 wins/)
      assert.equal(c.dom.winners.children.length,2)
   }
   assert.match(val(john,'cue'),/#2 of 2/)
   assert.match(val(kim,'cue'),/#1 of 2/)
   console.log('PASS actual HTTP desk, two fan views, lost response, refresh and disconnect')
   desk.dom.code.value='0002794';await desk.tap('open');await kim.watch()
   assert.equal(val(kim,'count'),'0 locked')
   assert.match(val(kim,'lastlabel'),/Seat 02 #1/)
   await kim.tap('g8')
   await desk.tap('reveal');await desk.tap('open')
   await kim.tap('lock')
   assert.match(val(kim,'message'),/round changed/)
   await kim.watch()
   assert.equal(val(kim,'count'),'0 locked')
   assert(!kim.dom.play.hidden)
   await play(kim,128)
   assert(!kim.dom.pass.hidden)
   await kim.tap('pass')
   await play(kim,32)
   await desk.tap('reveal')
   await desk.tap('open')
   await kim.watch()
   assert.match(val(kim,'lastlabel'),/Seat 01 #1/)
   assert.match(val(kim,'lastlabel'),/Seat 02 #2/)
   assert.equal(val(kim,'count'),'0 locked')
   assert(!kim.dom.play.hidden)
   console.log('PASS recovery after missed reveal, multi-fan tablet, manual race retained')
   console.log('PASS late pick during same-code round change, no carry-over')
 }finally{server.kill('SIGINT')}
}
run().catch(e=>{console.error(e);process.exitCode=1})
