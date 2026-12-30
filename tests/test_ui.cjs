'use strict'
// Run with node tests/test_ui.cjs. No network, browser, real timers or npm modules.
// The real engine, view (including button geometry) and app execute unmodified.
// Raster operations and sound are inert. Inputs go only through event listeners.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const read = file => fs.readFileSync(path.join(__dirname, '../game', file), 'utf8')
const source = Object.fromEntries(['engine.js', 'view.js', 'app.js'].map(f => [f, read(f)]))
const copy = v => JSON.parse(JSON.stringify(v))
const noop = () => {
}
const gradient = {addColorStop: noop}

function target(tagName) {
    const listeners = new Map()
    return {
        tagName, dataset: {}, style: {}, children: [], textContent: '',
        addEventListener(kind, f) {
            if (!listeners.has(kind)) listeners.set(kind, [])
            listeners.get(kind).push(f)
        },
        emit(kind, params = {}) {
            const event = {
                target: this, preventDefault() {
                    this.defaultPrevented = true
                }, ...params
            }
            for (const listener of listeners.get(kind) || []) listener(event)
            return event
        },
        replaceChildren(...items) {
            this.children = items
        },
        append(x) {
            this.children.push(x)
        },
        setAttribute(k, v) {
            this[k] = String(v)
        }
    }
}

function sim({storage = 'rw', booth = false, board = false} = {}) {
    const ctx = new Proxy({createLinearGradient: () => gradient, createRadialGradient: () => gradient},
        {get: (o, k) => o[k] ?? noop})
    const nodes = {
        field: Object.assign(target('CANVAS'), {width: 1600, height: 900, getContext: () => ctx}),
        controls: target('DIV'),
        ann: target('DIV')
    }
    const document = Object.assign(target('DOCUMENT'), {
        hidden: false, documentElement: target('HTML'), getElementById: k => nodes[k],
        createElement: name => target(name.toUpperCase())
    })
    let ms = 1000, ui, seed = 150, raf = null, postCount = 0, scoreWrites = 0, relay, desk
    const messages = [], sfx = [], intervals = [], store = new Map()
    const env = Object.assign(target('WINDOW'), {
        performance: {now: () => ms}, document, history: {replaceState: noop},
        crypto: {
            getRandomValues(a) {
                a[0] = ++seed;
                return a
            }
        },
        location: {
            hostname: booth ? '127.0.0.1' : 'ui.invalid',
            port: booth ? '8749' : '',
            protocol: booth ? 'http:' : 'https:',
            pathname: '/',
            search: '',
            hash: board ? '#board' : ''
        },
        Audio: class {
            constructor(file) {
                this.file = file
            }

            play() {
                sfx.push(this.file);
                return Promise.resolve()
            }

            pause() {
            }
        },
        BroadcastChannel: class {
            constructor() {
                relay = this
            }

            postMessage(v) {
                messages.push(copy(v))
            }
        },
        AbortSignal: {timeout: noop},
        fetch: async (url, options) => {
            assert(booth, 'Unexpected network call in static mode')
            if (url === '/api/run') {
                assert.equal(options.method, 'POST')
                desk = env.Flight.merge(desk, JSON.parse(options.body));
                postCount++
            } else assert.equal(url, '/api/board')
            return {ok: true, json: async () => copy(desk || env.Flight.empty())}
        },
        localStorage: {
            getItem(k) {
                if (storage === 'blocked') throw Error('denied');
                return store.get(k) ?? null
            },
            setItem(k, v) {
                if (k.endsWith('scores')) scoreWrites++;
                if (storage !== 'rw') throw Error('quota');
                store.set(k, v)
            }
        },
        requestAnimationFrame(f) {
            assert.equal(raf, null, 'multiple RAF loops');
            raf = f
        },
        setInterval(f, period) {
            intervals.push({f, period, next: ms + period})
        },
        Sky: noop, wing: noop
    })
    const realm = vm.createContext(env)
    for (const file of ['engine.js', 'view.js']) vm.runInContext(source[file], realm, {filename: file})
    const draw = env.paintView
    env.paintView = (c, v) => {
        ui = v;
        return draw(c, v)
    }
    vm.runInContext(source['app.js'], realm, {filename: 'app.js'})

    function frame(delta = 0) {
        assert(delta >= 0);
        ms += delta
        for (const q of intervals) while (ms >= q.next) {
            q.next += q.period;
            q.f()
        }
        const f = raf;
        raf = null;
        assert.equal(typeof f, 'function');
        f(ms)
    }

    function advance(delta) {
        assert(delta >= 0, 'clock cannot run backwards')
        while (delta > 240) {
            frame(240);
            delta -= 240
        }
        frame(delta)
    }

    const keys = {Enter: 'Enter', ' ': 'Space', Escape: 'Escape', Tab: 'Tab'}

    function press(key, kind = 'stroke', extras = {}) {
        const code = keys[key] || (/^Arrow/.test(key) ? key : /^\d$/.test(key) ? 'Digit' + key : 'Key' + key.toUpperCase())
        const event = {code, key, timeStamp: ms, ...extras}
        let out
        if (kind !== 'up') out = env.emit('keydown', event)
        if (kind !== 'down') env.emit('keyup', event)
        return out
    }

    function button(id) {
        const b = nodes.controls.children.find(n => n.dataset.id === id)
        assert(b, 'expected ' + id + ' on ' + ui.page)
        assert(b['aria-label']);
        assert.match(b.style.cssText, /width:/)
        return b
    }

    function tap(id, opts = {}) {
        let b = button(id)
        b.emit('pointerdown', {button: 0, timeStamp: ms, ...opts})
        b.emit('click', {detail: 1, timeStamp: ms})
    }

    frame()
    return {
        get u() {
            return ui
        }, get writes() {
            return scoreWrites
        }, get posts() {
            return postCount
        }, get ms() {
            return ms
        },
        frame, advance, press, button, tap, nodes, messages, sfx, sleep(delta) {
            ms += delta
        },
        storageMode(mode) {
            storage = mode
        },
        blur: () => env.emit('blur'), show(visible) {
            document.hidden = !visible;
            document.emit('visibilitychange')
        },
        receive: v => relay.onmessage({data: copy(v)}),
        to(t) {
            advance(t - ui.elapsed)
        },
        current() {
            return copy(ui.run)
        },
        lanes() {
            return env.Flight.course(ui.run.seed)
        },
        count() {
            return ui.table.plays
        },
        start(mode) {
            tap(mode);
            frame();
            assert.equal(ui.page, 'setup')
            tap('fly');
            frame();
            assert.equal(ui.page, 'play');
            assert.equal(ui.mode, mode)
        }
    }
}

const start = i => i * 2400 - 75 * i * (i - 1) / 2
const deadline = i => start(i) + 1900 - 75 * i
const duration = deadline(8) + 500
const arrows = ['ArrowLeft', 'ArrowDown', 'ArrowRight']

function score(s, duel = false) {
    const lanes = s.lanes()
    for (let i = 0; i < 9; i++) {
        let lane = lanes[i]
        if (duel) {
            s.to(deadline(i) - 300);
            s.press('asd'[lane])
            s.to(deadline(i) - 50);
            s.press('jkl'[lane])
        } else {
            s.to(deadline(i) - 80)
            if (i % 3 === 0) s.tap('lane' + lane)
            if (i % 3 === 1) s.press(arrows[lane])
            if (i % 3 === 2) s.tap('hit0' + lane)
        }
        assert.equal(s.u.run.players[0].taps[i]?.[0], lane, 'missing input ring ' + (i + 1))
        if (duel) assert.equal(s.u.run.players[1].taps[i]?.[0], lane)
    }
    s.to(duration);
    assert.equal(s.u.page, 'end')
}

const tests = []
const check = (name, f) => tests.push([name, f])
check('Steal three, touch + keyboard, crowd mirror and no ranking side effects',()=>{
    const s=sim({booth:true}),wall=sim({board:true})
    s.press('c');s.frame(50)
    assert.equal(s.u.page,'call')
    const board=copy(s.u.crownTable)
    for(const [n,limit] of [3200,2400,1600].entries()){
        const q=s.u.call
        assert.equal(q.limit,limit)
        assert.equal(q.chain,n)
        const choice=q.challenge.options.findIndex(e=>e.after.lead>0)
        if(n===0)s.press('s');else s.tap('pick'+choice)
        s.frame(60)
        assert.equal(q.pick,choice)
        assert.notEqual(q.jet.lane,q.flight.target)
        s.press('asd'[q.flight.target],'stroke',{repeat:true})
        s.frame(240)
        assert.notEqual(q.jet.lane,q.flight.target)
        if(n===0)s.press('a');else s.tap('aim'+q.flight.target)
        s.advance(400)
        const msg=s.messages.at(-1)
        assert(!/"(moves|names|id|timeStamp)"/.test(JSON.stringify(msg)))
        wall.receive(msg);wall.frame(200)
        assert.equal(wall.u.live.call.jet.lane,q.flight.target)
        assert.equal(q.landing,null)
        s.advance(limit-700)
        assert(q.landing.won)
        if(n===0)assert.deepEqual(copy(q.landing.after.totals),[500,400])
        s.press(' ');s.frame(60)
        assert.equal(s.u.call.pick,choice)
        s.advance(2210)
        assert.match(s.nodes.ann.textContent,/New margin/)
        wall.receive(s.messages.at(-1));wall.frame(240)
        assert.equal(wall.u.live.call.chain,n+1)
        if(n===2)assert.match(s.button('nextCase')['aria-label'],/NEW SET/i)
        s.press(' ');s.frame(80)
    }
    assert.equal(s.u.call.chain,0)
    assert.equal(s.u.call.limit,3200)
    assert.equal(s.writes+s.posts,0)
    assert.deepEqual(copy(s.u.crownTable),board)
    s.press('Escape');s.frame()
    assert.equal(s.u.page,'home')
    assert.equal(s.messages.at(-1),null)
})
check('Wrong plan, missed target, expiry, repeat and idle reset',()=>{
    const s=sim({storage:'blocked'})
    s.tap('call');s.frame(50)
    const original=s.u.call.challenge
    s.tap('pick0');s.frame(50)
    s.tap('aim'+s.u.call.flight.target)
    s.advance(5440)
    assert(s.u.call.landing.match&&!s.u.call.landing.won)
    s.tap('nextCase');s.frame(80)
    assert.equal(s.u.call.challenge,original)
    s.tap('pick1');s.frame(50)
    s.sleep(3200)
    s.press('a');s.frame(60)
    assert(!s.u.call.landing.match)
    s.advance(12600)
    assert.equal(s.u.page,'home')
    s.press('c');s.advance(30100)
    assert.equal(s.u.page,'home')
    assert.equal(s.writes,0)
})
check('Flight mistakes do not cost a puzzle hint or expose the answer',()=>{
    const s=sim({booth:true})
    s.press('c');s.frame(50)
    const original=s.u.call.challenge
    for(const [j,kind] of ['miss','miss','wrong','miss','wrong','win'].entries()){
        assert.equal(s.u.call.attempts,[1,1,1,2,2,3][j])
        assert.equal(s.u.call.challenge,original)
        const choice=kind==='win'?1:0
        s.tap('pick'+choice);s.frame(80)
        const target=s.u.call.flight.target
        s.tap('aim'+((target+(kind==='miss'?1:0))%3))
        s.advance(5600)
        const tip=s.nodes.ann.textContent
        if(kind==='miss')assert.match(tip,/Aim for/)
        if(kind==='wrong')assert.match(tip,s.u.call.attempts===1?/need more than/:/Try S at gate 7/)
        if(kind==='win')assert.match(tip,/You lost 100. Rival lost 780.*680/)
        s.tap('nextCase');s.frame(40)
        if(kind==='miss'&&s.u.call.attempts>1)assert.equal(s.u.call.attempts,2)
        if(kind==='win')assert.equal(s.u.call.attempts,1)
    }
    assert.notEqual(s.u.call.challenge,original)
    assert.equal(s.writes+s.posts,0)
})
check('Transfer a real two-pilot loss to the next visitor, leave the ranked result intact',()=>{
    const s=sim()
    s.start('raid')
    const tape=['BGBGGGGBB','GGGGBBBBG']
    for(const [i,g] of s.u.rush.route.entries()){
        s.to(g.end-480)
        for(const side of [0,1])s.press(['asd','jkl'][side][tape[side][i]==='G'?g.crown:g.safe])
    }
    s.to(21600)
    assert.equal(s.u.page,'end')
    assert.equal(s.u.offer.source,'LAST RACE')
    assert.deepEqual(copy(s.u.offer.choices),tape.slice().reverse())
    assert.deepEqual(copy(s.u.offer.base.totals),[600,1180])
    const course=copy(s.u.rush.route),scores=copy(s.u.crownTable)
    s.advance(15200)
    assert.equal(s.u.page,'home')
    s.tap('call');s.frame(60)
    const q=s.u.call
    assert.equal(q.challenge,s.u.offer)
    const win=q.challenge.options.findIndex(o=>o.after.lead>0)
    s.tap('pick'+win);s.frame(60)
    assert.deepEqual(copy(q.flight.route),course)
    s.tap('aim'+q.flight.target)
    s.advance(5600)
    assert(q.landing.won)
    assert.deepEqual(copy(s.u.crownTable),scores)
    s.tap('raceNow');s.frame()
    assert.equal(s.u.page,'setup')
    assert.equal(s.u.mode,'bot')
})

check('Practice teaches six gates, hands off three, preserves replays and never ranks or broadcasts',()=>{
    for(const touch of [true,false]){
        const s=sim()
        s.tap('bot');s.frame()
        touch?s.tap('coach'):s.press('t');s.frame()
        assert(s.u.rush.practice)
        for(let [i,g] of s.u.rush.route.entries()){
            const lock=g.end-[1050,850,650][Math.floor(i/3)]
            s.to(lock-180);s.tap('hit0'+g.crown)
            s.to(lock-1);assert.equal(s.u.rush.decided,i)
            s.to(lock+1);assert.equal(s.u.rush.decided,i+1)
            s.to(lock+450);s.tap('hit0'+g.safe)
        }
        s.to(21600)
        const orig=copy(s.u.grid)
        assert.equal(orig.pilots[0].bank,900)
        assert.equal(s.u.crownTable.scores.length,0)
        s.tap('watch');s.frame();s.to(21600)
        assert.deepEqual(copy(s.u.grid),orig)
        s.tap('retry');s.frame()
        assert(s.u.rush.practice)
        s.to(21600);assert(!s.messages.some(m=>m?.rush))
        touch?s.tap('graduate'):s.press('t');s.frame()
        assert(!s.u.rush.practice)
        s.to(1000);s.tap('hit0'+s.u.rush.route[0].safe)
        s.to(21600);assert.equal(s.u.crownTable.scores.length,1)
    }
})
for (const mode of ['bot','raid']) check('Crown '+mode+' steering, bank, pause, replay, podium, rematch and classic reset',()=>{
    const s=sim()
    s.start(mode)
    const r=s.u.rush
    s.to(150)
    s.press('p');s.frame()
    assert(s.u.paused)
    s.press('p');s.frame()
    for(const g of r.route){
        s.to(g.end-900)
        s.tap((mode==='bot'?'lane':'hit0')+g.safe)
        s.tap('hit0'+g.crown)
        s.tap('hit0'+g.safe)
        if(mode==='raid')s.tap('hit1'+g.crown)
    }
    s.to(21600)
    assert.equal(s.u.page,'end')
    assert.equal(s.u.grid.pilots[0].bank,900)
    assert.equal(s.u.crownTable.scores.length,mode==='bot'?1:2)
    const orig=copy(s.u.grid)
    s.press('r');s.frame()
    s.to(2000);s.press('d');s.to(21600)
    assert.deepEqual(copy(s.u.grid),orig)
    assert.equal(s.u.crownTable.scores.length,mode==='bot'?1:2)
    s.tap('retry');s.frame()
    assert(!s.u.rush.moves[0].length)
    s.to(21600)
    assert.equal(s.u.grid.pilots[0].bank,0)
    s.tap('menu');s.frame()
    s.start('solo');score(s)
    assert.equal(s.count(),1)
})
check('solo: actual gate targets, arrows, bottom buttons, repeat rejection and local top score', () => {
    const s = sim()
    assert.equal(s.u.page, 'home');
    assert.match(s.nodes.ann.textContent, /solo/i)
    s.press('e');
    s.frame();
    assert.equal(s.u.page, 'home')
    s.start('solo');
    score(s)
    assert.equal(s.count(), 1);
    assert.equal(s.u.table.scores[0].points, 2700)
    assert.equal(s.u.table.scores[0].perfect, 9)
    assert.match(s.nodes.ann.textContent, /2700/)
    const record = s.current(), n = s.messages.length
    s.press('r');
    s.frame();
    assert(s.u.replay)
    s.to(900);
    s.press('a');
    s.tap('hit02');
    s.to(duration)
    assert.deepEqual(s.current(), record);
    assert.equal(s.count(), 1);
    assert.equal(s.writes, 1)
    assert.equal(s.messages.length, n, 'replay must not announce a new flight')
    s.tap('watch');
    s.frame();
    s.to(duration);
    assert.equal(s.writes, 1)
    s.press('n');
    s.frame();
    assert.equal(s.u.page, 'home');
    assert.deepEqual(copy(s.u.ghost), record)
    s.press('b');
    s.frame();
    assert.equal(s.u.page, 'board');
    assert.equal(s.count(), 1)
    s.press('Escape');
    s.frame();
    assert.equal(s.u.page, 'home')
})
check('duel and handoff: winner ghost, echo replay fixed opponent, real pilot alone gets ranked', () => {
    const s = sim()
    s.press('2');
    s.frame();
    s.press('a');
    s.press('j');
    s.frame()
    assert.notEqual(...s.u.names)
    s.press(' ');
    s.frame();
    assert.equal(s.u.run.players.length, 2)
    s.to(500);
    s.press('ArrowLeft');
    assert(!s.u.run.players[0].taps[0])
    score(s, true)
    const duo = s.current(), best = duo.players[1]
    assert.deepEqual(copy(s.u.table.scores.map(p => p.points)), [2700, 1620])
    assert.equal(s.count(), 1)
    s.tap('menu');
    s.frame()
    assert.deepEqual(copy(s.u.ghost.players), [best]);
    assert.equal(s.u.ghost.seed, duo.seed)
    s.press('e');
    s.frame();
    s.press('Enter');
    s.frame()
    assert.equal(s.u.mode, 'echo');
    assert.equal(s.u.run.seed, duo.seed);
    assert.equal(s.u.run.players.length, 1)
    const rival = copy(s.u.ghost)
    score(s);
    const echo = s.current()
    assert.equal(s.count(), 2);
    assert.equal(s.u.table.scores.length, 3)
    assert.equal(s.u.table.scores.filter(p => p.id === echo.id).length, 1)
    s.press('r');
    s.frame();
    s.to(duration)
    assert.deepEqual(copy(s.u.ghost), rival);
    assert.equal(s.writes, 2)
    s.frame(15001);
    assert.equal(s.u.page, 'home');
    assert.deepEqual(copy(s.u.ghost), echo)
})
check('keyboard locks, delayed dispatch, pointer timestamps, blur, hidden pause and resume', () => {
    const s = sim()
    s.press('1', 'down');
    s.press('1', 'down', {repeat: true});
    s.frame()
    assert.equal(s.u.page, 'setup');
    s.press('1', 'up')
    s.press('Enter', 'stroke', {target: s.button('fly')});
    s.frame()
    s.to(930);
    s.press('a', 'down', {repeat: true});
    s.press('d', 'stroke', {ctrlKey: true})
    assert.equal(s.u.run.players[0].taps[0], null)
    s.press('a', 'down', {timeStamp: s.ms - 57});
    s.press('d')
    assert.deepEqual(copy(s.u.run.players[0].taps[0]), [0, 873])
    s.blur();
    s.frame();
    assert(s.u.paused);
    const held = s.u.elapsed
    s.frame(3000);
    assert.equal(s.u.elapsed, held)
    s.press(' ');
    s.frame();
    assert(!s.u.paused);
    assert.equal(s.u.elapsed, held)
    s.to(start(1) + 700);
    s.press('a');
    assert.deepEqual(copy(s.u.run.players[0].taps[1]), [0, 700])
    s.show(false);
    s.frame(4000);
    s.show(true);
    s.frame();
    assert(s.u.paused)
    s.tap('resume');
    s.frame();
    s.to(deadline(2) + 35);
    s.tap('hit02', {timeStamp: s.ms - 45})
    assert.deepEqual(copy(s.u.run.players[0].taps[2]), [2, 1900 - 150 - 10])
    s.frame(820);
    s.frame();
    assert(s.u.paused)
    s.press('p');
    s.frame();
    assert(!s.u.paused)
    s.press('Escape');
    s.frame();
    assert(s.u.paused)
    s.frame(45001);
    assert.equal(s.u.page, 'home');
    assert.equal(s.count(), 0)
})
check('hidden tab without RAF: resume key before the first visible animation frame', () => {
    const s = sim();
    s.start('solo');
    s.to(820)
    s.show(false);
    s.sleep(5000);
    s.show(true)
    assert(s.u.paused)
    // Browsers can dispatch a key event before the first RAF after the tab returns.
    s.press('p');
    assert(!s.u.paused)
    s.frame(16);
    assert(!s.u.paused, 'resume immediately paused again on first visible RAF')
    assert.equal(s.u.elapsed, 836)
    s.to(1700);
    s.press('a');
    assert.deepEqual(copy(s.u.run.players[0].taps[0]), [0, 1700])
})
check('button focus, ignored modified shortcuts, mute and accessible click', () => {
    const s = sim()
    assert(!s.press('Tab').defaultPrevented)
    s.press('1', 'stroke', {metaKey: true});
    s.press('2', 'stroke', {altKey: true});
    s.frame()
    assert.equal(s.u.page, 'home')
    s.button('sound').emit('click', {detail: 0});
    s.frame();
    assert(s.u.mute)
    s.press('Enter', 'stroke', {target: s.button('solo')});
    s.frame()
    const name = s.u.names[0]
    s.press(' ', 'stroke', {target: s.button('name0')});
    s.frame()
    assert.notEqual(s.u.names[0], name);
    assert.equal(s.u.page, 'setup')
    s.button('fly').emit('click', {detail: 0});
    s.frame();
    s.to(500)
    s.tap('hit00', {button: 2});
    assert(!s.u.run.players[0].taps[0])
    s.press('d');
    assert.deepEqual(copy(s.u.run.players[0].taps[0]), [2, 500])
    assert.equal(s.sfx.length, 0)
    s.tap('pause');
    s.frame();
    s.tap('menu');
    s.frame();
    assert.equal(s.u.page, 'home')
    s.press('m');
    s.frame();
    assert(!s.u.mute);
    assert(s.sfx.length)
})
check('simultaneous two-finger controls, tied pilots, rematch reset and empty flight', () => {
    const s = sim();
    s.start('duel')
    s.to(1800)
    const lane = s.lanes()[0]
    s.tap('hit0' + lane, {pointerId: 1});
    s.tap('hit1' + lane, {pointerId: 2, isPrimary: false})
    for (let p of s.u.run.players) assert.deepEqual(copy(p.taps[0]), [lane, 1800])
    s.to(duration)
    const first = s.current();
    s.tap('retry');
    s.frame()
    assert.notEqual(s.u.run.id, first.id);
    assert.notEqual(s.u.run.seed, first.seed)
    assert(s.u.run.players.every(p => p.taps.every(v => v === null)))
    assert.equal(s.u.elapsed, 0);
    assert(!s.u.replay)
    s.to(duration);
    assert.equal(s.count(), 2);
    assert.equal(s.u.table.scores.length, 4)
    s.tap('menu');
    s.frame();
    s.tap('solo');
    s.frame();
    s.frame(30001);
    assert.equal(s.u.page, 'home')
})
for (const storage of ['rw', 'blocked', 'readonly']) check('12 fresh rounds, best nine only, leaderboard reopen: ' + storage, () => {
    const s = sim({storage});
    s.start('solo');
    const ids = new Set()
    for (let i = 0; i < 12; i++) {
        if (i) {
            s.press('Enter');
            s.frame()
        }
        assert(!s.u.replay);
        assert(!s.u.paused)
        assert.equal(s.u.run.players.length, 1);
        assert(s.u.run.players[0].taps.every(v => !v))
        ids.add(s.u.run.id);
        s.to(duration)
        assert.equal(s.count(), i + 1, 'lost session leaderboard in ' + storage)
        assert.equal(s.u.table.scores.length, Math.min(i + 1, 9))
    }
    assert.equal(ids.size, 12);
    assert.equal(s.writes, 12)
    s.press('n');
    s.frame();
    s.tap('board');
    s.frame();
    assert.equal(s.count(), 12)
})
check('quota failure with an existing score, then writable storage again', () => {
    const s = sim();
    s.start('solo');
    score(s)
    assert.equal(s.u.table.scores[0].points, 2700)
    s.storageMode('readonly')
    s.press('Enter');
    s.frame();
    s.to(duration);
    assert.equal(s.count(), 2)
    s.press('n');
    s.frame();
    s.tap('board');
    s.frame();
    assert.equal(s.count(), 2)
    s.tap('back');
    s.frame();
    s.storageMode('rw')
    s.start('solo');
    s.to(duration);
    assert.equal(s.count(), 3)
    s.press('n');
    s.frame();
    s.tap('board');
    s.frame();
    assert.equal(s.count(), 3)
    assert.equal(s.u.table.scores[0].points, 2700)
})
check('held keys cannot trigger a second ring or carry over after leaving focus', () => {
    const s = sim();
    s.start('duel');
    s.to(1800)
    s.press('a', 'down');
    s.press('l', 'down')
    s.to(deadline(1) - 40)
    s.press('a', 'down');
    s.press('l', 'down', {repeat: true})
    assert(s.u.run.players.every(p => p.taps[1] === null))
    s.blur();
    s.frame();
    s.press('p');
    s.frame()
    s.press('a');
    s.press('l')
    assert(s.u.run.players.every(p => p.taps[1]?.[1] === 1785))
    s.press('p');
    s.frame();
    s.tap('menu');
    s.frame();
    assert.equal(s.u.page, 'home')
    assert.equal(s.messages.at(-1), null);
    assert.equal(s.writes, 0)
})
check('booth mock: POST once, watch does not post; public projector payload expires', async () => {
    const s = sim({booth: true}), screen = sim({board: true})
    s.start('duel');
    score(s, true)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(s.posts, 1);
    assert.equal(s.count(), 1);
    assert.equal(s.writes, 0)
    const last = s.messages.at(-1);
    assert(last.final);
    assert.equal(last.scores.length, 2)
    for (const person of last.scores) assert.deepEqual(Object.keys(person).sort(), ['name', 'points'])
    assert(!JSON.stringify(last).includes('taps'));
    screen.receive(last);
    screen.frame()
    assert.deepEqual(copy(screen.u.live), last)
    screen.frame(5201);
    assert(!screen.u.live)
    s.tap('watch');
    s.frame();
    s.to(duration)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(s.posts, 1);
    assert.equal(s.count(), 1)
})
;(async () => {
    let count = 0
    for (const [name, f] of tests) {
        try {
            await f();
            console.log('PASS', name);
            count++
        } catch (e) {
            console.error('FAIL', name, '\n' + e.stack);
            process.exitCode = 1
        }
    }
    console.log('UI tests:', count + '/' + tests.length, 'passed. Local VM only, no browser, no live network.')
})()
