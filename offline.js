let current={turn:'',number:0,puzzle:null,count:0,shown:false},puzzle,rows=[]
function offline(data){
 const {action,seat,mask}=data
 if(action==='open'){
   const item=Stand.challenge(data.code)
   if(!item)return {error:'Check all seven digits.'}
   puzzle=item
   const {lines,type}=Stand.decode(data.code)
   rows=[]
   const totals=Crowd.ledger(lines,1).totals
   const previous=current.shown?{number:current.number,turn:current.turn,code:current.puzzle.code,board:current.board}:null
   current={previous,turn:String(current.number+1),number:current.number+1,puzzle:{code:data.code,kind:type,blue:Crowd.encode(lines[0]),orange:Crowd.encode(lines[1]),scores:totals,side:item.r.side,limit:item.r.limit,target:item.high},count:0,shown:false}
 }
 if(action==='pick'){
   if(rows.length>=128)return {error:'This round is full. Reveal the scores.'}
   const z=puzzle.r.value(puzzle.r.orig^mask)
   rows.push({key:seat,mask,seat:rows.length+1,margin:z.lead,left:z.totals[0],right:z.totals[1]})
   current.count=rows.length
 }
 if(action==='show'){
   current.shown=true
   current.board=rows.slice().sort((a,b)=>b.margin-a.margin).map(r=>({...r,rank:1+rows.filter(a=>a.margin>r.margin).length}))
   const r=puzzle.r
   for(let m=1;m<512;m++)if(Crowd.count(m)===r.limit&&r.value(r.orig^m).lead===puzzle.high){current.best=m;break}
 }
 const mine=rows.find(r=>r.key===seat)
 return {...current,mine:mine?{mask:mine.mask,seat:mine.seat}:undefined}
}
