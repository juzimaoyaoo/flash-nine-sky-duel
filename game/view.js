// Rendering is a pure projection of clock + replay + board. All positions are
// in the same 1600 x 900 flight space, including the hitboxes returned to DOM.
;(function () {
    'use strict'
    const F = globalThis.Flight, {sin, cos, PI, max, min, round} = Math, TAU = PI * 2
    const white = '#fffdf1', gold = '#ffdc59', ink = '#041634', slate = '#114168', teal = '#7adfff', pale = '#cceffe'
    const colors = ['#64eaff', '#ff9061'], coords = [379, 800, 1221], keys = [['A', 'S', 'D'], ['J', 'K', 'L']]
    const soft = x => (x = min(1, max(0, x)), x * x * (3 - 2 * x)), pad = n => ('0' + n).slice(-2)
    let c, t, ui, buttons

    function save(fn) {
        c.save();
        fn();
        c.restore()
    }

    function alpha(a, fn) {
        if (a > 0) save(() => {
            c.globalAlpha *= min(1, a);
            fn()
        })
    }

    function place(x, y, q, fn) {
        save(() => {
            c.translate(x, y);
            c.scale(q, q);
            fn()
        })
    }

    function poly(points, f, h = null, w = 3) {
        c.beginPath();
        for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
        c.closePath();
        paint(f, h, w)
    }

    function paint(f, h, w) {
        if (f) {
            c.fillStyle = f;
            c.fill()
        }
        if (h) {
            c.strokeStyle = h;
            c.lineWidth = w;
            c.stroke()
        }
    }

    function arc(x, y, r, f, h, w = 3, start = 0, end = TAU) {
        c.beginPath();
        c.arc(x, y, r, start, end);
        paint(f, h, w)
    }

    function box(x, y, w, h, f, r = 10, b = null, l = 2) {
        c.beginPath();
        c.roundRect(x, y, w, h, r);
        paint(f, b, l)
    }

    function line(x, y, a, b, h, w) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(a, b);
        c.lineWidth = w;
        c.strokeStyle = h;
        c.stroke()
    }

    function grad(y, h, ...colors) {
        let g = c.createLinearGradient(0, y, 0, y + h);
        colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
        return g
    }

    function title(x, y, txt, n, h = white, align = 'center', w = 800, italic = false, outline = 0) {
        c.font = (italic ? 'italic ' : '') + w + ' ' + n + 'px Arial, Helvetica, sans-serif'
        c.textAlign = align;
        c.textBaseline = 'middle'
        if (outline) {
            c.strokeStyle = ink;
            c.lineWidth = outline;
            c.strokeText(String(txt), x, y)
        }
        c.fillStyle = h;
        c.fillText(String(txt), x, y)
    }

    function mark(x, y, size, color) {
        poly([x, y - size, x + size * .2, y - size * .2, x + size * .78, y, x + size * .2, y + size * .2, x, y + size, x - size * .2, y + size * .2, x - size * .78, y, x - size * .2, y - size * .2], color)
    }

    function button(key, x, y, w, h, name) {
        buttons.push({key, x: x - w / 2, y: y - h / 2, w, h, name})
    }

    function bar(x, y, w, h, face, edge, cut = 14) {
        const a = x - w * .5, b = y - h * .5
        poly([a + cut, b, a + w, b, a + w - cut, b + h, a, b + h], face, edge, 3)
    }

    function ctl(id, x, y, w, label, hot = false, height = 75, n = 30) {
        const facing = ui.hover === id,
            face = hot ? grad(y - height / 2, height, '#fff88b', gold, '#ffad2b') : facing ? '#164e85' : '#081f44f5'
        bar(x, y + 6, w, height, hot ? '#c67626' : ink, ink)
        bar(x, y, w, height, face, hot ? '#fffbad' : facing ? white : '#77c4ed')
        title(x, y + 2, label, n, hot ? ink : white, 'center', 800, true)
        button(id, x, y, w, height + 6, label)
    }

    function utility() {
        let full = ui.full ? 'EXIT FULL' : 'FULLSCREEN'
        ;[['sound', ui.mute ? 'SFX OFF' : 'SFX ON', 102], ['full', full, 164], ['board', 'LIVE BOARD', 172]].forEach(([id, txt, w], i) => {
            let x = [1171, 1317, 1499][i];
            box(x - w / 2, 24, w, 48, ui.hover === id ? slate : '#061739df', 12, '#9ee8ff88')
            title(x, 49, txt, 19, white);
            button(id, x, 48, w, 52, txt)
        })
    }

    function header() {
        bar(186, 48, 307, 49, ink, '#a3d6ff77');
        mark(68, 48, 17, gold)
        title(200, 49, 'WINDWARD   /   09', 21, pale, 'center', 800, true)
    }

    function logo(x, y, q) {
        place(x, y, q, () => {
            const path = [-504, 35, -421, -70, 504, -70, 424, 44, 250, 44, 214, 71, -504, 71]
            poly(path, '#133066', ink, 12)
            for (let k = 0; k < 3; k++) {
                let a = -548 + k * 31;
                poly([a, -44, a + 18, -44, a - 55, 36, a - 73, 36], k === 2 ? white : teal)
            }
            save(() => {
                c.transform(1, 0, -.16, 1, 0, 0)
                for (let i = 0; i < 2; i++) {
                    let word = i ? 'NINE' : 'FLASH', cx = i ? 256 : -188
                    title(cx, 17, word, 146, i ? '#af541d' : '#23769f', 'center', 900, false, 16)
                    title(cx, 4, word, 146, i ? grad(-58, 120, '#fff497', gold, '#ffac22') : grad(-70, 130, white, white, '#8cd6fc'), 'center', 900, false, 6)
                }
            })
            mark(448, -55, 41, white);
            mark(479, -86, 14, gold)
        })
    }

    function menu() {
        box(0, 546, 1600, 354, grad(546, 354, '#04163300', '#041633bb', '#031634ed'))
        header();
        utility()
        for (let j = 0; j < 8; j++) {
            let r = 235 + (t * 42 + j * 65) % 520;
            alpha(.12 * (1 - (r - 235) / 520), () => arc(800, 380, r, null, teal, 3))
        }
        title(800, 114, 'S K Y    D U E L', 27, gold, 'center', 900, false, 6)
        logo(800, 229, .93)
        wing(c, 358 + 13 * sin(t * 1.8), 455 + 13 * sin(t * 2), 1.55, .33 + .12 * sin(t), 0, t, .52)
        wing(c, 1242 + 13 * cos(t * 1.8), 455 + 13 * cos(t * 2), 1.55, -.33 + .12 * sin(t), 1, t, .52)
        title(800, 372, 'Tap the gold lane.', 47, white, 'center', 900, true, 7)
        title(800, 425, 'One shot. When the rings meet, score 300.', 28, pale, 'center', 700, false, 6)
        const p = (t / 2.35) % 1
        for (let i = 0; i < 3; i++) {
            const a = 665 + 135 * i;
            arc(a, 532, 45, '#061732ee', i === 1 ? gold : '#629ac8', 4)
            if (i === 1) {
                arc(a, 532, 46 + (1 - p) * 35, null, '#fffed8', 4);
                mark(a, 532, 22, gold)
            } else title(a, 534, String(i + 1), 27, teal)
        }
        ctl('solo', 596, 692, 372, 'SOLO    /    1P', true, 91, 34)
        ctl('duel', 1004, 692, 372, 'DUEL    /    2P', false, 91, 34)
        if (ui.ghost) ctl('echo', 800, 798, 376, 'RACE LAST FLIGHT', false, 60, 23)
        title(800, ui.ghost ? 862 : 806, '9 RINGS     /     ' + round(F.duration / 1000) + ' SECONDS     /     KEYBOARD OR TOUCH', 21, pale)
        if (!ui.ghost) title(800, 858, 'PRESS 1 FOR SOLO OR 2 FOR DUEL', 19, '#90bedf')
    }

    function chip(x, y, label, color) {
        bar(x, y, 147, 53, ink, color);
        title(x, y + 1, label, 26, color)
    }

    function setup() {
        box(0, 0, 1600, 900, '#06193555');
        header();
        utility()
        title(800, 154, 'PICK A CALLSIGN', 68, white, 'center', 900, true, 10)
        title(800, 221, 'Tap a name to change it. Wait for gold, then tap once.', 29, pale, 'center', 700, false, 6)
        let count = ui.mode === 'duel' ? 2 : 1
        for (let side = 0; side < count; side++) {
            let x = count === 1 ? 800 : (side ? 1125 : 475)
            box(x - 280, 268, 560, 355, '#051a3be9', 28, colors[side], 3)
            wing(c, x - 143, 412 + 7 * sin(t * 2), 1.07, side ? -.18 : .18, side, t, .28)
            title(x + 98, 324, 'PILOT 0' + (side + 1), 23, colors[side])
            ctl('name' + side, x + 98, 410, 243, ui.names[side] + '   ›', false, 81, 43)
            title(x + 98, 535, keys[side].join('    '), 32, white)
            title(x + 98, 578, 'OR TAP A LANE', 19, pale)
        }
        if (ui.mode === 'echo') title(800, 658, 'REPLAY RIVAL   /   ' + ui.ghost.players[0].name + '    ' + F.result(ui.ghost, 0).points + ' PTS', 22, gold)
        ctl('fly', 800, 746, 482, 'FLY     /     SPACE', true, 90, 35)
        ctl('back', 800, 852, 234, 'BACK', false, 54, 23)
    }

    function gate(x, y, j, state, target) {
        const {ms, left, open, passed, gate} = state
        const pct = min(1, max(0, (ms - 450) / (gate - 450))), sz = 116
        const alive = target && open, shade = alive ? left <= 160 ? white : gold : '#85bee9'
        const p = passed ? soft(-left / 420) : 0
        alpha(1 - p, () => place(x, y, 1 + p * .39, () => {
            arc(0, 0, sz, alive ? '#533718bb' : '#092044b8', ink, 20)
            arc(0, 0, sz, null, alive ? '#ffb81c' : '#3e6f9d', 12)
            arc(0, 0, sz - 7, null, alive ? white : shade, 3)
            for (let i = 0; i < 36; i++) {
                const z = i * TAU / 36 + (-.08 * t), len = i % 3 === 0 ? 11 : 5
                line(cos(z) * 92, sin(z) * 92, cos(z) * (92 + len), sin(z) * (92 + len), alive ? '#fff6c2' : '#92cbf999', i % 3 ? 2 : 4)
            }
            if (alive) {
                const r = sz + 90 * (1 - pct)
                arc(0, 0, r, null, '#fff5c666', 12)
                arc(0, 0, r, null, white, 3)
                arc(0, 0, sz + 2, null, white, 9, -PI / 2, TAU * pct - PI / 2)
                for (let k of [-1, 1]) {
                    let a = (r + 20 + 5 * sin(t * 15)) * k;
                    poly([a, 0, a + 24 * k, -17, a + 24 * k, 17], gold, ink, 3)
                }
                mark(0, -29, 29, shade)
                title(0, 38, left <= 160 ? '300' : left <= 380 ? '180' : '100', 48, shade, 'center', 900, true)
                if (left <= 160) mark(82, -84, 30, white)
            } else title(0, 4, j + 1, 60, '#a9d9f9', 'center', 900, true)
        }))
    }

    function meter(state) {
        let w = 678, x0 = 800 - w / 2, y = 566, {gate, ms} = state
        let pos = n => x0 + w * min(1, max(0, (n - 450) / (gate - 450)))
        box(x0 - 8, y - 7, w + 16, 32, ink, 16, '#a1cdf477')
        for (let [a, b, color] of [[450, gate - 380, '#5797bd'], [gate - 380, gate - 160, teal], [gate - 160, gate, white]]) {
            box(pos(a) + 1, y, pos(b) - pos(a) - 2, 17, color, 4)
        }
        if (state.visible && !state.passed) {
            let x = pos(ms);
            line(x, y - 10, x, y + 28, ink, 13);
            line(x, y - 10, x, y + 28, gold, 8)
        }
        title(x0, y + 50, '100', 21, pale, 'left');
        title(pos(gate - 268), y + 50, '180', 21, teal);
        title(x0 + w, y + 50, '300', 21, white, 'right')
    }

    function burst(x, y, d, color) {
        if (d < 0 || d > .53) return
        alpha(1 - d / .53, () => {
            arc(x, y, 104 + d * 206, null, color, 6)
            for (let j = 0; j < 23; j++) {
                let angle = j * 2.39, r = (240 + sin(j * 77) * 118) * d + 85
                let x1 = x + cos(angle) * r, y1 = y + sin(angle) * r
                line(x1, y1, x1 + 23 * cos(angle), y1 + 23 * sin(angle), j % 3 ? color : white, 5)
            }
        })
    }

    function pilot(p, side, state, duo, lane, ghost) {
        const {i, ms, passed} = state, tap = F.visibleTap(p, i, ms), x0 = duo ? (side ? 1010 : 590) : 800
        const h = tap ? soft((ms - tap[1]) / 202) : 0, adv = passed ? soft(-state.left / 462) : 0
        let factor = h * (1 - adv), x1 = tap ? coords[tap[0]] + (duo ? (side ? 59 : -59) : 0) : x0
        const x = x0 + (x1 - x0) * factor, y = 682 + 7 * sin(t * 3 + side * 3) - 272 * factor
        const bank = (x1 - x0) / 700 * sin(factor * PI) * (adv > 0 ? -1 : 1)
        const [value, label, lead] = F.award(i, lane, tap), col = colors[side]
        if (tap && value) burst(coords[lane], 375, (ms - tap[1]) / 1000, value === 300 ? gold : col)
        alpha(ghost ? .58 : 1, () => wing(c, x, y, (duo ? .93 : 1.06) - factor * .29, bank, side, t, tap ? .97 : .54))
        const mid = duo ? (side ? 1197 : 403) : 800
        if (tap || passed) {
            const info = label + (value ? '  +' + value + '   /   ' + lead + ' ms' : '')
            bar(mid, 720, duo ? 490 : 528, 54, ink, value ? col : '#ff916b')
            title(mid, 721, info, 24, value ? white : '#ffa991')
        }
    }

    function hull(side, x, y, who, stats) {
        let col = colors[side]
        bar(x, y, 442, 105, '#041633e8', col, 24)
        title(x - 178, y, who, 30, col, 'left', 900, true)
        title(x + 173, y, String(stats.points).padStart(4, '0'), 53, white, 'right', 900, true)
    }

    function flight() {
        const run = ui.run, time = ui.elapsed, state = F.status(time), {i, ms, open, passed, left} = state
        const duo = ui.mode !== 'solo', echo = ui.mode === 'echo', lane = F.course(run.seed)[i]
        const pilots = echo ? [run.players[0], ui.ghost.players[0]] : run.players
        box(0, 0, 1600, 177, grad(0, 177, '#051533d4', '#05153300'))
        box(0, 553, 1600, 347, grad(553, 347, '#06152b00', '#021032cb'))
        hull(0, 269, 87, pilots[0].name, F.result(run, 0, time))
        if (duo) hull(1, 1331, 87, (echo ? 'GHOST  ' : '') + pilots[1].name, echo ? F.result(ui.ghost, 0, time) : F.result(run, 1, time))
        else {
            let score = F.result(run, 0, time);
            chip(1340, 90, score.hits + ' / 9', teal);
            title(1340, 40, 'HITS', 20, white)
        }
        title(800, 58, 'RING   ' + pad(i + 1) + '  /  09', 37, white, 'center', 800, true, 6)
        for (let n = 0; n < 9; n++) bar(596 + n * 51, 114, 41, 13, n < i ? teal : n === i ? gold : '#44668c', ink, 5)
        const hint = passed ? 'NEXT' : !open ? 'WAIT' : left <= 160 ? 'PERFECT' : left <= 380 ? 'GREAT' : 'TAP GOLD'
        title(800, 182, i === 8 && passed ? 'FINISH' : hint, 34, open ? gold : white, 'center', 900, true, 7)
        for (let j = 0; j < 3; j++) gate(coords[j], 373, j, state, lane === j)
        if (!ui.paused && !ui.replay && open && !duo && ui.hover === 'lane' + lane) arc(coords[lane], 373, 129, null, '#ffffffbb', 4)
        meter(state)
        pilots.forEach((p, n) => pilot(p, n, state, duo, lane, echo && n))
        const active = run.players.length
        run.players.forEach((pl, n) => {
            const pick = F.visibleTap(pl, i, ms)
            for (let j = 0; j < 3; j++) {
                let w = active === 1 ? 304 : 194, x = (active === 1 ? 800 : n ? 1197 : 403) + (j - 1) * (w + 17)
                const selected = pick && pick[0] === j, chosen = open && j === lane
                const color = colors[n]
                bar(x, 824, w, 96, chosen ? grad(776, 96, '#fff781', '#ffb52b') : selected ? color : '#082248f6', chosen ? white : color)
                const hue = chosen || selected ? ink : white
                title(x - 25, 827, keys[n][j], 43, hue)
                title(x + 42, 827, ['‹', '•', '›'][j], 44, chosen || selected ? ink : color)
                button('hit' + n + j, x, 824, w, 101, 'Pilot ' + (n + 1) + ' lane ' + (j + 1) + ' / ' + keys[n][j])
            }
        })
        if (active === 2) mark(800, 824, 16, white)
        else if (!ui.replay) {
            for (let j = 0; j < 3; j++) button('lane' + j, coords[j], 374, 376, 334, 'Tap ring ' + (j + 1))
        }
        bar(1001, 57, 109, 50, ui.hover === 'pause' ? slate : ink, '#92b6cd')
        title(1001, 58, 'Ⅱ  P', 23, pale)
        button('pause', 1001, 62, 130, 86, 'Pause race / P')
    }

    function finish() {
        const run = ui.run, show = ui.mode === 'echo', duo = ui.mode !== 'solo'
        const parts = show ? [F.result(run, 0), F.result(ui.ghost, 0)] : run.players.map((_, i) => F.result(run, i))
        const win = duo ? F.compare(...parts) : 0
        box(0, 0, 1600, 900, '#03133384')
        const headline = ui.replay ? 'FLIGHT REPLAY' : !duo ? 'FLIGHT COMPLETE' : win === 0 ? 'DEAD HEAT' : ((show && win > 0 ? 'GHOST' : parts[win > 0 ? 1 : 0].name) + ' WINS')
        title(800, 116, headline, 82, gold, 'center', 900, true, 12)
        title(800, 204, 'GATE TIMING     /     MILLISECONDS EARLY', 23, pale)
        parts.forEach((p, n) => {
            const x = duo ? (n ? 1165 : 435) : 800, color = colors[n]
            box(x - 333, 252, 666, 355, '#071937ee', 25, color, 3)
            title(x - 275, 310, show && n ? 'GHOST   ' + p.name : p.name, 32, color, 'left')
            title(x + 273, 313, p.points + ' PTS', 56, white, 'right', 900, true)
            const pilot = (show && n ? ui.ghost.players[0] : run.players[n])
            F.course(run.seed).forEach((target, i) => {
                const left = x - 254 + i * 63.5, [amt, , ms] = F.award(i, target, pilot.taps[i]), h = amt / 3.6
                box(left - 25, 379, 50, 86, '#173656', 8)
                box(left - 25, 465 - max(h, 8), 50, max(h, 8), amt === 300 ? gold : amt ? color : '#fa7348', 6)
                title(left, 491, amt ? ms : '×', 19, amt ? pale : '#ff9873')
            })
            title(x, 562, p.hits + ' HITS     /     ' + p.perfect + ' PERFECT     /     ' + (p.hits ? round(p.mean) + ' ms' : '—') + ' AVG', 23, white)
        })
        let rank = ui.table.scores.findIndex(p => p.id === run.id)
        title(800, 662, ui.replay ? 'WATCH ONLY     /     NO NEW SCORE' : rank >= 0 ? 'DAILY RANK   #' + (rank + 1) + '      /      ' + ui.table.scores[rank].name : 'NEXT FLIGHT READY', 26, white, 'center', 800, true, 4)
        ctl('retry', 437, 763, 344, 'REMATCH', true)
        ctl('watch', 800, 763, 311, 'REPLAY')
        ctl('menu', 1163, 763, 344, 'NEW PILOTS')
        title(800, 858, 'RESET IN ' + max(0, Math.ceil((15000 - ui.idle) / 1000)) + 's     /     ' + ui.note, 21, pale)
    }

    function board() {
        box(0, 0, 1600, 900, '#04153166')
        box(165, 38, 1270, 830, '#051737ec', 32, '#72d6f366')
        logo(800, 122, .54)
        const air = ui.live
        if (air) {
            const stat = air.scores.map(p => p.name + '   ' + p.points).join('      vs      ')
            title(800, 208, (air.final ? 'FINISH' : air.paused ? 'HOLD' : 'RING ' + pad(air.ring) + ' / 09') + '       ' + stat, 29, gold)
            for (let i = 0; i < 9; i++) bar(1101 + i * 28, 207, 24, 13, i < air.ring ? gold : slate, ink, 4)
        } else title(800, 208, 'LIVE     /     TODAY’S TOP PILOTS', 26, gold)
        const xs = [278, 452, 715, 925, 1123, 1309]
        ;['#', 'CALLSIGN', 'HITS', 'PERFECT', 'AVG LEAD', 'POINTS'].forEach((s, i) => title(xs[i], 264, s, 19, teal))
        for (let i = 0; i < 9; i++) {
            const y = 313 + i * 56, p = ui.table.scores[i]
            bar(800, y, 1146, 47, i === 0 ? '#60492a' : i % 2 ? '#133256' : '#0a254b', i === 0 ? '#d9a943' : '#163860', 13)
            let arr = p ? [pad(i + 1), p.name, p.hits, p.perfect, p.hits ? round(p.mean) + ' ms' : '—', p.points] : [pad(i + 1), '—', '·', '·', '·', '·']
            arr.forEach((a, j) => title(xs[j], y + 2, a, j === 5 ? 31 : 26, i === 0 ? gold : j === 1 && p ? colors[p.side] : white, 'center', 800, j < 2 || j === 5))
        }
        title(235, 825, ui.table.plays + (ui.table.plays === 1 ? ' FLIGHT' : ' FLIGHTS') + '     /     ' + ui.table.day, 20, pale, 'left')
        title(1211, 825, ui.note, 19, teal, 'right')
        ctl('back', 1328, 824, 132, 'HOME', false, 49, 20)
        const lead = ui.table.scores[0]
        if (!lead) title(800, 824, 'FIRST FLIGHT SETS THE PACE', 21, white)
        else if (air) {
            const gap = lead.points - max(...air.scores.map(p => p.points))
            const msg = air.final ? 'TARGET   /   ' + lead.points + ' PTS' : gap > 0 ? gap + ' TO MATCH THE LEADER' : gap < 0 ? 'A NEW HIGH IN SIGHT' : 'LEVEL WITH THE LEADER'
            title(800, 824, msg, 20, gold)
        }
    }

    function paintView(ctx, frame) {
        c = ctx;
        ui = frame;
        t = ui.clock;
        buttons = []
        c.save();
        c.lineJoin = 'round';
        c.lineCap = 'round'
        Sky(c, t, ui.page === 'play' ? .84 : .24, 59)
        switch (ui.page) {
            case 'home':
                menu();
                break
            case 'setup':
                setup();
                break
            case 'play':
                flight()
                if (ui.replay) {
                    bar(609, 57, 128, 47, ink, gold);
                    title(609, 58, 'REPLAY', 21, gold)
                }
                if (ui.paused) {
                    buttons = [];
                    box(0, 0, 1600, 900, '#041533d8')
                    title(800, 290, 'HOLDING PATTERN', 74, white, 'center', 900, true)
                    ctl('resume', 800, 462, 367, 'RESUME', true);
                    ctl('menu', 800, 597, 367, 'NEW PILOTS')
                }
                break
            case 'end':
                finish();
                break
            case 'board':
                board();
                break
        }
        c.restore()
        return buttons
    }

    globalThis.paintView = paintView
})()
