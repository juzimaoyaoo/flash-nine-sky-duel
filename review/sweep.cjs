// All possible ordered route pairs from the playable engine. Eight bytes per row.
'use strict'
const fs=require('node:fs')
require('../'+(fs.existsSync('game')?'':'FlashNine/')+'game/engine.js')
require('../src/core.js')
const chalk=Array.from({length:512},(_,i)=>Crowd.chalk(Crowd.face(i)))
const data=Buffer.alloc(512*512*8)
let pos=0
for(let a=0;a<512;a++)for(let b=0;b<512;b++){
 const reverse=chalk[b].scores[a]>0
 const mine=reverse?b:a
 const ref=chalk[reverse?a:b]
 const pair=Crowd.ledger([Crowd.face(a),Crowd.face(b)],1)
 data.writeUInt16LE(pair.totals[0],pos)
 data.writeUInt16LE(pair.totals[1],pos+2)
 data.writeUInt16LE(ref.scores[ref.plan[mine]],pos+4)
 data[pos+6]=ref.dist[mine]
 data[pos+7]=Number(reverse)
 pos+=8
}
process.stdout.write(data)
