/* Flash Nine | Crowd Run. The entire match stays in this browser's memory. */
;(function(){
'use strict'
const total=9
const plus=(state,move,other)=>{
    if(move==='B')return {bank:state.bank+state.load+100,load:0,streak:0}
    if(other==='G')return {bank:state.bank,load:0,streak:0}
    return {bank:state.bank,load:state.load+200+60*Math.min(3,state.streak),streak:state.streak+1}
}
const sum=s=>s.bank+s.load
const flip=(s,i)=>s.slice(0,i)+(s[i]==='G'?'B':'G')+s.slice(i+1)
const count=n=>{let j=0;while(n){n&=n-1;j++}return j}
const face=mask=>Array.from({length:9},(_,i)=>mask>>i&1?'G':'B').join('')
const encode=s=>[...s].reduce((v,c,i)=>v+(c==='G'?1<<i:0),0)
const table=Array.from({length:512},(_,i)=>face(i))
const init=()=>({bank:0,load:0,streak:0})
// Compute all attainable wins against the same rival by visiting each prefix once.
function award(bank,x,y){
    return x!=='G'||y!=='G'||bank[0].bank===bank[1].bank?-1:(bank[0].bank<bank[1].bank?0:1)
}
function step(states,x,y,last=false){
    const bonus=award(states,x,y)
    const after=[plus(states[0],x,y),plus(states[1],y,x)]
    if(bonus>=0)after[bonus].bank+=250
    if(last)for(const p of after){p.bank+=p.load;p.load=0}
    return {after,bonus}
}
// Keep the original combination, losses and last deposit. Apply the new rule
// to the live bank at every collision, before comparing the next bank totals.
function ledger(routes,seed=1){
    const base=Flip.score(routes,seed)
    const offsets=[0,0],rows=[]
    for(const line of base.rows){
        const prev=line.map((p,i)=>p.before+offsets[i])
        let bonus=-1
        if(line[0].what==='CLASH'&&prev[0]!==prev[1]){
            bonus=prev[0]<prev[1]?0:1
            offsets[bonus]+=250
        }
        rows.push(line.map((p,j)=>({...p,before:prev[j],bank:p.bank+offsets[j],bonus:bonus===j?250:0})))
    }
    const totals=rows[8].map(v=>v.bank)
    return {rows,totals,lead:totals[0]-totals[1]}
}
function margins(rival){
    const key=encode(rival),scores=new Int32Array(512)
    function walk(i,m,a,b){
        if(i===9){scores[m]=sum(a)-sum(b);return}
        const r=key>>i&1?'G':'B'
        for(const x of ['G','B']){
            const {after}=step([a,b],x,r)
            walk(i+1,m|((x==='G'?1:0)<<i),...after)
        }
    }
    walk(0,0,init(),init())
    return scores
}
function chalk(rival){
    const scores=margins(rival),dist=Uint8Array.from(scores,x=>x>0?0:10)
    const plan=Uint16Array.from(scores,(_,i)=>i)
    // Min-plus transform on the 9-cube. Prefer the largest winning margin on ties.
    for(let b=1;b<512;b*=2){
        for(let i=0;i<512;i++){
            const j=i^b
            if(dist[j]+1<dist[i]||(dist[j]+1===dist[i]&&scores[plan[j]]>scores[plan[i]])){
                dist[i]=dist[j]+1;plan[i]=plan[j]
            }
        }
    }
    return {dist,plan,scores}
}
function rewind(routes,seed){
    if(routes.length!==2||routes.some(s=>!/^[GB]{9}$/.test(s)))throw Error('Two complete flights required')
    const play=ledger(routes,seed)
    const side=play.lead>0?1:0
    const [a,b]=[routes[side],routes[1-side]]
    const orig=encode(a),book=chalk(b),limit=book.dist[orig]
    if(book.scores[orig]!==-Math.abs(play.lead))throw Error('Inconsistent race ledger')
    const value=code=>{
        const res=ledger([table[code],b],seed)
        if(res.lead!==book.scores[code])throw Error('Counterfactual score mismatch')
        return res
    }
    const viable=limit<=9
    return {side,orig,rival:b,limit,viable,value,optimal:book.plan[orig],base:value(orig),
        from:table[orig],notice:code=>{
          const amount=count(code^orig),d=book.dist[code]
          if(d===0)return 'WIN'
          if(d+amount>limit)return 'UNDO'
          return 'LIVE'
        },
        hint:code=>{
          const possible=Array.from({length:9},(_,i)=>i).filter(i=>{
              const tried=code^orig;return !(tried>>i&1)&&book.dist[code^(1<<i)]===book.dist[code]-1
          })
          if(book.dist[code]+count(code^orig)>limit)return -1
          return possible.sort((i,j)=>book.scores[code^(1<<j)]-book.scores[code^(1<<i)])[0]??-1
        }}
}
function rand(seed,n){let x=(seed+Math.imul(0x9e3779b1,11+n))>>>0;x=Math.imul(x^(x>>>16),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return ((x^(x>>>16))>>>0)/4294967296}

// Compute the row player's minimax gold probability against either response.
// Cache only numerical states reachable from the current endgame.
function mix(v00,v01,v10,v11){
    const gain=p=>Math.min(v00+p*(v10-v00),v01+p*(v11-v01))
    const cross=(v01-v00)/(v10-v00-v11+v01)
    const best=[0,1,.5,cross].filter(p=>p>=0&&p<=1)
    const value=Math.max(...best.map(gain))
    const good=best.filter(p=>gain(p)>=value-1.e-8)
    return {p:(Math.min(...good)+Math.max(...good))/2,value}
}
const memo=new Map()
function policy(bank,gates){
    const a=bank[0],b=bank[1]
    const key=[gates,a.bank-b.bank,a.streak,b.streak,a.load,b.load].join('/')
    if(!memo.has(key))memo.set(key,compute(bank,gates))
    return memo.get(key)
}
function compute(bank,gates){
    if(gates===0){
        const diff=sum(bank[1])-sum(bank[0])
        return {value:Math.sign(diff)+diff/9000,p:0}
    }
    const v=[]
    for(const y of ['B','G'])for(const x of ['B','G']){
        const {after}=step(bank,x,y)
        v.push(policy(after,gates-1).value)
    }
    return mix(...v)
}
function rival(seed,history,bank,pro=false){
    const n=history[0].length
    const p=policy(bank,9-n).p
    const w=pro?.54+.30*n/8:.08+.14*n/8
    return rand(seed,n)<p*w+.5*(1-w)?'G':'B'
}
globalThis.Crowd=Object.freeze({count,face,encode,flip,plus,init,sum,step,ledger,margins,chalk,rewind,rival,policy,mix})
})()
