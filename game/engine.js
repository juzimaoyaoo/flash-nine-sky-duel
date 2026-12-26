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
