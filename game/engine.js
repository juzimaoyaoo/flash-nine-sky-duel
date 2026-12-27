// One monotonic competition clock. All judges, including the Python desk, score
// the same replay. Input timing is independent of animation frame cadence.
;(function () {
    'use strict'
    const gates = Array.from({length: 9}, (_, i) => 1900 - 75 * i)
    const starts = gates.map((_, i) => 2400 * i - 75 * i * (i - 1) / 2)
    const duration = starts[8] + gates[8] + 500
    const names = ['ICE', 'JET', 'FOX', 'EON', 'FIN', 'ACE', 'RAY', 'BEE', 'KID', 'SUN', 'OWL', 'NEO', 'UNO', 'BOB', 'ZED', 'PIP', 'SKY', 'FLY', 'WIT', 'GEM', 'AIR', 'SEA', 'TEA', 'ORB', 'INK', 'BAY', 'KAI', 'LUX', 'JOY', 'ZEN', 'RIO', 'NIX']
    const day = (d = new Date()) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')

    function course(seed) {
        let s = seed >>> 0, last = -1
        return gates.map(() => {
            s = (Math.imul(s, 1664525) + 1013904223) >>> 0
            let lane = (s >>> 16) % 3
            if (lane === last) lane = (lane + 1 + ((s >>> 8) & 1)) % 3
            return last = lane
        })
    }

    const label = ['SAFE', 'GREAT', 'PERFECT']

    function award(i, lane, tap) {
        if (!tap) return [0, 'MISSED']
        if (tap[1] < 450) return [0, 'TOO SOON']
        if (tap[0] !== lane) return [0, 'OFF LINE']
        const lead = gates[i] - tap[1], band = lead <= 160 ? 2 : lead <= 380 ? 1 : 0
        return [[100, 180, 300][band], label[band], lead]
    }

    function status(time) {
        let i = 8
        while (i && time < starts[i]) --i
        const ms = Math.floor(time - starts[i]), left = gates[i] - ms
        return {
            i,
            ms,
            gate: gates[i],
            left,
            finished: time >= duration,
            open: ms >= 450 && left >= 0,
            visible: ms >= 450,
            passed: left < 0
        }
    }

    function create(id, seed, callsigns) {
        return {id, seed, players: callsigns.map(name => ({name, taps: Array(9).fill(null)}))}
    }

    function take(run, time, side, lane) {
        const {i, ms, passed} = status(time), p = run.players[side]
        if (!p || ms < 0 || passed || p.taps[i] || !Number.isInteger(lane) || lane < 0 || lane > 2) return false
        p.taps[i] = [lane, ms]
        return true
    }

    function visibleTap(p, i, ms) {
        const a = p.taps[i]
        return a && a[1] <= ms ? a : null
    }

    function result(run, side, time = duration) {
        const p = run.players[side], lanes = course(run.seed)
        let points = 0, hits = 0, perfect = 0, total = 0
        for (let i = 0; i < 9; i++) {
            const tap = visibleTap(p, i, time - starts[i])
            if (!tap) continue
            const [value, , lead] = award(i, lanes[i], tap)
            points += value
            if (value) {
                hits++;
                total += lead;
                if (value === 300) perfect++
            }
        }
        return {name: p.name, side, id: run.id, points, hits, perfect, mean: hits ? total / hits : 9999}
    }

    function compare(a, b) {
        return b.points - a.points || b.perfect - a.perfect || a.mean - b.mean
    }

    const empty = () => ({scores: [], day: day(), plays: 0})

    function merge(table, run, now = Date.now()) {
        if (!table || table.day !== day(new Date(now))) table = empty()
        const ids = table.ids || table.scores.map(x => x.id)
        if (ids.includes(run.id)) return table
        const rows = run.players.map((_, i) => ({...result(run, i), at: now}))
        return {
            day: table.day,
            plays: table.plays + 1,
            ids: ids.concat(run.id),
            scores: table.scores.concat(rows).sort(compare).slice(0, 9)
        }
    }

    const api = {
        day,
        gates,
        starts,
        names,
        duration,
        course,
        status,
        create,
        take,
        award,
        result,
        compare,
        merge,
        empty,
        visibleTap
    }
    if (typeof module !== 'undefined') module.exports = api
    globalThis.Flight = api
})()

// Crown Run. The replay is an ordered list of steering commands per pilot.
// Both choices settle together. A pilot may bluff until the gate closes.
;(function () {
    const ends = [3350,5980,8440,10740,12900,14940,16880,18720,20460]
    const total = ends[8]+1050
    function circuit(seed) {
        let state=seed>>>0,prev=-1
        const next=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)>>>9)
        return ends.map((end,i)=>{
            let crown=next()%3
            if(crown===prev)crown=(crown+1+next()%2)%3
            prev=crown
            const safe=(crown+1+next()%2)%3
            return {crown,safe,storm:3-crown-safe,end,start:i?ends[i-1]:0}
        })
    }
    function create(seed,names,cpu) {
        return {seed,names:[names[0],cpu?'CPU':names[1]],cpu,route:circuit(seed),moves:[[],[]]}
    }
    function steer(run,ms,side,lane) {
        if(![0,1].includes(side)||![0,1,2].includes(lane)||!Number.isFinite(ms)||ms<0||ms>=ends[8])return false
        const a=run.moves[side],last=a.at(-1)
        if(last&&(last[1]===lane||ms<last[0]))return false
        a.push([Math.floor(ms),lane])
        return true
    }
    function position(run,s,time) {
        const a=run.moves[s]
        // Integrate a smooth lane step. A reversal while banking preserves
        // the current position AND its velocity. The logical choice stays instant.
        let lane=s*2,x=lane,bank=0
        for(const [ms,l] of a){
            if(ms>time)break
            const p=Math.min(1,(time-ms)/280),delta=l-lane
            x+=delta*p*p*(3-2*p)
            bank+=delta*2.20*p*(1-p)
            lane=l
        }
        return {x,lane,bank}
    }
    function state(run,time) {
        const pilots=run.names.map(name=>({name,bank:0,load:0,chain:0,max:0,crowns:0,loss:0}))
        let log=[]
        for(let g of run.route){
            if(time<g.end)break
            const lanes=[0,1].map(j=>run.moves[j][0]?.[0]<g.end?position(run,j,g.end-1).lane:-1)
            const crash=lanes.every(l=>l===g.crown)
            log.push(pilots.map((p,j)=>{
                const l=lanes[j],before=p.bank,load=p.load
                let what,amount
                if(l<0){
                    what='IDLE';amount=0
                }else if(l===g.safe){
                    what='BANK';amount=100+load;p.bank+=amount;p.load=p.chain=0
                }else if(l===g.crown&&!crash){
                    what='CROWN';amount=200+Math.min(p.chain,3)*60
                    p.crowns++;p.chain++;p.max=Math.max(p.chain,p.max);p.load+=amount
                }else{
                    what=l===g.storm?'STORM':'CLASH';amount=-load
                    p.loss+=load;p.load=p.chain=0
                }
                if(g.end===ends[8]){p.bank+=p.load;p.load=0}
                return {what,amount,before,bank:p.bank,load:p.load,lane:l}
            }))
        }
        const n=log.length,g=run.route[Math.min(n,8)]
        return {pilots,log,n,g,progress:Math.min(1,(time-g.start)/(g.end-g.start)),done:time>=total}
    }
    // The rival commits at fixed instants. No access to future commands.
    const lock=(run,i)=>run.practice
        ?run.route[Math.min(i,8)].end-[1050,850,650][Math.min(2,Math.floor(i/3))]
        :run.route[Math.min(i,8)].end-260-((Math.imul(run.seed^(i*0x9e3779b9),0x45d9f3b)>>>9)%510)
    function rival(run,now) {
        if(!run.cpu)return
        run.decided??=0
        while(run.decided<9){
            const i=run.decided,g=run.route[i]
            // One observable decision per gate. A rival can be baited, never reads future commands.
            const salt=Math.imul(run.seed^(i*0x9e3779b9),0x45d9f3b)>>>0
            const at=lock(run,i)
            if(now<at)break
            const {pilots:[a,b]}=state(run,at)
            const bluff=(salt>>>2)%10
            const seesCrown=run.moves[0][0]?.[0]<=at&&position(run,0,at).lane===g.crown
            const behind=a.bank+a.load-b.bank-b.load
            const protect=b.load>=460 && (behind<=0||bluff<4)
            const challenge=seesCrown && (a.load>b.load+120 || (b.load===0 && bluff<5))
            let bank=protect||seesCrown&&!challenge
            if(i<3&&bluff<3)bank=true
            if(i===8){
                if(behind<0)bank=behind<=-380||seesCrown&&b.load>0
                else if(behind>0)bank=false
            }
            steer(run,at,1,bank?g.safe:g.crown)
            run.decided++
        }
    }
    globalThis.Crown={lock,create,state,steer,position,circuit,rival,ends,total}
})()

// A verified, unranked one-gate remix. No names or raw key timings leave the player.
// Each character is a choice AT settlement. Editing one steering event directly
// would also move the aircraft at later gates where it held its lane.
;(() => {
    'use strict'
    function record(run) {
        const rows=Crown.state(run,Crown.total).log
        return [0,1].map(j=>rows.map(row=>({
            CROWN:'G',CLASH:'G',BANK:'B',STORM:'X',IDLE:'-'
        })[row[j].what]).join(''))
    }

    // Translate back into the flight engine, so cargo, combos and clashes
    // are always scored under exactly the same rules as a live race.
    function score(tape,seed=9) {
        const run=Crown.create(seed,['BLU','RED'],false)
        run.route.forEach((g,i)=>{
            for(let s=0;s<2;s++){
                const lane={G:g.crown,B:g.safe,X:g.storm}[tape[s][i]]
                if(lane!==undefined)Crown.steer(run,g.end-420,s,lane)
            }
        })
        const state=Crown.state(run,Crown.total)
        const totals=state.pilots.map(p=>p.bank)
        return {rows:state.log,totals,lead:totals[0]-totals[1]}
    }
    function replace(tape,i,to){
        return [tape[0].slice(0,i)+to+tape[0].slice(i+1),tape[1]]
    }
    function build(tape,salt=0,source='EXHIBITION'){
        if(!Array.isArray(tape)||tape.length!==2||!tape.every(a=>typeof a==='string'&&a.length===9&&/^-{0,2}[GBX]+$/.test(a)))return null
        const original=score(tape,salt)
        if(!original.lead)return null
        const side=original.lead>0?1:0
        const choices=side?[tape[1],tape[0]]:tape.slice()
        const base=side?score(choices,salt):original
        const edits=[]
        for(let i=0;i<9;i++){
            const from=choices[0][i],opp=choices[1][i]
            if(from==='-'||opp==='-')continue
            for(const to of ['G','B']){
                if(from===to)continue
                const after=score(replace(choices,i,to),salt)
                const prev=i?base.rows[i-1]:[{load:0},{load:0}]
                const kind=to==='B'?'BANK':opp==='G'?'CLASH':'GOLD'
                edits.push({i,from,to,kind,opp,after,risk:prev.map(p=>p.load),
                    swing:after.lead-base.lead})
            }
        }
        const wins=edits.filter(e=>e.after.lead>0)
        const misses=edits.filter(e=>e.after.lead<=0)
        if(!wins.length||misses.length<2)return null
        let best=-Infinity,options
        for(let w of wins)for(let a of misses)for(let b of misses){
            if(a.i>=b.i||w.i===a.i||w.i===b.i)continue
            const set=[w,a,b]
            const unique=new Set(set.map(e=>e.kind)).size
            const weight=unique*180+Math.min(w.after.lead,300)*.3+
                set.filter(e=>e.swing>0).length*120+
                set.filter(e=>e.kind==='CLASH'&&e.risk[1]>0).length*100-
                set.filter(e=>e.kind==='CLASH'&&!e.risk[1]).length*80+
                Math.min(200,a.swing+b.swing)*.2
            if(weight>best){options=set;best=weight}
        }
        if(!options)return null
        options.sort((a,b)=>a.i-b.i)
        // Position rotates, so a player cannot always win by pressing the same key.
        const offset=(salt>>>0)%3
        return {source,side,seed:salt,base,choices,options:options.slice(offset).concat(options.slice(0,offset))}
    }
    const demos=[["BGBGGGGBB", "GGGGBBBBG"], ["BGBGGGGBB", "GBBBBGGGG"], ["GBBGGGGBG", "BBGBGBGGG"], ["GBGGBBBBB", "BGGGBGGGB"], ["GBBBBGBGG", "GGBBBBBBG"], ["GGBBBBGGB", "BBBBGGGGB"], ["BBBBGGBBB", "BGGGBBBBG"], ["GGBGGBGBB", "BGGBBBBGG"], ["GBGGGGBBG", "BBBBBGGGB"]]
    const demo=i=>build(demos[i%demos.length],i)
    function runway(challenge,pick) {
        const e=challenge.options[pick]
        // Preserve the actual course on a booth handoff. Only demo courses use a fixture seed.
        const route=Crown.circuit(challenge.seed)
        const gate=route[e.i]
        const lane=k=>({G:gate.crown,B:gate.safe,X:gate.storm})[k]
        return {route,rival:lane(e.opp),target:lane(e.to),moves:[[[0,lane(e.from)]],[]]}
    }
    function land(p,pick,lane){
        const e=p.options[pick],g=Crown.circuit(p.seed)[e.i]
        const to=lane===g.crown?'G':lane===g.safe?'B':'X'
        const match=to===e.to
        const after=match?e.after:score(replace(p.choices,e.i,to),p.seed)
        return {match,after,to,won:match&&after.lead>0}
    }
    globalThis.Flip={runway,land,windowMs:chain=>[3200,2400,1600][chain%3],build,score,record,replace,demo,size:demos.length}
})()
