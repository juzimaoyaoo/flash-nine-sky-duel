// Deterministic replays from the shipped game. No DOM, network or storage.
'use strict'
const F = require('../game/engine.js')
const assert = require('node:assert/strict')
let state = 0xa8c94717

function next() {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return state >>> 0
}

function id() {
    return [next(), next()].map(x => x.toString(16).padStart(8, '0')).join('')
}

const DAY = '2026-12-26'
const base = new Date(2026, 11, 26, 12, 0, 0).getTime()
const ids = new Set()
const edges = [1, 0xffffffff, 0x80000000, 0x7fffffff, 42, 0xfffffffe]
const pilot = n => F.names[n % F.names.length]
const output = {day: DAY, gates: F.gates, starts: F.starts, duration: F.duration, rows: []}
let board = {day: DAY, plays: 0, scores: []}
let lastDuel = null
const boundary = (gate, lane) => [
    null, [lane, 0], [lane, 449], [lane, 450], [lane, 451],
    [lane, gate - 381], [lane, gate - 380], [lane, gate - 379],
    [lane, gate - 161], [lane, gate - 160], [lane, gate - 159],
    [lane, gate - 1], [lane, gate], [(lane + 1) % 3, gate], [(lane + 2) % 3, 449]
]

function make(mode, group, ghost) {
    const seed = ghost ? ghost.seed : (group < edges.length ? edges[group] : next() || 1)
    const call = pilot(next())
    const other = pilot(F.names.indexOf(call) + 1)
    const run = F.create(id(), seed, mode === 'duel' ? [call, other] : [call])
    assert(!ids.has(run.id))
    ids.add(run.id)
    const lanes = F.course(seed)
    assert.equal(F.take(run, -1, 0, 0), false)
    assert.equal(F.take(run, 0, 2, 1), false)
    assert.equal(F.take(run, 450, 0, 1.5), false)
    for (let i = 0; i < 9; ++i) {
        const start = F.starts[i], gate = F.gates[i], lane = lanes[i]
        const trials = []
        for (let side = 0; side < run.players.length; ++side) {
            const p = run.players[side]
            let cmd
            if (mode === 'boundary') {
                const list = boundary(gate, lane)
                cmd = list[(group + i) % list.length]
            } else if (mode === 'echo' && group % 3 === 0) {
                // Beat-for-beat replay against the last winning pilot.
                cmd = ghost.players[0].taps[i]
            } else {
                const offset = next() % (gate + 1)
                const choice = next() % 3 ? lane : next() % 3
                cmd = next() % 9 ? [choice, offset] : null
            }
            if (cmd) trials.push({cmd, side, p, time: start + cmd[1] + (next() % 4) * .25})
        }
        // Simultaneous duelists can choose independently. A later tap is ignored.
        for (const {cmd, side, p, time} of trials.sort((a, b) => a.time - b.time)) {
            assert.equal(F.take(run, time, side, cmd[0]), true)
            assert.equal(F.take(run, time, side, (cmd[0] + 1) % 3), false)
            assert.deepEqual(p.taps[i], cmd)
            assert.equal(F.visibleTap(p, i, cmd[1] - .01), null)
            assert.deepEqual(F.visibleTap(p, i, cmd[1]), cmd)
        }
        for (let side = 0; side < run.players.length; ++side) {
            assert.equal(F.take(run, start + gate + 1, side, lane), false)
        }
    }
    assert.equal(F.take(run, F.duration, 0, 0), false)
    return run
}

function trace(run) {
    const lanes = F.course(run.seed)
    return {
        run, lanes,
        pilots: run.players.map((pilot, side) => ({
            awards: pilot.taps.map((tap, i) => F.award(i, lanes[i], tap)),
            progress: F.gates.map((gate, i) => {
                const {points, hits, perfect, mean} = F.result(run, side, F.starts[i] + gate)
                return [points, hits, perfect, mean]
            }),
            final: F.result(run, side)
        }))
    }
}

for (let group = 0; group < 320; ++group) {
    for (const mode of ['boundary', 'solo', 'duel', 'echo']) {
        let ghost = null
        if (mode === 'echo') {
            if (!lastDuel) throw Error('A rival requires an earlier duel')
            const w = F.compare(F.result(lastDuel, 0), F.result(lastDuel, 1)) <= 0 ? 0 : 1
            ghost = {...lastDuel, players: [lastDuel.players[w]]}
        }
        const run = make(mode, group, ghost)
        if (mode === 'duel') lastDuel = run
        const at = base + output.rows.length * 1000
        board = F.merge(board, run, at)
        // Only the new pilot is published. The ghost retains its old run ID
        // and is purely visual, even in the exact replay case.
        // The static fallback also stores a private deduplication index.
        // Only the public API contract should reach the second screen.
        const {day, plays, scores} = board
        output.rows.push({mode, at, board: {day, plays, scores}, live: trace(run), ghost: ghost && trace(ghost)})
    }
}
assert.equal(output.rows.length, 1280)
assert.equal(board.plays, 1280)
const evicted = output.rows[0].live.run
assert(!board.scores.some(x => x.id === evicted.id))
assert.deepEqual(F.merge(board, evicted, base + 1300000), board)
process.stdout.write(JSON.stringify(output))
