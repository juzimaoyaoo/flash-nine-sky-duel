// Same code runs on a static site and at the loopback booth. Network play,
// tracking and persistent identity are intentionally absent.
;(function () {
    'use strict'
    const F = Flight, canvas = document.getElementById('field'), ctx = canvas.getContext('2d', {alpha: false})
    const controls = document.getElementById('controls'), ann = document.getElementById('ann')
    const standalone=Object.hasOwn(globalThis,'OFFLINE_CHALLENGE')
    const booth = !standalone && location.hostname === '127.0.0.1' && location.port === '8749'
    let memory = {}, prior = '', start = 0, last = performance.now(), lastAction = last, seen = 0, prevRound = -1,
        matches = 0, dirty = true
    const cache = 'flash-nine-v1-', unsaved = new Set()

    function read(k) {
        if (standalone||unsaved.has(k)) return memory[k]
        try {
            return JSON.parse(localStorage.getItem(cache + k))
        } catch {
            return memory[k]
        }
    }

    function write(k, v) {
        memory[k] = v
        if(standalone)return true
        try {
            localStorage.setItem(cache + k, JSON.stringify(v));
            unsaved.delete(k);
            return true
        } catch {
            unsaved.add(k);
            return false
        }
    }

    const fresh = () => {
        let v = read('scores');
        return v?.day === F.day() && Array.isArray(v.scores) ? v : F.empty()
    }
    const dailyCrown=()=>{
        const board=read('crown'),day=F.day()
        return board?.day===day&&Array.isArray(board.scores)?board:{day,scores:[]}
    }
    const u = {
        crownTable:dailyCrown(),crownBoard:!!dailyCrown().scores.length,
        page: location.hash === '#board' ? 'board' : 'home',
        names: ['ICE', 'JET'],
        mode: 'solo',
        ghost: null,
        clock: 0,
        idle: 0,
        table: fresh(),
        note: booth ? 'FLIGHT DESK' : 'LOCAL BOARD',
        full: false,
        mute: !!read('muted'),
        elapsed: 0,
        hover: null
    }
// Live flights send scores. The unranked booth puzzle sends anonymous
// gate outcomes, never raw moves, timestamps, contacts or personal identifiers.
    let relay = null, nextUpdate = 0, expires = 0
    try {
        if (!standalone && location.protocol !== 'file:' && typeof BroadcastChannel === 'function') {
            relay = new BroadcastChannel('flash-nine:' + location.pathname.replace(/index\.html$/, ''))
            relay.onmessage = ({data: msg}) => {
                if (u.page !== 'board') return
                u.live = msg;
                if(msg)u.crownBoard=!!msg.rush
                if(msg?.rush&&msg.table)u.crownTable=msg.table
                expires = performance.now() + (msg?.final ? 5200 : 1750);
                dirty = true
            }
        }
    } catch {
    }

    function announce(final = false) {
        if (!relay || !u.run || u.replay) return
        const scores = u.run.players.map((p, j) => ({name: p.name, points: F.result(u.run, j, u.elapsed).points}))
        if (u.mode === 'echo') scores.push({name: 'GHOST', points: F.result(u.ghost, 0, u.elapsed).points})
        relay.postMessage({scores, ring: 1 + F.status(u.elapsed).i, paused: u.paused, final})
    }

    const sounds = {}
    for (let name of ['perfect', 'launch', 'miss', 'pass']) {
        const a = new Audio(name + '.mp3');
        a.preload = 'auto';
        a.volume = name === 'launch' ? .35 : .53;
        sounds[name] = a
    }

    function fx(name) {
        if (u.mute) return
        const a = sounds[name];
        a.currentTime = 0
        try {
            a.play().catch(() => {
            })
        } catch {
        }
    }

    function rnd() {
        if (globalThis.crypto?.getRandomValues) return crypto.getRandomValues(new Uint32Array(1))[0] || 1
        return 1 + Math.floor(Math.random() * 4294967295)
    }

    function token() {
        return [rnd(), rnd()].map(n => Number(n).toString(16).padStart(8, '0')).join('')
    }

    // Two pilots can press different buttons between animation frames.
    // Keep simultaneous steering, discard actions from a departed screen.
    let screenEpoch=0
    function page(name) {
        screenEpoch++
        u.page = name;
        u.hover = null;
        lastAction = performance.now();
        dirty = true
    }

    let exhibition=0,turn=0,deckStart
    function offer(){
        // An unranked warm-up does not replace the last ranked puzzle.
        if(u.rush.practice)return
        u.offer=null
        const tape=Flip.record(u.rush)
        const c=Flip.build(tape,u.rush.seed,'LAST RACE')||Flip.rescue(tape,u.rush.seed)
        if(c)u.offer=c
    }

    function openCall(first,team=false,showcase=null){
        const priorCall=u.call
        const won=!!(!first&&priorCall&&priorCall.pick>=0&&priorCall.landing?.won)
        const retry=!first&&!won
        const last=first&&(showcase||u.offer)
        const index=retry?priorCall.index:exhibition
        if(index>0&&!retry&&!last&&deckStart===undefined)deckStart=rnd()%(Flip.deckSize/3)
        const challenge=retry?priorCall.challenge:last||Flip.draw(index,deckStart)
        const attempts=retry?priorCall.attempts+Number(priorCall.landing.match):1
        if(!retry&&!last)exhibition++
        const chain=first||priorCall.chain===3?0:priorCall.chain
        // A tag turn has two owners. Only a completed win passes the baton.
        const tag=first?team:priorCall.tag
        const caller=!tag?0:first?1:won?1-priorCall.caller:priorCall.caller
        u.call={tag,caller,pilot:tag?1-caller:0,committed:false,challenge,index,attempts,pick:-1,chain,limit:Flip.windowMs(chain),age:0,landing:null}
        turn=performance.now()
        nextUpdate=0
        page('call')
        fx('launch')
    }
    function takeFlight(challenge) {
        if(!challenge)return
        u.ticket={challenge,gate:0,playing:true,age:0,notice:'',standalone}
        page('pocket')
    }
    // Playback reconstructs outcomes, never the timing of individual inputs.
    function inspectGate(delta) {
        const z=u.ticket
        z.gate=Math.max(0,Math.min(8,z.gate+delta))
        z.age=z.gate*1020
        z.playing=false
        z.notice=''
    }
    function callAction(key,now){
        const v=u.call
        if(u.page!=='call'||!v)return
        // Use the same bounded event timestamp as a ranked turn.
        const elapsed=now-turn
        if(elapsed<0)return
        if((v.pick<0&&elapsed>=30000)||(v.landing&&elapsed>=12500))return home()
        if(v.pick>=0&&!v.landing&&/^aim[0-2]$/.test(key)){
            const dt=elapsed
            // No preselection from a button held over from the card view.
            if(dt>=0&&dt<v.limit&&(!v.tag||(!v.committed&&v.age>0))){
                Crown.steer(v.flight,dt,0,Number(key[3]))
                if(v.tag){
                    v.committed=true
                    nextUpdate=0
                    fx('pass')
                }
            }
            return
        }
        if(key==='nextCase'&&v.landing&&v.age>=2150)return openCall(false)
        if(v.pick!==-1||!/^pick[0-2]$/.test(key))return
        v.pick=Number(key[4])
        v.flight=Flip.runway(v.challenge,v.pick,!!v.challenge.opener)
        v.jet=Crown.position(v.flight,0,0)
        v.age=0;turn=performance.now();nextUpdate=0;screenEpoch++;u.hover=null
        fx('pass')
    }

    function advanceCall(now){
        const q=u.call, before=q.age
        q.age=Math.max(0,now-turn)
        if(q.pick>=0&&!q.landing){
            q.jet=Crown.position(q.flight,0,Math.min(q.limit,q.age))
            if(q.age>=q.limit){
                if(q.challenge.opener&&q.firstLane===undefined){
                    // A handoff must begin on a visible frame. Retire every stale button.
                    q.firstLane=q.jet.lane
                    q.firstOK=q.firstLane===q.flight.target
                    const p=q.challenge
                    const firstMove=Flip.move(p,p.opener,q.firstLane)
                    q.remaining=Flip.score(Flip.replace(p.choices,p.opener.i,firstMove),p.seed).lead
                    q.flight=Flip.runway(q.challenge,q.pick)
                    q.jet=Crown.position(q.flight,0,0)
                    q.committed=false
                    if(q.tag)q.pilot=q.caller
                    q.age=0;turn=now;screenEpoch++;u.hover=null
                    nextUpdate=0;dirty=true
                    fx(q.firstOK?'launch':'miss')
                }else{
                q.landing=Flip.settle(q.challenge,q.pick,q.jet.lane,q.firstLane)
                q.chain=q.landing.won?q.chain+1:0
                q.age-=q.limit;turn+=q.limit
                fx(q.landing.match?'launch':'miss')
                }
            }
        }else if(q.landing&&before<2150&&q.age>=2150){
            fx(q.landing.won?'perfect':'miss')
        }
        if(q.age>=(q.pick<0?30000:12500)){
            home()
        }else if(relay&&now>=nextUpdate){
            const {flight,...view}=q
            // Positions suffice for the crowd. Never broadcast a steering trace.
            if(flight)view.flight={route:flight.route,rival:flight.rival,target:flight.target}
            relay.postMessage({call:view})
            nextUpdate=now+100
        }
    }

    function closeCrown(){
        if(!u.replay)offer()
        if (!u.replay && !u.rush.practice && u.rush.moves[0].length + (u.rush.cpu ? 0 : u.rush.moves[1].length)) {
            const {day,scores:old}=dailyCrown()
            const scores=u.grid.pilots.slice(0,u.rush.cpu?1:2).filter((_,j)=>u.rush.moves[j].length).map(p=>({name:p.name,points:p.bank}))
            u.crownTable={day,scores:old.concat(scores).sort((a,b)=>b.points-a.points).slice(0,9)}
            write('crown',u.crownTable)
        }
        if(!u.replay)broadcastRush(true)
        page('end');u.idle=0
    }
    function broadcastRush(final){
        if(!relay||u.replay||u.rush.practice)return
        relay.postMessage({rush:true,final,offer:!!u.offer,paused:u.paused,ring:Math.min(9,u.grid.n+1),
            scores:u.grid.pilots.map(p=>({name:p.name,points:p.bank,load:p.load})),
            table:u.crownTable})
    }
    function home() {
        if(u.page==='call')relay?.postMessage(null)
        u.call=null
        u.rush=null;u.grid=null
        if (u.page === 'play' && !u.replay) relay?.postMessage(null)
        u.live = null;
        u.paused = false;
        u.replay = false;
        u.run = null;
        u.elapsed = 0
        matches++;
        u.names = [0, 1].map(j => F.names[(j + matches * 2) % F.names.length])
        if (location.hash === '#board') {
            try {
                history.replaceState(null, '', location.pathname + location.search)
            } catch {
            }
        }
        page('home')
    }

    function play(replay = false) {
        if (['raid','bot'].includes(u.mode)){
            if(!replay){
                u.rush=Crown.create(rnd(),u.names,u.mode==='bot')
                if(u.practice&&u.rush.cpu){
                    u.rush.practice=true
                    relay?.postMessage(null)
                }
            }
            u.grid=Crown.state(u.rush,0)
            u.crownTable=dailyCrown()
        } else if (!replay) u.run = F.create(token(), u.mode === 'echo' ? u.ghost.seed : rnd(), u.names.slice(0, u.mode === 'duel' ? 2 : 1))
        u.crownBoard=!!u.rush
        u.replay = replay;
        u.paused = false;
        u.elapsed = 0;
        seen = 0;
        prevRound = -1
        start = performance.now();
        nextUpdate = 0;
        page('play');
        fx('launch')
    }

    function pause() {
        if (u.page !== 'play' || u.paused) return;
        u.paused = true;
        dirty = true;
        lastAction = performance.now()
    }

    function resume() {
        last = performance.now();
        start = last - u.elapsed;
        u.paused = false;
        dirty = true;
        lastAction = performance.now()
    }

    async function data(path, config) {
        const res = await fetch(path, {cache: 'no-store', signal: AbortSignal.timeout(3500), ...config})
        if (!res.ok) throw Error('Flight desk unavailable')
        return res.json()
    }

    async function publish(run) {
        const won = run.players.length === 1 || F.compare(F.result(run, 0), F.result(run, 1)) <= 0 ? 0 : 1
        // Preserve the rival while watching a replay. An echo never competes on the board.
        u.nextGhost = {...run, players: [run.players[won]]}
        if (!booth) {
            u.table = F.merge(fresh(), run)
            u.note = write('scores', u.table) ? 'LOCAL BOARD' : 'SESSION ONLY'
            return
        }
        u.note = 'SAVING'
        for (let i = 0; i < 2; i++) {
            try {
                u.table = await data('/api/run', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(run)
                })
                u.note = 'DESK VERIFIED';
                return
            } catch {
            }
        }
        u.note = 'DESK OFFLINE · NOT RANKED'
    }

    async function refresh() {
        if (booth) {
            try {
                u.table = await data('/api/board');
                u.note = 'FLIGHT DESK'
            } catch {
                u.note = 'OFFLINE'
            }
        } else u.table = fresh()
        dirty = true
    }

    function tap(side, lane, now) {
        if (u.page !== 'play' || u.paused || u.replay) return
        let time = now - start
        if(u.rush){
            if(!side||!u.rush.cpu) Crown.steer(u.rush,time,side,lane)
            return
        }
        if (!F.take(u.run, time, side, lane)) return
        const {i} = F.status(time)
        const points = F.award(i, F.course(u.run.seed)[i], u.run.players[side].taps[i])[0]
        fx(points === 300 ? 'perfect' : points ? 'pass' : 'miss')
    }

    function end() {
        page('end');
        u.idle = 0
        if (!u.replay) {
            announce(true);
            void publish(u.run)
        }
        dirty = true
    }

    function action(key, now = performance.now()) {
        lastAction = performance.now();
        dirty = true
        if (/^lane[012]$/.test(key) && u.mode !== 'duel') return tap(0, +key[4], now)
        if (/^hit[01][012]$/.test(key)) return tap(+key[3], +key[4], now)
        if(/^(pick|aim)[0-2]$/.test(key)||key==='nextCase')return callAction(key,now)
        switch (key) {
            case 'pocket':
                if(u.page==='home')takeFlight(u.offer||u.keepsake||Pocket.example())
                else if(u.page==='end'&&u.rush&&!u.rush.practice&&u.offer)takeFlight(u.offer)
                break
            case 'inspectPrev':
            case 'inspectNext':
                if(u.page==='pocket')inspectGate(key==='inspectPrev'?-1:1)
                break
            case 'inspectPlay':
                if(u.page==='pocket'){
                    const z=u.ticket
                    if(!z.playing&&z.gate===8){z.age=0;z.gate=0}
                    z.playing=!z.playing;z.notice=''
                }
                break
            case 'carry':
                if(u.page==='pocket'&&!standalone){
                    const token=Pocket.pack(u.ticket.challenge)
                    try{
                        if(!token||typeof globalThis.downloadRace!=='function')throw Error('Unavailable')
                        globalThis.downloadRace(token)
                        u.ticket.notice='DOWNLOAD REQUESTED    /    OPEN THE HTML FILE TO PLAY'
                    }catch{
                        u.ticket.notice='SAVE UNAVAILABLE    /    PLAY HERE WITH C OR V'
                    }
                }
                break
            case 'double':
                if(u.page==='home')openCall(true,true,Flip.rescue(['GGBBBBBBB','BGGGBGGGG'],758,'PRACTICE'))
                break
            case 'tag':
            case 'call':
                if(u.page==='pocket'){
                    openCall(true,key==='tag',u.ticket.challenge)
                    break
                }
                if(u.page==='home'||(u.page==='end'&&u.rush&&!u.rush.practice))openCall(true,key==='tag')
                break
            case 'raceNow':
                if(u.page==='call'&&u.call?.landing&&u.call.age>=2150){
                    home()
                    u.practice=false;u.mode='bot';page('setup')
                }
                break
            case 'raid':
            case 'bot':
            case 'solo':
            case 'duel':
            case 'echo':
                if (key === 'echo' && !u.ghost) return
                u.practice=false;u.mode = key;
                page('setup');
                break
            case 'pause':
                pause();
                break
            case 'resume':
                resume();
                break
            case 'coach':
                if(u.page==='setup'&&u.mode==='bot'){u.practice=true;play()}
                break
            case 'graduate':
                if(u.page==='end'&&u.rush?.practice){u.practice=false;play()}
                break
            case 'retry':
            case 'fly':
                play();
                break
            case 'watch':
                play(true);
                break
            case 'sound':
                u.mute = !u.mute;
                write('muted', u.mute);
                if (!u.mute) fx('pass'); else Object.values(sounds).forEach(a => a.pause());
                break
            case 'swap':
                u.crownBoard=!u.crownBoard;break
            case 'board':
                u.crownTable=dailyCrown()
                page('board');
                void refresh();
                break
            case 'menu':
            case 'back':
                if (u.nextGhost) u.ghost = u.nextGhost
                home();
                break
            case 'full':
                try {
                    if (document.fullscreenElement) document.exitFullscreen().catch(() => {
                    })
                    else document.documentElement.requestFullscreen().catch(() => {
                    })
                } catch {
                }
                break
            case 'name0':
            case 'name1': {
                if(key==='name1'&&u.mode==='bot')return
                let side = +key[4], i = F.names.indexOf(u.names[side])
                do {
                    i = (i + 1) % F.names.length
                } while (F.names[i] === u.names[1 - side])
                u.names[side] = F.names[i];
                break
            }
        }
    }

    function eventTime(event) {
        const time = performance.now()
        return event.timeStamp <= time && event.timeStamp > time - 110 ? event.timeStamp : time
    }

    const down = new Set()
    addEventListener('keydown', e => {
        if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || down.has(e.code)) return
        if (e.key === 'Tab') return
        down.add(e.code)
        let k = e.key.toLowerCase(), id
        if (k === 'escape') id = u.page === 'play' ? (u.paused ? 'resume' : 'pause') : 'back'
        else if ((k === 'enter' || k === ' ') && e.target.tagName === 'BUTTON') {
            if(e.target.screenEpoch!==screenEpoch)return
            id = e.target.dataset.id
        }
        else if (u.page === 'home') id = ({
            p:'pocket',c:'call',v:'tag',x:'double','3':'bot','4':'raid',
            '1': 'solo',
            '2': 'duel',
            e: 'echo',
            b: 'board',
            ' ': 'solo',
            enter: 'solo',
            m: 'sound',
            f: 'full'
        })[k]
        else if (u.page === 'setup') id = ({' ': 'fly', enter: 'fly', t:'coach', a: 'name0', j: 'name1'})[k]
        else if(u.page==='pocket') id=({c:'call',v:'tag',s:'carry',arrowleft:'inspectPrev',arrowright:'inspectNext',' ':'inspectPlay'})[k]
        else if (u.page === 'call') {
            const selecting=u.call.pick===-1
            const chars=(selecting?u.call.caller:u.call.pilot)?'jkl':'asd'
            if(k.length===1&&chars.includes(k))id=(selecting?'pick':'aim')+chars.indexOf(k)
            else id=({'3':'raceNow',' ':'nextCase',enter:'nextCase'})[k]
        }
        else if (u.page === 'end') id = ({p:'pocket',c:'call',v:'tag',' ': 'retry', enter: 'retry', r: 'watch', t:'graduate', n: 'menu'})[k]
        else if (u.page === 'play') {
            if (k === 'p' || (k === ' ' && u.paused)) id = u.paused ? 'resume' : 'pause'
            else {
                const index = ['KeyA', 'KeyS', 'KeyD', 'KeyJ', 'KeyK', 'KeyL'].indexOf(e.code)
                const arrow = ['ArrowLeft', 'ArrowDown', 'ArrowRight'].indexOf(e.code)
                if (index >= 0) id = 'hit' + Math.floor(index / 3) + (index % 3)
                else if (arrow >= 0 && u.mode !== 'duel') id = 'hit0' + arrow
            }
        }
        if (id) {
            e.preventDefault();
            action(id, eventTime(e))
        }
    })
    addEventListener('keyup', e => down.delete(e.code))

    function away() {
        down.clear();
        pause()
    }

    addEventListener('blur', away);
    let hiddenFlight=null
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            away()
            if(u.page==='call'&&u.call?.pick>=0&&!u.call.landing&&!hiddenFlight){
                hiddenFlight={call:u.call,at:performance.now()}
            }
        } else if(hiddenFlight){
            const {call,at}=hiddenFlight
            hiddenFlight=null
            if(u.page==='call'&&call===u.call){
                const gap=performance.now()-at
                if(gap>=45000)home()
                else turn+=Math.max(0,gap)
                dirty=true
            }
        }
    })
    addEventListener('storage', e => {
        if(e.key===cache+'crown'){u.crownTable=dailyCrown();dirty=true}
        if (e.key === cache + 'scores' && u.page === 'board') void refresh()
    })
    document.addEventListener('fullscreenchange', () => {
        u.full = !!document.fullscreenElement;
        dirty = true
    })

    function sync(list) {
        const epoch=screenEpoch
        const report=u.page==='pocket'?'|'+u.ticket.gate+'|'+u.ticket.notice:''
        const shape = epoch+report+'|'+list.map(b => b.key + b.name + b.x).join('|')
        if (prior === shape) return
        prior = shape;
        controls.replaceChildren()
        for (let v of list) {
            const b = document.createElement('button');
            b.dataset.id = v.key;
            b.screenEpoch=epoch
            b.setAttribute('aria-label', v.name)
            b.style.cssText = 'left:' + v.x / 16 + '%;top:' + v.y / 9 + '%;width:' + v.w / 16 + '%;height:' + v.h / 9 + '%'
            b.addEventListener('pointerdown', e => {
                if (e.button === 0 && epoch===screenEpoch) {
                    e.preventDefault();
                    action(v.key, eventTime(e))
                }
            })
            b.addEventListener('click', e => {
                if (!e.detail && epoch===screenEpoch) action(v.key)
            })
            b.addEventListener('pointerenter', () => {
                u.hover = v.key;
                dirty = true
            });
            b.addEventListener('pointerleave', () => {
                if (u.hover === v.key) u.hover = null;
                dirty = true
            })
            controls.append(b)
        }
        ann.textContent = ({
            pocket:u.ticket?('Pocket race. '+u.ticket.challenge.source+'. Down '+(-u.ticket.challenge.base.lead)+'. Gate '+(u.ticket.gate+1)+'. '+u.ticket.challenge.base.rows[u.ticket.gate].map((r,i)=>(i?'Rival':'Blue')+' '+r.what+', bank '+r.bank+', cargo '+r.load).join('. ')+'. Use left and right arrows. C solo or V for two. '+u.ticket.notice):'',
            home: 'Flash Nine. P to review a pocket race. C for Steal the Win. V for Tag Team with a friend. X for a two-gate relay. Fly through nine linked gates. Press 3 to race the CPU or 4 for a crown duel. Press 1 for classic solo or 2 for a classic duel.',
            setup: u.mode==='bot'?'Space to race. T for unranked practice. Steer with A S D.':'Press space to launch. A S D and J K L.',
            play: u.paused ? 'Paused. Press P to resume.' : u.rush?'Steer into a crown alone or bank at the cyan diamond.':'Tap the gold lane when the two rings meet.',
            end: u.rush ? 'Crown Run complete. '+u.grid.pilots.map(p=>p.name+' '+p.bank).join(', ') : 'Flight complete. ' + u.run?.players.map((p, i) => p.name + ' ' + F.result(u.run, i).points).join(', '),
            call: (u.call?.tag||u.call?.challenge.opener)?Flip.signal(u.call):u.call?(u.call.pick<0?'Steal the win. Change only one gate. Down by '+(-u.call.challenge.base.lead):u.call.landing?'New margin '+u.call.landing.after.lead+'. '+Flip.coach(u.call):'Fly the highlighted gate using A, S or D'):'',
            board: 'Daily leaderboard'
        })[u.page]
    }

    let prev = 0, frames = [], low = false

    function tick(now) {
        requestAnimationFrame(tick)
        const dt = now - last;
        last = now
        if (document.hidden) return
        u.idle = now - lastAction
        if ((u.page === 'end' && u.idle > 15000) || (u.page === 'setup' && u.idle > 30000) || (u.paused && u.idle > 45000)) action('menu')
        if(u.page==='pocket'){
            if(!standalone&&u.idle>=60000)home()
            else if(u.ticket.playing){
                const z=u.ticket
                z.age+=Math.min(Math.max(dt,0),500)
                z.gate=Math.min(8,Math.floor(z.age/1020))
                if(z.age>=9180)z.playing=false
            }
        }
        if(u.page==='call')advanceCall(now)
        if (!u.paused) u.clock += minDelta(dt)
        if (u.page === 'play' && !u.paused) {
            if (dt > 750 && u.elapsed > 400) {
                pause();
                return
            }
            u.elapsed = Math.max(u.elapsed, now - start)
            if(u.rush){
                if(!u.replay) Crown.rival(u.rush,u.elapsed)
                const n=u.grid.n
                u.grid=Crown.state(u.rush,u.elapsed)
                if(u.grid.n!==n){
                    const h=u.grid.log.at(-1)[0].what
                    fx(h==='CROWN'?'perfect':h==='BANK'?'pass':'miss')
                }
                if(u.grid.done)closeCrown()
            }else{
            const st = F.status(u.elapsed), {i, ms} = st
            if (i !== prevRound) {
                prevRound = i;
                seen = 0
            }
            if (u.replay || u.mode === 'echo') {
                const runners = u.mode === 'echo' ? [u.run.players[0], u.ghost.players[0]] : u.run.players
                runners.forEach((p, n) => {
                    const tap = F.visibleTap(p, i, ms)
                    if (!tap || (seen & (1 << n)) || (!u.replay && n === 0)) return
                    seen |= 1 << n
                    const value = F.award(i, F.course(u.run.seed)[i], tap)[0]
                    fx(value === 300 ? 'perfect' : value ? 'pass' : 'miss')
                })
            }
            if (st.finished) end()
            }
        }
        if(u.page==='board'&&u.crownTable.day!==F.day())u.crownTable=dailyCrown()
        if (u.page === 'board' && u.live && now > expires) {
            u.live = null;
            dirty = true
        }
        if (u.page === 'play' && !u.replay && now >= nextUpdate) {
            nextUpdate = now + 120;
            if(u.rush)broadcastRush(false);else announce()
        }
        if (!dirty && now - prev < (u.page === 'play' && !u.paused ? 0 : u.page === 'board' || u.paused ? 180 : 32)) return
        if (u.page === 'play' && !u.paused && dt < 200 && dt > 3) {
            frames.push(dt)
            if (!low && frames.length >= 50 && frames.slice(-50).reduce((a, b) => a + b, 0) > 1480) {
                low = true;
                canvas.width = 1120;
                canvas.height = 630
            }
            if (frames.length > 120) frames.shift()
        }
        prev = now;
        dirty = false
        ctx.setTransform(canvas.width / 1600, 0, 0, canvas.height / 900, 0, 0)
        sync(paintView(ctx, u))
    }

    function minDelta(ms) {
        return Math.max(0, Math.min(80, ms)) / 1000
    }

    setInterval(() => {
        if (u.page === 'board' || u.page === 'home' && u.table.day !== F.day()) void refresh()
    }, 1000)
    if (u.page === 'board') void refresh()
    if(standalone){
        u.keepsake=Pocket.load(globalThis.OFFLINE_CHALLENGE)
        if(u.keepsake)takeFlight(u.keepsake)
    }else if(location.hash==='#pocket')action('pocket')
    else if(location.hash==='#relay')action('double')
    requestAnimationFrame(tick)
})()
