// Seven decimal digits. Store the two completed routes and a three-way mode.
// Multiples of eleven detect a single wrong digit or an unequal adjacent swap.
// An open replay can be made up by anyone. It is never a verified result.
;(()=>{
'use strict'
const C=Crowd
const kind=1<<18
const layout=(s)=>s.slice(0,3)+' '+s.slice(3)
const encode=(lines,type=0)=>{
  if(!Number.isInteger(type)||type<0||type>2||!Array.isArray(lines)||lines.length!==2||
    !lines.every(x=>typeof x==='string'&&/^[BG]{9}$/.test(x)))throw Error('A complete pair is required')
  return String((1+type*kind+512*C.encode(lines[0])+C.encode(lines[1]))*11).padStart(7,'0')
}
const sample=encode(['GGBBBBBBB','BGGGBGGGG'])
function decode(code){
  if(typeof code!=='string'||!/^\d{7}$/.test(code))return null
  const t=Number(code)/11-1
  if(!Number.isInteger(t)||t<0||t>=kind*3)return null
  return {lines:[C.face(t>>9&511),C.face(t&511)],type:t>>18}
}
function challenge(code){
  const m=decode(code)
  if(!m)return null
  const r=C.rewind(m.lines,1)
  const high=r.value(r.optimal).lead
  return {code,r,type:m.type,high,mask:0,grade:null,best:null,first:null,attempts:0}
}
function play(d,k){
 const tally=Crowd.count(d.mask)
 if(d.grade){
   if(k!=='r')return
   d.mask=0;d.grade=null;return 'retry'
 }
 if(k==='enter'){
   if(tally!==d.r.limit)return 'short'
   const result=d.r.value(d.r.orig^d.mask)
   const g={lead:result.lead,totals:result.totals,mask:d.mask}
   d.grade=g
   d.attempts++
   if(!d.first)d.first=g
   if(!d.best||d.best.lead<g.lead)d.best=g
   return 'scored'
 }
 if(k==='r'){d.mask=0;return}
 if(!/^[1-9]$/.test(k))return
 const next=d.mask^(1<<(+k-1))
 if(C.count(next)>d.r.limit)return 'full'
 d.mask=next
}
const picks=n=>Array.from({length:9},(_,j)=>n>>j&1?String(j+1):'').filter(Boolean).join(' + ')
const tag=(d,T)=>d.example?T('EXAMPLE','示例'):d.type===2?T('VS CPU','人机'):d.type===1?T('AUTO BANK USED','含自动存分'):T('TWO PILOTS','双人')
function voice(s){
 const T=(a,b)=>s.cn?b:a
 const d=s.fan
 if(!d){
  return T('In the stands. Enter the seven digits from a completed race. ','看台挑战。输入主机完赛后的七位码。')+s.ticket.split('').join(' ')+(s.warn?T('. Check the code and retry. Backspace deletes a digit.','。号码有误，退格删除一位。'):T('. Enter opens. X for example. Esc to leave.','。回车开始。按 X 试示例。Esc 返回。'))
 }
 if(s.rules)return T('Bank saves cargo plus 100. Gold adds 200, 260, 320 then 380 each. A clash clears both loads and the lower bank gets 250. Gate nine saves remaining cargo. Press I to return.', '存分入账并加100。连续冲冠携带200、260、320、此后每次380。撞车时双方丢货，已存分较低者获250。第九门后自动入账。按 I 返回。')
 const p=d.r,a=p.side?T('Orange','橙队'):T('Blue','蓝队')
 const z=tag(d,T)+' '+d.code.split('').join(' ')+'. '+a+' '+p.base.totals.join(' / ')+'. '
 if(!d.grade)return z+T('Choose '+p.limit+' flips before pressing Enter. Selected ','选定 '+p.limit+' 个门号后按回车。已选 ')+(picks(d.mask)||T('none','无'))+(s.warn?T('. Undo one or fill all slots.','。撤回一个选择或选够门号。'):'')
 return z+T('First margin ','首次分差 ')+d.first.lead+T('. Now ','。本次 ')+d.grade.lead+T('. Best possible ','。最高可达 ')+d.high+T('. R retries. T for new code.','。按 R 重试，T 换题。')
}
globalThis.Stand=Object.freeze({encode,decode,layout,challenge,play,picks,sample,tag,voice})
})()
