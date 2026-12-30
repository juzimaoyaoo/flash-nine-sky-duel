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
    // BEGIN HEATS
    // Balanced by winner action, card, lane and runner-up margin.
    const heats=[[5154,2092,820,331,2343,559,527,271,5534,3565,2740,5974,9267,8059,1862,6872,1234,17435,432,2285,556,3488,2362,1445,1095,830,19177,1399,5681,2631,1018,805,317,3027,1262,3787,1182,1816,4938,1163,1230,1161,10482,5793,761,3370,2737,9321,2789,1636,3065,11811,162,4278,1557,10828,5280,2403,3928,5243,7108,284,1610,4326,2244,3591,1066,4251,8111,9139,2033,2896,982,14161,3003,67,1739,155,1310,1956,3245,3154,1440,15894,1617,57,2064,2299,2063,7248,1819,2039,1374,1032,2547,5976,18874,2483,2060,9817,1856,4950,5163,3001,2438,7156,6328,4696,37,12701,6534,3532,3796,1753,4373,2867,98,2562,3275,354,914,5233,9572,6553,59,5843,3168,12326,2000,4012,1773,2250,889,3221,128,12042,8365,6136,577,12060,4050,3312,4857,1195,487,5736,701,3661,2546,6573,3029,13163,5852,3287,571,2068,3200,14685,8719,5054,4245,461,2739,7803,4840,1070,13296,2501,3150,1153,771,3033,3721,2628,5008,11402,10187,2550,2519,14103,2400,9704,394,1090,46,8627,390,4580,6070,825,1614,493,410,3606,119,12804,3646,323,1124,10710,2369,1110,4212,7694,16180,41,252,2353,4261,4949,1073,412,1609,816,7448,4099,947,1398,1650,1715,4960,3076,3311,2634,1909,1627,1710,1433,2770,1974,2120,5446,6182,2010,3660,1781,6735,1948,4693,943,2479,7197,14340],[922,2826,1820,2594,3429,1133,776,1482,898,224,3285,1060,686,5043,3371,5642,477,933,15134,2215,122,5176,2008,4243,1790,2582,2050,3008,5977,198,4754,5448,326,3332,2503,1735,2071,604,149,3498,5443,815,2487,347,603,543,2041,7327,137,10945,1174,1390,4455,1473,4758,1418,405,5303,6775,15012,7117,2147,145,1592,2461,1981,536,1581,1803,655,1723,2027,1531,512,2926,1363,70,2922,469,5621,708,4979,6778,6539,414,2893,1638,7081,4871,9483,3000,2087,2901,3264,7072,5911,656,377,242,3105,5725,2331,9778,4834,884,2985,1854,2771,5973,4942,1293,1446,3868,8027,2767,1822,607,3186,4951,3183,626,6993,4639,6035,5014,3360,1671,4168,5592,7625,3220,1706,2388,3774,2716,3194,5705,3837,1986,3917,1630,1642,4717,3318,3438,14132,984,674,3280,5068,4759,6021,1099,2229,2101,3157,1320,15722,3144,7251,827,4482,5776,2745,548,4579,13860,5291,4201,4491,1121,6718,1500,3788,156,5106,1752,124,733,3365,613,5268,2684,5374,3444,3137,912,1778,864,2115,7242,7206,1474,13641,1228,3032,812,15605,2471,407,371,8046,4069,7672,6672,21,2251,1048,7330,4447,10499,1209,20,703,6901,3984,2047,143,3364,579,3016,14351,5196,2061,1869,3372,5491,2667,2586,1107,4195,96,1425,9514,5493,1969,2152,7057,6955,2564,1943,2693,1072],[439,621,3139,5401,1767,258,777,375,358,1817,3495,1722,1559,386,426,1172,2608,1292,1014,2015,4032,1940,2949,2176,876,3018,2711,1576,4196,4682,77,744,1879,1963,523,2197,4772,5794,1535,3349,472,689,1028,4401,277,833,460,813,3313,3218,6008,773,998,1494,1449,2040,900,834,1299,1666,1007,5888,118,2448,2878,1235,1774,206,50,1701,1038,1366,1699,1932,3875,1370,3246,3511,1365,2617,2600,746,1867,3072,2316,2399,879,2823,4131,2733,180,1925,85,1704,2191,2007,1865,951,345,1728,2538,2056,1808,1604,3141,1988,109,2678,1030,3208,695,3291,2980,2232,1508,1897,566,3215,2187,2049,3195,1905,112,764,130,1928,1889,2463,2492,348,2437,4747,2577,40,3100,2717,4461,2373,3078,58,5595,1968,3127,2815,1719,479,1868,1351,203,5320,775,4805,931,3089,1613,1542,3463,2772,2352,3683,965,5384,3420,4309,413,5980,1019,5088,150,2944,365,393,332,1146,27,5830,2077,690,980,2706,1812,2005,265,4556,2228,3277,1619,342,908,2121,3120,3547,3192,1941,2481,2581,569,2573,2801,270,2466,3949,1257,624,1411,4410,2670,1503,213,1222,4975,2453,1667,3850,1936,4479,2356,1529,2704,2965,2105,719,3847,364,2849,804,197,19,2,1911,1295,865,4972,1847,4943,4583,1586,1389,322,172,547,2607,753]]
    function draw(n,start=0){
        if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(start)||start<0)throw new RangeError('Invalid heat')
        if(n===0)return demo(0)
        const index=n%3, row=heats[index]
        const seed=row[(Math.floor((n-1)/3)+start%row.length)%row.length]
        let s=seed
        function lane(){
            s=(Math.imul(1664525,s)+1013904223)>>>0
            return 'GGGGBBBBX'[Math.floor(s/4294967296*9)]
        }
        const run=()=>Array.from({length:9},lane).join('')
        return build([run(),run()],seed)
    }
    // END HEATS
    // If a one-gate comeback does not exist, look for a two-gate route.
    // Gate one is common to all cards. Gate two is the caller's decision.
    // Every option is replayed with the real circuit, cargo and clash rules.
    function rescue(tape,seed,source='LAST RACE'){
        if(!Array.isArray(tape)||tape.length!==2||!tape.every(a=>typeof a==='string'&&a.length===9&&/^-{0,2}[GBX]+$/.test(a)))return null
        const original=score(tape,seed)
        if(!original.lead)return null
        const side=original.lead>0?1:0,choices=side?[tape[1],tape[0]]:tape.slice()
        const base=side?score(choices,seed):original, legal=[]
        for(let i=0;i<9;i++){
            const from=choices[0][i],opp=choices[1][i]
            if(from==='-'||opp==='-')continue
            for(const to of ['G','B']){
                if(from===to)continue
                const after=score(replace(choices,i,to),seed)
                if(after.lead>0)return null
                legal.push({i,from,opp,to,kind:to==='B'?'BANK':opp==='G'?'CLASH':'GOLD',after})
            }
        }
        let best=null,rank=-Infinity
        for(const opener of legal){
            const mid=replace(choices,opener.i,opener.to)
            const finish=[]
            for(const next of legal){
                if(next.i<=opener.i)continue
                const after=score(replace(mid,next.i,next.to),seed)
                const risk=after.rows[next.i-1].map(x=>x.load)
                finish.push({...next,risk,after,swing:after.lead-base.lead})
            }
            const misses=finish.filter(x=>x.after.lead<=0)
            for(const a of finish){
                if(a.after.lead<=0)continue
                for(const b of misses)for(const c of misses){
                    if(b.i>=c.i||a.i===b.i||a.i===c.i)continue
                    const row=[a,b,c]
                    // Prefer three distinct, plausible options which illustrate different tactics.
                    const merit=new Set(row.map(e=>e.kind)).size*1200+
                        new Set(row.map(e=>e.swing)).size*500+
                        row.filter(e=>e.swing>0).length*240+
                        (opener.after.lead>base.lead?300:0)+
                        (opener.kind!==a.kind?120:0)+Math.min(300,a.after.lead)+
                        Math.min(0,Math.max(b.after.lead,c.after.lead))*.25
                    if(merit<=rank)continue
                    const offset=(seed>>>0)%3
                    row.sort((a,b)=>a.i-b.i)
                    best={source,side,seed,base,choices,opener,options:row.slice(offset).concat(row.slice(0,offset))}
                    rank=merit
                }
            }
        }
        return best
    }
    function move(p,e,lane){
        const g=Crown.circuit(p.seed)[e.i]
        return lane===g.crown?'G':lane===g.safe?'B':'X'
    }
    function nextLeg(q){
        const p=q.challenge
        return p.opener&&q.firstLane===undefined?p.opener:p.options[q.pick]
    }
    function settle(p,pick,lane,firstLane){
        if(!p.opener)return land(p,pick,lane)
        const e=p.options[pick],first=move(p,p.opener,firstLane),to=move(p,e,lane)
        const match=to===e.to&&first===p.opener.to
        const after=score(replace(replace(p.choices,p.opener.i,first),e.i,to),p.seed)
        return {match,after,to,first,won:match&&after.lead>0}
    }
    function runway(challenge,pick,opening=false) {
        const e=opening?challenge.opener:challenge.options[pick]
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
    function signal(q){
        const who=i=>'Player '+(i+1)+' ('+(i?'J K L':'A S D')+')'
        if(q.challenge.opener){
            if(q.landing)return 'New margin '+q.landing.after.lead+'. '+coach(q)
            const first=q.challenge.opener
            if(q.pick<0)return 'Two-gate rescue. Down by '+(-q.challenge.base.lead)+'. '+who(q.caller)+' picks the finish. First fly '+(first.to==='B'?'mint':'gold')+' at gate '+(first.i+1)+'. Each card shows both changes combined.'
            const flight=nextLeg(q)
            return (q.firstLane===undefined?'First leg. ':'First gate '+(q.firstOK?'hit':'missed')+'. Final leg. ')+who(q.pilot)+' flies '+(flight.to==='B'?'mint':'gold')+' at gate '+(flight.i+1)+(q.committed?'. Locked.':'.')
        }
        if(q.landing)return 'New margin '+q.landing.after.lead+'. '+coach(q)+(q.landing.won?' Switch roles.':' Retry the same puzzle.')
        if(q.pick<0)return 'Tag Team. '+who(q.caller)+' picks. Down by '+(-q.challenge.base.lead)+'. Then '+who(q.pilot)+' flies.'
        if(q.committed)return 'Lane locked.'
        return who(q.pilot)+' flies. One press to reach '+(q.challenge.options[q.pick].kind==='BANK'?'mint':'gold')+'.'
    }
    function coach(q){
        const {challenge:p,landing:v,pick,flight,attempts}=q
        const called=p.options[pick]
        if(p.opener&&!v.match){
            const second=flight.target,first=runway(p,pick,true).target
            return (q.firstOK?'Final gate missed. ':'Opening gate missed. ')+(q.tag?'P'+(2-q.caller)+' → ':'')+
                ((q.tag&&!q.caller?'JKL':'ASD')[first])+' first, then '+(q.tag?'P'+(q.caller+1)+' → ':'')+
                (q.caller?'JKL':'ASD')[second]+'. Retry both gates.'
        }
        if(!v.match){
            // The spectator receives the outcome but no input history.
            const letter=(q.pilot?'JKL':'ASD')[(flight||runway(p,pick)).target]
            return q.tag?'Pilot '+(q.pilot+1)+' needed '+letter+' for that card. Call again, then fly once.':'Aim for '+letter+' after the call. Hold that lane through the ring.'
        }
        if(!v.won){
            if(attempts>=2){
                const k=p.options.findIndex(x=>x.after.lead>0)
                return 'Try '+((q.caller?'JKL':'ASD')[k])+' at gate '+(p.options[k].i+1)+'. Its '+p.options[k].swing+' point swing beats the gap.'
            }
            return 'You need more than '+(-p.base.lead)+'. Subtract their change from yours.'
        }
        const [x,y]=v.after.totals.map((a,i)=>a-p.base.totals[i])
        const effect=(n)=>n<0?'lost '+(-n):n>0?'gained '+n:'held steady'
        return 'You '+effect(x)+'. Rival '+effect(y)+'. You swung the race by '+called.swing+'.'
    }
    globalThis.Flip={move,rescue,settle,nextLeg,signal,coach,draw,deckSize:heats.length*heats[0].length,runway,land,windowMs:chain=>[3200,2400,1600][chain%3],build,score,record,replace,demo,size:demos.length}
})()

// A keepsake carries the two settled routes. Never trust supplied outcomes,
// elapsed times, nicknames, a claimed lead, or a pre-selected winning card.
;(function () {
    'use strict'
    function load(token) {
        if (typeof token!=='string'||token.length!==27||!/^[PR][0-9a-f]{8}[-GBX]{18}$/.test(token)) return null
        const seed=parseInt(token.slice(1,9),16)
        const lines=[token.slice(9,18),token.slice(18)]
        const kind=token[0]==='P'?'PRACTICE':'SAVED RACE'
        if(kind==='PRACTICE'&&token!=='P000002f6GGBBBBBBBBGGGBGGGG')return null
        const p=Flip.build(lines,seed,kind)||Flip.rescue(lines,seed,kind)
        // Always store the trailing pilot first, independent of the original color.
        return p&&p.side===0?p:null
    }
    function pack(p) {
        if(!p||!Number.isInteger(p.seed)||p.seed<0||p.seed>4294967295||!Array.isArray(p.choices))return null
        const token=(p.source==='PRACTICE'?'P':'R')+p.seed.toString(16).padStart(8,'0')+p.choices.join('')
        return load(token)?token:null
    }
    const example=()=>load('P000002f6GGBBBBBBBBGGGBGGGG')
    globalThis.Pocket=Object.freeze({load,pack,example})
})()
