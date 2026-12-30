// No chosen lane is public until the reveal, including on the spectator display.
;(()=>{
'use strict'
const C=Crowd
function make(seed,emit=()=>{}){
 const s={page:'ready',t:0,age:0,world:0,idle:0,serial:0,cn:false,muted:false,paused:false,mode:0,lastRace:'',fan:null,ticket:'',warn:''}
 const sound=x=>{if(!s.muted)emit(x)}
 const go=page=>{s.page=page;s.serial++;s.age=0;s.idle=0}
 const shoe=LastGate.deal(seed)
 s.hand=shoe.home()
 function menu(){s.fan=null;s.paused=false;s.hand=shoe.home();go('ready')}
 function decide(k){
    shoe.settle(s.hand,k)
    go('finale')
    sound('launch')
 }
 let hidden=['','']
 function gate(){
    go('pick');s.limit=[5400,3800,3200,3000,2700,2500,2350,2150,2350][s.n]
    s.locked=[false,s.mode!==2];s.auto=[false,false]
    hidden=['',s.mode===2?'':C.rival(s.seed,s.lines,s.banks,s.mode===3)]
 }
 function start(mode){
    Object.assign(s,{mode,seed:seed()>>>0,n:0,banks:[C.init(),C.init()],lines:['',''],result:null,autoCount:[0,0],paused:false})
    gate();sound('launch')
 }
 function fly(){
    hidden.forEach((v,i)=>{if(!v){hidden[i]='B';s.auto[i]=true;s.autoCount[i]++}})
    s.launch=-.46+.46*Math.min(1,s.age/s.limit)
    const next=C.step(s.banks,...hidden,s.n===8)
    s.lines=s.lines.map((line,i)=>line+hidden[i])
    s.result={...next,x:hidden[0],y:hidden[1],before:s.banks}
    go('fly')
 }
 function finish(){
    const p=C.rewind(s.lines,s.seed),fresh=p.side?[s.banks[1],s.banks[0]]:s.banks
    if(!fresh.every((b,j)=>b.bank===p.base.totals[j]))throw Error('Replay differs')
    Object.assign(s,{r:p,code:p.orig,current:p.base,hint:-1,winner:p.base.lead===0?-1:1-p.side,last:-1,won:false,assists:0,moves:0,over:0})
    if(s.autoCount.some(n=>n<9)){
       s.finished=Stand.encode(s.lines,s.mode===2?Number(s.autoCount.some(Boolean)):2)
       if(s.mode!==2&&s.autoCount[0]===9)s.finished=''
    }else s.finished=''
    if(s.finished)s.lastRace=s.finished
    go('edit')
 }
 function setCode(code,j){
    s.code=code;s.current=s.r.value(code);s.last=j;s.hint=-1;s.age=0;s.over=0
    s.used=C.count(code^s.r.orig);s.moves++
    s.won=s.current.lead>0
    sound(s.won?'perfect':s.used===s.r.limit?'miss':'pass')
    if(s.won)s.serial++
 }
 // The practice entry uses an actual solved line from the recorded exhibition.
 function counter(sample){
    const x=sample?C.encode('GGBBBBGBG'):s.code
    const y=sample?C.encode('BGGGBGGGG'):C.encode(s.r.rival)
    const seed0=sample?767:s.seed
    if(sample)s.mode=2
    const d=Counter.puzzle(x,y,sample?0:s.r.side,seed0)
    s.defense=d;s.inspect=-1;s.drill=sample;s.choice=d.start.indexOf(Math.min(...d.start))
    s.assists=0;s.moves=0;s.paused=false
    go('counter')
    rebuild(x,-1,true)
 }
 function rebuild(code,i,silent=false){
    const d=s.defense
    s.code=code;s.last=i;s.used=C.count(d.x^code);s.hint=-1;s.over=0;s.age=0;s.idle=0
    s.duels=d.value(code)
    s.results=s.duels.map(r=>r.lead)
    if(d.scores(code).some((v,k)=>v!==s.results[k]))throw Error('Rival replay did not agree')
    s.won=s.results.every(v=>v>0)
    s.choice=s.results.indexOf(Math.min(...s.results))
    if(!silent){
       s.moves++
       sound(s.won?'perfect':s.used===d.depth?'miss':'pass')
       if(s.won)s.serial++
    }
 }
 function defend(k){
    const d=s.defense
    if(k==='i'){
       s.idle=0
       s.inspect=s.inspect>=0?-1:(d.targets[s.choice]||9)-1
       s.serial++
       return
    }
    if(s.inspect>=0){
       if(k==='v'||/^[qwe]$/.test(k)){s.choice=k==='v'?(s.choice+1)%s.results.length:'qwe'.indexOf(k);s.inspect=(d.targets[s.choice]||9)-1}
       else if(/^[1-9]$/.test(k))s.inspect=+k-1
       else return
       s.idle=0
       return
    }
    if(k===' '){if(s.age>420)start(s.mode);return}
    if(k==='v'||/^[eqw]$/.test(k)){
       s.choice=k==='v'?(s.choice+1)%s.results.length:'qwe'.indexOf(k)
       s.idle=0;s.hint=-1;s.over=0
       return
    }
    if(s.won)return
    if(k==='r'){rebuild(d.x,-1);return}
    if(k==='h'){
       s.hint=d.hint(s.code);s.over=0;s.assists++;s.idle=0;return
    }
    if(!/^[1-9]$/.test(k))return
    const i=+k-1,next=s.code^(1<<i)
    if(C.count(next^d.x)>d.depth){s.over=1700;return}
    rebuild(next,i)
 }
 function pause(){
    if(!s.paused&&['pick','fly','edit','counter','finale','result'].includes(s.page)){s.paused=true;s.serial++;s.idle=0}
 }
 function stands(k){
    s.warn='';s.idle=0
    if(k==='i'&&s.fan&&!s.fan.grade){s.rules=!s.rules;s.serial++;return}
    if(k==='t')s.rules=false
    if(s.rules)return
    if(k==='t'){s.fan=null;s.ticket='';go('stands');return}
    if(!s.fan){
       if(k==='backspace'){s.ticket=s.ticket.slice(0,-1);return}
       if(k==='r'){s.ticket='';return}
       if(/^[0-9]$/.test(k)){
          if(s.ticket.length<7)s.ticket+=k
          else s.warn='long'
          return
       }
       if(k!=='enter'&&k!=='x'&&k!=='v')return
       if(k==='v'&&!s.lastRace)return
       const item=Stand.challenge(k==='x'?Stand.sample:k==='v'?s.lastRace:s.ticket)
       if(!item){s.warn='invalid';sound('miss');return}
       s.fan=item;s.fan.example=k==='x';go('stands');sound('launch');return
    }
    const done=Stand.play(s.fan,k)
    if(done==='scored'){s.serial++;s.age=0;sound(s.fan.grade.lead>0?'perfect':'miss')}
    if(done==='retry'){s.serial++;s.age=0}
    if(done==='full'||done==='short')s.warn=done
 }
 function action(k){
    if(k==='z'){s.cn=!s.cn;return}
    if(k==='m'){s.muted=!s.muted;return}
    if(k==='escape'){menu();return}
    if(s.paused){if(k==='p'||k===' '){s.paused=false;s.serial++;s.idle=0}return}
    if(s.page==='stands'){stands(k);return}
    if(k==='t'&&['ready','result'].includes(s.page)){stands('t');return}
    if(k==='p'){pause();return}
    if(s.page==='ready'||s.page==='result'){
        if(s.page==='ready'&&(k==='a'||k==='d')){decide(k==='a'?0:1);return}
        if(k==='n'&&s.page==='result'){s.hand=shoe.draw();go('ready');return}
        if(k==='c'){counter(true);return}
        if(['1','2','3',' '].includes(k))start(k===' '?1:+k)
        return
    }
    if(s.page==='pick'){
        const p='adjl'.indexOf(k)
        if(k.length!==1||p<0)return
        const i=p>>1
        if(!s.locked[i]&&s.age<s.limit){
           hidden[i]=p%2?'G':'B'
           s.locked[i]=true
           s.idle=0;sound('pass')
        }
        return
    }
    if(s.page==='counter'){defend(k);return}
    if(s.page!=='edit')return
    if(k==='c'&&s.won){counter(false);return}
    if(k===' '){if(s.age>420)start(s.mode);return}
    if(s.won)return
    if(k==='r'){setCode(s.r.orig,-1);s.idle=0;return}
    if(k==='h'){
        s.hint=s.r.hint(s.code);s.assists++;s.idle=0
        if(s.hint===-1)s.hint=-2
        return
    }
    if(!/^[1-9]$/.test(k))return
    const j=+k-1,next=s.code^(1<<j)
    if(C.count(next^s.r.orig)>s.r.limit){s.over=1400;return}
    s.idle=0;setCode(next,j)
 }
 function tick(dt){
    if(!Number.isFinite(dt)||dt<0)throw Error('Invalid clock')
    if(dt>800){pause();dt=0}
    s.idle+=dt
    if(s.paused){if(s.idle>=45000){menu()}return}
    s.t+=dt;s.age+=dt
    s.world+=dt*(s.page==='fly'?1.45:.58)/1000
    if(s.page==='stands')return
    if(s.page==='finale'){
       if(s.age>=720){go('result');sound(s.hand.paths[s.hand.choice].gap>0?'perfect':'miss')}
    }else if(s.page==='result'&&s.idle>=45000||s.page==='ready'&&!s.hand.first&&s.idle>=90000)menu()
    else if(s.page==='pick'&&(s.age>=s.limit||s.age>=530&&s.locked.every(Boolean)))fly()
    else if(s.page==='fly'){
        if(s.age>=620&&s.banks!==s.result.after){
            s.banks=s.result.after
            sound(s.result.x==='G'&&s.result.y==='G'?'miss':s.n===8?'perfect':'pass')
        }
        if(s.age>=1470){if(++s.n===9){s.used=0;finish()}else gate()}
    }else if(s.page==='edit'||s.page==='counter'){
       s.over=Math.max(0,s.over-dt)
       if(s.idle>=(s.won&&!(s.page==='counter'&&s.inspect>=0)?17000:45000))menu()
    }
 }
 return {s,tick,action,pause}
}
globalThis.CrowdGame=make
})()
