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

    function arc(x, y, r, f, h = null, w = 3, start = 0, end = TAU) {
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

    function flyOne(q,wall){
        const {challenge:p,age,flight,jet}=q,e=Flip.nextLeg(q),i=e.i
        const pins=keys[q.pilot||0],tag=q.tag,locked=tag&&q.committed
        const command=tag?'P'+(q.pilot+1)+'    /    FLY '+(e.kind==='BANK'?'MINT':'GOLD'):null
        // The short runway is a live gate. The orange input stays locked.
        const gate=flight.route[i],end=q.limit
        const v=q.landing?1+age/1150:clamp01(age/end)
        const d=.44+.56*v*v
        const you=jet.lane,them=flight.rival
        const target=flight.target
        const cx=j=>800+(j-1)*465,kind=j=>j===gate.crown?0:j===gate.safe?1:2
        const speed=.8+v
        const label=e.kind==='BANK'?'FLY INTO MINT':e.kind==='GOLD'?'TAKE GOLD':'HIT GOLD WITH ORANGE'
        box(0,0,1600,900,grad(0,900,'#031533da','#06134344','#041634d9'))
        for(let i=0;i<70;i++){
            const z=(i*.614+v*1.7)%1
            const x=800+sin(976*i)*(200+950*z),y=230+z*z*640
            line(x,y,x+(x-800)*.08*speed,y+33*z,'#ffffff44',2*z)
        }
        for(let j=0;j<3;j++){
            const x0=cx(j),x=800+(x0-800)*d,y=225+367*d
            const col=hues[kind(j)]
            poly([800+(x0-990)*.13,216,800+(x0-610)*.13,216,x0+224,834,x0-224,834],grad(190,640,'#07172c00',col+'55'))
            arc(x,y,154*d,'#081731ac',ink,22*d)
            arc(x,y,154*d,null,col,10*d)
            if(!tag&&j===target){
                for(let h=0;h<4;h++)arc(x,y,174*d,null,white,6*d,t*3+h*PI/2,t*3+h*PI/2+1)
                bar(x,y-154*d-31,191,47,white,ink)
                title(x,y-154*d-30,'TARGET',24,ink)
            }
            alpha(1-soft((d-.7)/.26),()=>seal(kind(j),x,y,d*.98))
            const lit=j===you&&(!tag||locked)
            bar(x0,806,405,108,lit?colors[0]:ink,lit?white:colors[0])
            title(x0-131,805,pins[j],45,lit?ink:white)
            title(x0+43,805,['GOLD','MINT','STORM'][kind(j)],31,lit?ink:col)
            if(!wall&&!q.landing&&!locked)button('aim'+j,x0,806,409,109,'Steer '+pins[j]+' '+['gold','mint','storm'][kind(j)]+(j===target&&!tag?' target':''))
        }
        const xj=cx(jet.x)-74
        wing(c,cx(them)+74,578,.94,-.08,1,t,.68)
        wing(c,xj,600,1.06,jet.bank,0,t,.74)
        for(let j=0;j<2;j++){
            const x=j?cx(them)+74:xj
            bar(x,706,142,43,ink,colors[j])
            title(x,706,j?(tag?'RIVAL':'LOCKED'):tag?'P'+(q.pilot+1):'YOU',21,colors[j])
        }
        title(194,54,p.opener?((q.firstLane===undefined?'1/2':'2/2')+'    •    GATE '+pad(i+1)):'GATE   '+pad(i+1),29,pale)
        if(p.opener){
            const next=q.firstLane===undefined
            const finish=p.options[q.pick]
            const relay=next?'NEXT    /    '+(tag?'P'+(q.caller+1)+'    •    ':'')+(finish.to==='B'?'MINT':'GOLD')+'   '+pad(finish.i+1):
                q.firstOK?'FIRST GATE    HIT':'FIRST GATE    MISSED'
            title(1394,134,relay,20,!next&&!q.firstOK?rose:mint)
            title(195,124,next?'STARTING GAP':'GAP IF YOU STOP',20,pale)
            title(195,165,String(-(next?p.base.lead:q.remaining)),39,gold)
            if(!next&&age<840){
                const label=tag?'SWITCH   /   P'+(q.pilot+1):'GATE TWO'
                alpha(1-soft((age-430)/410),()=>{
                    bar(800,285,560,72,q.firstOK?mint:rose,ink)
                    title(800,285,label,35,ink,'center',900,true)
                })
            }
        }
        title(1392,55,q.landing?'LOCKED':((end-age)/1000).toFixed(1)+' s',38,gold)
        title(800,67,(locked&&p.opener&&q.firstLane===undefined)?'P'+(q.pilot+1)+'   /   LOCKED   '+pins[you]:command||label,53,gold,'center',900,true,6)
        if(tag){
            bar(800,153,880,60,'#07152aed',locked?gold:teal)
            const handoff=locked&&p.opener&&q.firstLane===undefined
            const cue=handoff?'P'+(q.caller+1)+'    /    WAIT   '+(Math.max(0,end-age)/1000).toFixed(1)+'s    •    THEN FLY':'LOCKED    /    '+pins[you]+'    •    '+['GOLD','MINT','STORM'][kind(you)]
            title(800,153,locked?cue:'ONE PRESS    /    '+pins.join('   ')+'    •    CHOOSE A LANE',29,locked?gold:white)
        }else{
        bar(800,153,796,60,'#07152aed',you===target?mint:teal)
        title(800,153,wall?'CALL THE LANE   /   A   S   D':you===target?'ON TARGET  /  HOLD YOUR LINE':'STEER WITH A  S  D  OR TAP A LANE',29,you===target?mint:white)
        }
        box(290,200,1020,12,ink,5)
        box(290,200,1020*max(.001,1-v),12,v>.75?rose:gold,5)
    }
    // The spectator has the same problem as the pilot. Only the latter can vote.
    function baton(q,left){
        const row=(side,x,action)=>{
            const h=side?'#ffbe74':teal
            bar(x,848,512,61,ink,h)
            title(x,848,'P'+(1+side)+'   /   '+action+'    '+keys[side].join('   '),28,h)
        }
        row(q.caller,415,'PICK')
        row(q.pilot,1185,'FLY')
        title(800,848,left+'s   →',29,gold)
    }
    function flipScreen(q,wall=false){
        const {challenge:p,pick,index,chain,age}=q
        const isResult=pick>=0
        const letters=keys[q.caller||0],names={GOLD:'TAKE GOLD',BANK:'BANK NOW',CLASH:'FORCE A CLASH'}
        const shade={GOLD:gold,BANK:mint,CLASH:rose}
        const markLead=x=>x>0?'+'+x:String(x)
        const lost=-p.base.lead
        box(0,0,1600,900,grad(0,900,'#021333a8','#00123069','#03102cfb'))
        if(isResult&&(!q.landing||q.age<290)){
            return flyOne(q,wall)
        }
        bar(231,55,394,54,ink,teal)
        title(231,55,p.source==='SAVED RACE'?'SAVED RACE    /    '+(p.opener?'2 GATES':'1 GATE'):p.opener?(p.source==='LAST RACE'?'LAST RACE   /   2 GATES':'2 GATES   /   PRACTICE'):p.source==='LAST RACE'?'LAST RACE   /   REMIX':index===0?'EXHIBITION   /   01':'EXHIBITION   /   #'+p.seed,23,teal)
        title(803,57,q.tag?'TAG TEAM    /    '+chain+' OF 3 WON':wall?(isResult?'CROWD CALL    /    REPLAY':'CROWD CALL    •    SHOUT YOUR PICK'):p.source==='LAST RACE'?'REPLAY THE LOSER IN BLUE':'FLASH NINE    /    UNRANKED',24,white,'center',800,true,5)
        if(wall)title(1365,55,'WATCH THE PILOT',24,gold)
        else ctl('menu',1448,53,224,'ESC   /   HOME',false,53,21)
        if(!isResult){
            title(800,149,q.tag?'P'+(q.caller+1)+'   /   CALL THE PLAY':'STEAL THE WIN',q.tag?74:83,gold,'center',900,true,11)
            bar(800,239,1035,65,'#061634ed','#538bb4')
            title(801,239,'YOU   '+p.base.totals[0]+'       /       DOWN '+lost+'       /       RIVAL   '+p.base.totals[1],36,white)
            wing(c,155,197,1,.24,0,t,.5)
            wing(c,1445,197,1,-.24,1,t,.5)
            if(p.opener){
                const o=p.opener
                title(800,322,(q.tag?'P'+(q.pilot+1):'You')+' start'+(q.tag?'s':'')+' on '+(o.to==='B'?'MINT':'GOLD')+' at gate '+pad(o.i+1)+'. '+(q.tag?'P'+(q.caller+1)+' picks and flies the finish.':'Pick your second gate now.'),33,white,'center',800,false,7)
            }else title(800,323,q.tag?'Pick a winning card. Your partner has one press to fly the next gate.':'Pick the winning move. Then fly it. Eight other gates stay fixed.',33,white,'center',800,false,7)
            p.options.forEach((e,j)=>{
                const x=300+500*j,h=q.tag&&e.kind==='CLASH'?gold:shade[e.kind],id='pick'+j
                const [you,foe]=e.after.totals.map((v,i)=>v-p.base.totals[i])
                const verb={GOLD:'Fly gold alone',CLASH:'Both loads break',BANK:'Secure your cargo'}[e.kind]
                const original={G:'Gold',B:'Bank',X:'Storm'}[e.from]
                const over=!wall&&ui.hover===id
                box(x-229,384,458,366,over?'#113764fc':'#041632f7',23,over?white:h,4)
                bar(x,396,319,55,h,ink)
                title(x,396,letters[j]+'    /    GATE '+pad(e.i+1),28,ink,'center',900,true)
                if(e.kind==='CLASH'){
                    seal(0,x-43,484,.53);seal(0,x+43,484,.53);title(x,484,'×',38,rose,'center',900)
                }else seal(e.kind==='BANK'?1:0,x,484,.69)
                title(x,559,names[e.kind],36,h,'center',900,true)
                title(x,603,q.tag?('FLY '+(e.kind==='BANK'?'MINT':'GOLD')+'    /    '+verb):original+' → '+verb,23,pale)
                line(x-198,637,x+198,637,'#2c5377',2)
                title(x-99,668,'YOU',21,colors[0]);title(x+99,668,'RIVAL',21,colors[1])
                title(x-99,710,markLead(you),37,white)
                title(x+99,710,markLead(foe),37,white)
                if(!wall)button(id,x,558,458,395,letters[j]+' gate '+(e.i+1)+', '+names[e.kind]+(p.opener?'. Both gates combined':'')+'. You '+markLead(you)+', rival '+markLead(foe))
            })
            title(800,792,p.opener?'Scores include both gates. Pick one finish. Beat the gap.':q.tag?'Compare both score changes. Beat the gap. A tie loses.':'Each card shows the change to both final scores. A tie is not enough.',25,pale)
            if(q.tag){
                const tLeft=Math.max(0,Math.ceil((30000-age)/1000))
                baton(q,tLeft)
            }else title(800,849,p.opener?'A   S   D    /    CHOOSE THE FINISH    •    THEN FLY BOTH GATES':(wall?'CALL IT   /   A   S   D':'TAP A CARD   /   A   S   D')+'     •     STEAL '+(chain+1)+' OF 3    /    '+(q.limit/1000).toFixed(1)+'s TO FLY     •     '+Math.max(0,Math.ceil((30000-age)/1000))+'s',25,gold)
            return
        }
        const e=p.options[pick],{won:win,after,match}=q.landing,rows=after.rows
        const r=clamp01((age-290)/1860),reveal=r>=1
        const h=shade[e.kind],T=win?mint:rose
        title(800,140,reveal?(!match?(p.opener&&after.lead>0?'OFF ROUTE':'MISSED TARGET'):win?(chain===3?'TRIPLE STEAL!':q.tag?'STEAL!   SWAP ROLES':'WIN STOLEN!'):after.lead===0?'DEAD HEAT':'RIVAL HOLDS'):'REWIND   /   '+(p.opener?pad(p.opener.i+1)+'   +   ':'GATE ')+pad(e.i+1),73,reveal?T:gold,'center',900,true,10)
        const detail=!match?'OFF THE CALLED LINE':e.kind==='CLASH'?'BOTH DROP CARGO     '+e.risk[0]+'  /  '+e.risk[1]:
            e.kind==='BANK'?'SECURE '+e.risk[0]+' CARGO + 100':'ADD '+rows[e.i][0].amount+' CARGO'
        if(p.opener){
            const o=p.opener
            title(800,224,'GATE '+pad(o.i+1)+'  '+(q.firstOK?'HIT':'MISSED')+'     →     GATE '+pad(e.i+1)+'  '+(q.landing.to===e.to?'HIT':'MISSED')+'     /     STARTED '+lost+' BEHIND',28,white)
        }else title(800,224,letters[pick]+'   /   GATE '+pad(e.i+1)+'   •   '+detail+'   •   STARTED '+lost+' BEHIND',27,white,'center',800,false,6)
        // Race the new bank totals through all nine snapshots; cargo is shown separately.
        box(116,274,1368,353,'#031330ed',21,'#4b7aa9',3)
        const at=i=>413+i*125
        for(let i=0;i<9;i++){
            let x=at(i)
            if(i===e.i||i===p.opener?.i){
                const col=i===e.i?h:shade[p.opener.kind]
                box(x-55,286,110,328,col+'24',12,col)
            }
            title(x,315,pad(i+1),23,i===e.i?h:i===p.opener?.i?shade[p.opener.kind]:pale)
            for(let j of [0,1]){
                let y=401+j*145,item=rows[i][j],old=p.base.rows[i][j]
                if(i>r*9){arc(x,y,6,'#477598');continue}
                if(item.what==='CLASH'||item.what==='IDLE')title(x,y,item.what==='CLASH'?'×':'–',48,rose)
                else seal(item.what==='BANK'?1:item.what==='CROWN'?0:2,x,y,.43)
                title(x,y+53,item.bank,23,item.bank!==old.bank?gold:pale)
            }
        }
        const f=Math.min(8,Math.floor(r*9))
        for(let j of [0,1]){
            let x=270,y=403+j*145,d=rows[f][j]
            title(x,y-31,j?'RIVAL':'YOU',23,colors[j])
            title(x,y+12,d.bank,43,white)
            title(x,y+53,'LOAD  '+d.load,19,gold)
            const xx=at(0)+1000*min(1,r*9/8),yy=y-18
            if(!reveal)wing(c,xx,yy,.53,1.49,j,t,.7)
        }
        const diff=after.totals.map((v,i)=>v-p.base.totals[i])
        if(p.opener&&reveal){
            const m=x=>x===0?'TIE':x>0?'+'+x:String(x)
            title(800,677,'MARGIN     '+m(p.base.lead)+'     →     '+m(q.remaining)+'     →     '+m(after.lead)+(match?'':'     /     OFF ROUTE'),31,match?T:rose)
        }else title(800,677,reveal?'YOU  '+markLead(diff[0])+'      RIVAL  '+markLead(diff[1])+'       /       NEW MARGIN  '+markLead(after.lead):p.opener?'Replaying the two calls. The other seven gates stay locked.':'Replaying the same nine gates with one decision changed',30,reveal?T:white)
        if(reveal&&!wall){
            ctl('nextCase',552,778,402,win?(chain===3?'NEW SET   /   SPACE':q.tag?'SWAP   /   SPACE':'NEXT CALL   /   SPACE'):'TRY AGAIN   /   SPACE',true,77,25)
            ctl('raceNow',1035,778,435,'3   /   FLY VS CPU',false,77,26)
        }
        if(reveal&&wall)title(800,783,win?'STEALS     '+chain+' / 3':'CAN YOU STEAL IT ON THE NEXT TRY?',36,gold,'center',800,true)
        title(800,862,reveal?Flip.coach(q):'BANKED POINTS UNDER EACH GATE     /     RANKINGS UNCHANGED',reveal?26:21,reveal?white:pale)
    }
    function clamp01(x){return Math.min(1,Math.max(0,x))}

    // Two score tapes and one seek control. The score, cargo and outcome are
    // all sampled from the original race. Card selection remains a separate play.
    function pocket(){
        const q=ui.ticket,p=q.challenge,k=q.gate,v=p.base
        const tape=v.rows,rows=tape[k],ink2='#051631f3'
        const count=p.opener?'TWO GATES':'ONE GATE'
        box(0,0,1600,900,grad(0,900,'#031332c5','#05173962','#031333d9'))
        title(95,61,'FLASH NINE     /     POCKET RACE',23,mint,'left',900,true)
        title(810,61,p.source==='PRACTICE'?'PRACTICE FLIGHT':q.standalone?'SAVED FLIGHT':'LAST FLIGHT',22,pale)
        ctl('back',1398,62,245,'ESC   /   HOME',false,54,21)
        title(800,145,'DOWN '+(-v.lead)+'.   CHANGE '+count+'.',61,white,'center',900,true,6)
        title(800,218,'Watch where cargo turns into points. Then take the blue jet.',30,pale)
        const x0=472,dx=119
        box(90,269,1420,376,ink2,24,'#43759f',3)
        const x=x0+k*dx
        box(x-54,284,108,342,'#56eadb1e',13,mint,3)
        for(let i=0;i<9;i++){
            const at=x0+i*dx,active=i===k
            title(at,314,pad(i+1),23,active?mint:pale)
            for(let s=0;s<2;s++){
                const row=tape[i][s],y=393+153*s
                alpha(active?1:i<=k?.83:.38,()=>{
                    if(row.what==='IDLE'||row.what==='CLASH')title(at,y,row.what==='CLASH'?'×':'–',53,row.what==='CLASH'?rose:pale)
                    else seal(row.what==='CROWN'?0:row.what==='BANK'?1:2,at,y,.47)
                    title(at,y+51,row.bank,24,active?white:pale)
                })
            }
        }
        line(115,470,1484,470,'#749ccd55',2)
        for(let s=0;s<2;s++){
            const y=393+s*153, row=rows[s]
            wing(c,176,y,.55,-.06+s*.13,s,t,.38)
            title(285,y-27,s?'RIVAL':'BLUE',23,colors[s],'left')
            title(285,y+13,row.bank,43,white,'left',900,true)
            title(285,y+50,'CARGO '+row.load,18,gold,'left')
        }
        const explain=r=>r.what==='CROWN'?(k===8?'FINAL BANK +'+(r.bank-r.before):'CARGO +'+r.amount):r.what==='BANK'?'BANK +'+r.amount:r.what==='IDLE'?'IDLE':r.what+' −'+Math.abs(r.amount)
        ctl('inspectPrev',176,697,133,'←',false,57,38)
        ctl('inspectPlay',369,697,215,q.playing?'PAUSE':k===8?'REPLAY':'PLAY',false,57,23)
        ctl('inspectNext',562,697,133,'→',false,57,38)
        title(726,697,'GATE '+pad(k+1),21,pale)
        title(982,697,explain(rows[0]),26,colors[0])
        title(1316,697,explain(rows[1]),26,colors[1])
        const x1=q.standalone?545:331
        ctl('call',x1,793,443,'C    /    FLY SOLO',true,74,29)
        ctl('tag',x1+509,793,443,'V    /    TWO PILOTS',false,74,29)
        if(!q.standalone)ctl('carry',1326,793,367,'S    /    SAVE GAME',false,74,26)
        const info=q.standalone?'PLAY OFFLINE    •    THIS FILE NEVER SENDS SCORES':'SAVE A PLAYABLE HTML FILE    •    NO NAMES OR RANKINGS'
        title(800,871,q.notice||info,21,q.notice?gold:pale)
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
        title(800,373,'One crown. Two pilots.',46,white,'center',900,true,7)
        title(800,434,'Take it alone or lose your cargo.',31,pale,'center',800,false,5)
        ctl('call',590,534,388,ui.offer?'C   /   FLIP LAST RACE':'C   /   STEAL THE WIN',false,77,27)
        ctl('tag',1010,534,388,'V   /   TAG TEAM',false,77,29)
        title(590,600,ui.offer?.opener?'ONE PILOT   /   TWO CHANGES':'ONE PILOT   /   ONE CHANGE',19,gold,'center',900,false,4)
        title(1010,600,ui.offer?.opener?'TWO PILOTS   /   TWO CHANGES':'TWO PLAYERS   /   ONE TEAM',19,gold,'center',900,false,4)
        ctl('bot',590,670,388,'3   /   VS CPU',true,93,36)
        ctl('raid',1010,670,388,'4   /   VS FRIEND',true,93,33)
        ctl('solo',ui.ghost?415:618,804,342,'1   /   CLASSIC SOLO',false,68,24)
        ctl('duel',ui.ghost?790:982,804,342,'2   /   CLASSIC DUEL',false,68,24)
        if(ui.ghost)ctl('echo',1170,804,345,'RACE LAST FLIGHT',false,68,22)
        ctl('double',562,871,433,'X   /   TWO-GATE RESCUE',false,45,21)
        ctl('pocket',1038,871,433,ui.offer?'P   /   TAKE LAST RACE':'P   /   POCKET RACE',false,45,21)
    }

    const mint='#54ffdc',rose='#ff6389',hues=[gold,mint,rose]
    function seal(kind,x,y,s){
        place(x,y,s,()=>{
            const h=hues[kind]
            arc(0,0,61,'#041637ef',ink,15)
            arc(0,0,62,null,h,6)
            arc(0,0,52,null,h+'70',2)
            for(let i=0;i<3;i++){
                const a=i*TAU/3+t*1.8
                arc(0,0,72,null,h,4,a,a+.85)
            }
            if(kind===0){
                poly([-42,-22,-18,-7,0,-36,18,-7,42,-22,32,18,-32,18],grad(-32,56,'#fffbb7',gold,'#ff9b16'))
                line(-29,27,29,27,white,6);mark(0,1,11,ink)
                for(let [a,b] of [[-42,-22],[0,-36],[42,-22]])arc(a,b,5,white)
            }else if(kind===1){
                poly([0,-41,38,0,0,41,-38,0],mint)
                poly([0,-21,17,0,0,21,-17,0],ink)
                mark(0,0,11,white)
            }else{
                poly([10,-42,-26,5,-4,5,-12,42,27,-8,5,-8,18,-42],rose)
                for(let i of [-1,1])line(i*30,-19,i*35,-26,white,3)
            }
        })
    }
    function crownSetup(){
        box(0,0,1600,900,'#030e2e77');header();utility()
        title(800,145,'CROWN RUN',81,gold,'center',900,true,10)
        title(800,222,'Steer until the gate closes. Chain crowns for bigger rewards. Highest bank wins.',29,white)
        for(let i=0;i<3;i++){
            const x=326+474*i
            box(x-215,274,430,302,'#041838ed',24,hues[i],3)
            seal(i,x,371,.96)
            title(x,472,['TAKE THE CROWN','BANK +100','STORM'][i],34,hues[i],'center',900,true)
            title(x,528,['Alone +200. Clash loses cargo.','Save all cargo. Safe for two.','Lose unbanked cargo.'][i],25,white)
        }
        const cpu=ui.mode==='bot'
        for(let j=0;j<2;j++){
            const x=j?1110:490
            wing(c,x-203,641,.58,0,j,t,.1)
            title(x+97,646,cpu&&j?'CPU RIVAL':keys[j].join('   '),30,colors[j])
            if(!cpu||!j)ctl('name'+j,x-65,643,142,ui.names[j]+' ›',false,59,27)
        }
        if(cpu)ctl('coach',526,758,480,'T   /   PRACTICE',false,89,32)
        ctl('fly',cpu?1074:800,758,465,'FLY   /   SPACE',true,89,35)
        ctl('back',800,852,200,'BACK',false,48,21)
    }
    // Fixed world coordinates for the nine gates. Camera travel never resets.
    function flightRoad(run,ms){
        const travel=time=>time*.00084+time*time*0.000000009
        const camera=travel(ms)
        const bend=64*sin(ms*.00085)+38*sin(ms*.00162)
        const X=(l,d)=>800+(l-1)*422*d+bend*(1-d)
        const Y=d=>194+407*d
        const depth=z=>1/(1+max(-.6,z-camera))
        const gates=run.route.map((g,i)=>{
            const z=travel(g.end),d=depth(z),passed=ms-g.end
            const strength=soft((d-.117)/.14)*(1-soft((d-1.04)/1.03))
            // Visibility before crossing depends only on physical distance, not gate index.
            return {g,i,d,passed,strength}
        })
        return {X,Y,depth,bend,camera,gates}
    }

    function runway(road,ms){
        const {X,Y,depth,camera}=road
        const tint=['#1294d5','#f45868','#824ee5']
        for(let j=0;j<3;j++){
            const weight=j===0?1-soft((ms-7600)/1550):j===1?soft((ms-7600)/1550)*(1-soft((ms-14200)/1550)):soft((ms-14200)/1550)
            alpha(weight,()=>box(0,0,1600,900,grad(0,900,tint[j]+'18',tint[j]+'55','#02112cf5')))
        }
        poly([X(-.51,.045),Y(.045),X(2.51,.045),Y(.045),X(2.51,2),Y(2),X(-.51,2),Y(2)],grad(210,590,'#09285400','#061f4a92','#081c41ed'))
        for(let l of [-.5,.5,1.5,2.5]){
            const edge=l<0||l>2
            line(X(l,.065),Y(.065),X(l,2),Y(2),edge?'#61cbffd0':'#bdefff4d',edge?6:2)
            // Fixed indices keep the runway posts on the same side across a wrap.
            for(let k=Math.floor(camera/.4)+15;k>=Math.floor(camera/.4)-1;k--){
                const z=.4*k,d=depth(z),b=depth(z+.125)
                if(d>1.97)continue
                line(X(l,d),Y(d),X(l,b),Y(b),white,max(1,8*d))
                if(edge&&k%2===0){
                    const x=X(l,d),y=Y(d),h=156*d
                    line(x,y,x,y-h,ink,22*d)
                    line(x,y,x,y-h,teal,7*d)
                    mark(x,y-h,d*21,white)
                }
            }
        }
        for(let j=0;j<43;j++){
            const r=(j*.618+camera*.62)%1,d=.18+r*r*1.3
            const x=800+(j%2?1:-1)*(615+sin(8*j)*213)*d,y=205+(161+(j*73)%498)*d
            line(x,y,x+(x-800)*r*.13,y+(y-205)*r*.13,'#edfeff55',d*2.5)
        }
        box(0,0,1600,231,grad(0,231,'#011027f7','#041739bb','#05173600'))
    }

    function portals(road,n){
        const {X,Y,gates}=road
        for(let i=gates.length-1;i>=0;i--){
            const {d,g,passed,strength}=gates[i]
            if(strength<=0)continue
            const lead=i===0?1:soft((gates[i-1].d-.695)/.275)
            const label=lead*soft((d-.166)/.1)*(1-soft((d-.655)/.22))
            const medallion=1-soft((d-.57)/.265)
            for(let j=0;j<3;j++){
                const k=j===g.crown?0:j===g.safe?1:2,h=hues[k],x=X(j,d),y=Y(d)
                alpha(strength*(.26+.74*lead),()=>{
                    // Dim the next set until the nearer set clears the sight line.
                    place(x,y,d,()=>{
                        arc(0,0,151,h+'0c','#011236b2',31)
                        arc(0,0,160,null,h,9)
                        arc(0,0,141,null,h+'b8',4)
                        for(let z=0;z<8;z++){
                            const a=z*PI/4+t*.34
                            arc(0,0,152,null,z%2?h:white,7,a,a+.22)
                        }
                        for(let sign of [-1,1]){
                            poly([sign*192,0,sign*167,-17,sign*167,17],white,ink,3)
                        }
                    })
                    // Keep the centre open as the jet passes through.
                    alpha(medallion*lead,()=>seal(k,x,y,min(.91,1.7*d+.052)))
                    alpha(label,()=>{
                        const yy=y-154*d-18,w=min(133,380*d)
                        bar(x,yy,w,34,ink,h,7)
                        title(x,yy+1,['CROWN','BANK','STORM'][k],min(21,67*d),h)
                    })
                })
                if(i===n&&ui.rush.cpu)button('lane'+j,x,y,407*d,370*d,'Steer '+(j+1))
            }
        }
    }

    function pilotsInFlight(road,spots,ms,dt,n,log,pilots,active){
        const {X}=road
        const planeX=(x,j)=>X(x,1)+(j?71:-71)
        const planes=spots.map((p,j)=>{
            const hit=n&&dt<510, last=n&&log[n-1][j],pulse=hit?sin(PI*dt/510):0
            const power=hit&&last.amount>0?pulse:0
            const shake=hit&&['CLASH','STORM'].includes(last.what)?sin(dt*.049)*16*pulse:0
            const x=planeX(p.x,j)+shake
            const y=600+(j?-12:12)+7*sin(t*4+j*3)-power*31+11*Math.abs(p.bank)
            // A contrail is the jet's path a fraction of a second earlier.
            let a=x,b=y
            for(let k=1;k<=12;k++){
                const r=k/12,old=Crown.position(ui.rush,j,ms-r*238)
                const xx=planeX(old.x,j)+(a-800)*.012,yy=y+253*r
                for(let side of [-1,1]){
                    const shift=side*32
                    line(a+shift,b,xx+shift,yy,colors[j]+'55',14*(1-r)+3)
                    line(a+shift,b,xx+shift,yy,white+'b0',4*(1-r)+.2)
                }
                a=xx;b=yy
            }
            if(hit&&last.what!=='IDLE'){
                const at=planeX(last.lane,j)
                burst(at,601,dt/1000,last.what==='CROWN'?gold:last.what==='BANK'?mint:rose)
            }
            return {x,y,power,bank:p.bank}
        })
        planes.forEach(({x,y,power,bank},j)=>wing(c,x,y,1.02+.112*power,bank,j,t,.68+.32*power))
        // After crossing, the lower rim briefly occludes the contrails.
        if(n>0){
            const {d,g,strength}=road.gates[n-1]
            alpha(strength*soft(dt/96),()=>{
                for(let lane=0;lane<3;lane++){
                    const h=hues[lane===g.crown?0:lane===g.safe?1:2]
                    arc(X(lane,d),road.Y(d),155*d,null,h,12*d,.12,PI-.12)
                }
            })
        }
        planes.forEach(({x},j)=>{
            bar(x,716,114,39,ink,colors[j],9)
            title(x,717,active(j)?pilots[j].name:j?'J K L':'A S D',23,colors[j])
        })
    }

    function chase(){
        const a=ui.grid,ms=ui.elapsed,{g,n,pilots,log}=a,q=a.progress
        const dt=n?ms-Crown.ends[n-1]:9999
        const spots=[0,1].map(j=>Crown.position(ui.rush,j,ms))
        const phase=Math.floor(Math.min(8,n)/3)
        const kind=l=>l===g.crown?0:l===g.safe?1:2
        const road=flightRoad(ui.rush,ms)
        runway(road,ms)
        portals(road,n)
        for(let j=0;j<2;j++){
            const p=pilots[j],col=colors[j],x=j?1305:295
            bar(x,79,539,130,'#031536ee',col,24)
            title(x-207,59,p.name,35,col,'left',900,true)
            title(x+197,57,p.bank+' PTS',43,white,'right',900,true)
            title(x-204,111,p.load?'AT RISK   +'+p.load:'CARGO   0',24,p.load?gold:pale,'left')
            title(x+195,111,'NEXT   +'+(200+min(p.chain,3)*60),23,gold,'right')
            if(dt<855){
                let hit=log[n-1][j],h=hit.amount<0||['STORM','CLASH'].includes(hit.what)?rose:hit.what==='BANK'?mint:gold
                bar(x,184,376,53,ink,h)
                title(x,184,hit.what+'   '+(hit.amount>0?'+':'')+hit.amount,31,h,'center',900,true)
            }
        }
        title(787,43,ui.replay?'REPLAY':ui.rush.practice?'PRACTICE':['WINDWARD','SUNSET','NIGHTFALL'][phase],24,pale)
        title(786,94,n===9?'FINISH':pad(n+1)+'   /   09',43,white,'center',900,true,4)
        ctl('pause',991,62,79,'Ⅱ',false,58,26)
        box(606,140,388,19,ink,9)
        box(610,144,380*max(.01,1-q),11,q>.76?rose:gold,5)
        const active=j=>ui.rush.moves[j][0]?.[0]<=ms
        const contested=spots.every((p,j)=>active(j)&&p.lane===g.crown)
        const label=n===9?'CARGO BANKED':contested?'CLASH!  SWITCH LANE':n===8?'FINAL • AUTO BANK':!active(0)||!ui.rush.cpu&&!active(1)?'STEER TO JOIN':(Math.max(0,g.end-ms)/1000).toFixed(1)+' s'
        title(800,196,label,26,contested?rose:white,'center',900,true,7)
        pilotsInFlight(road,spots,ms,dt,n,log,pilots,active)
        box(0,752,1600,148,'#01132bd9')
        for(let j=0;j<2;j++){
            if(j&&ui.rush.cpu&&ui.rush.practice&&n<9){
                const locked=ms>=Crown.lock(ui.rush,n),risk=spots[j].lane===g.crown
                const lane=risk?g.safe:g.crown,bank=pilots[0].load+100
                const ready=locked&&active(0)&&spots[0].lane===lane
                const hint=!locked?'SHOW GOLD • WATCH THE CPU':n>=6?'YOUR CALL':(ready?'HOLD ':'PRESS ')+keys[0][lane]+(risk?'  /  BANK '+bank:'  /  TAKE GOLD')
                title(1175,798,!locked?'CPU IS WATCHING':'LOCKED  /  '+['LEFT','CENTER','RIGHT'][spots[j].lane],30,colors[1])
                title(1175,849,hint,32,locked&&n<6?(risk?mint:gold):white)
                break
            }
            if(j&&ui.rush.cpu){title(1200,821,ms<Crown.lock(ui.rush,n)?'CPU  /  WATCHING':'LOCKED  /  '+['LEFT','CENTER','RIGHT'][spots[j].lane],34,colors[1]);break}
            for(let l=0;l<3;l++){
                const x=411+778*j+(l-1)*240,k=kind(l),lit=active(j)&&spots[j].lane===l
                bar(x,823,225,104,lit?colors[j]:ink,lit?white:colors[j])
                title(x-50,822,keys[j][l],42,lit?ink:white)
                seal(k,x+43,823,.46)
                button('hit'+j+l,x,823,226,108,'Pilot '+(j+1)+' '+keys[j][l])
            }
        }
    }
    function raceEnd(){
        const {pilots,log}=ui.grid
        const diff=pilots[0].bank-pilots[1].bank
        box(0,0,1600,900,'#041633ac')
        title(800,83,diff?pilots[diff>0?0:1].name+' WINS BY '+Math.abs(diff):'DEAD HEAT',75,gold,'center',900,true,11)
        if(ui.rush.practice)title(800,200,'CROWN RUN    /    FINAL CARGO BANKED',25,pale)
        pilots.forEach((p,j)=>{
            const x=434+732*j,h=colors[j]
            box(x-333,249,666,360,'#061834f2',24,h,4)
            wing(c,x-212,372,1,0,j,t,.18)
            title(x+78,308,p.name,36,h)
            title(x+78,389,p.bank+' PTS',68,white,'center',900,true)
            log.forEach((row,i)=>{
                const at=x+(i-4)*68,w=row[j].what
                if(w==='IDLE'||w==='CLASH')title(at,493,w==='IDLE'?'–':'×',50,w==='IDLE'?pale:rose)
                else seal(w==='CROWN'?0:w==='BANK'?1:2,at,493,.4)
            })
            title(x,566,p.crowns+' CROWNS     /     '+p.max+' IN A ROW     /     '+p.loss+' LOST',23,pale)
        })
        title(800,661,ui.rush.practice?'PRACTICE    /    UNRANKED    •    R TO REPLAY':ui.replay?'REPLAY    /    UNRANKED':'DAILY BEST   /   '+(ui.crownTable?.scores[0]?.points??0)+'     •     PRESS R TO WATCH THE ROUTES',24,white)
        ctl('retry',437,763,344,'REMATCH',true)
        if(ui.rush.practice)ctl('graduate',800,763,311,'T  /  RACE CPU',true,75,26)
        else ctl('watch',800,763,311,'REPLAY')
        if(ui.rush.practice){
            ctl('watch',1100,763,238,'REPLAY',false,75,24)
            ctl('menu',1360,763,226,'HOME',false,75,24)
        }else{
            ctl('menu',1163,763,344,'NEW PILOTS')
            if(ui.offer)ctl('pocket',1284,176,365,'P   /   TAKE THIS RACE',false,59,23)
            ctl('call',ui.offer?420:590,176,388,ui.offer?'C   /   FLIP THIS RACE':'C   /   STEAL THE WIN',false,59,24)
            ctl('tag',ui.offer?850:1010,176,388,'V   /   TAG TEAM',false,59,24)
        }
        title(800,859,(ui.offer?.opener?'TWO GATES CAN SAVE THIS RACE    /    ':'')+'RESET IN '+Math.ceil((15000-ui.idle)/1000)+'s    /    CROWN RUN',22,pale)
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
        if(ui.live?.call){flipScreen(ui.live.call,true);return}
        if(!ui.live&&ui.crownBoard){
            box(165,38,1270,830,'#041738ee',32,teal,3)
            title(800,125,'CROWN RUN   /   TODAY',60,gold,'center',900,true)
            title(800,196,'HUMAN PILOTS     •     BEST NINE ON THIS DEVICE',24,pale)
            for(let i=0;i<9;i++){
                const p=ui.crownTable.scores[i],y=272+57*i
                bar(800,y,1040,49,i?'#143459':'#60492a',i?slate:gold)
                title(370,y,pad(i+1),24,pale)
                title(800,y,p?.name??'—',30,i?white:gold)
                title(1220,y,p?p.points+' PTS':'—',26,white,'right')
            }
            ctl('swap',800,814,313,'CLASSIC BOARD',false,51,21)
            ctl('back',1328,814,132,'HOME',false,49,20)
            return
        }
        if(ui.live?.rush){
            const m=ui.live
            box(130,60,1340,780,'#041738e8',30,teal)
            title(800,147,'CROWN RUN     /     '+(m.final?'FINISH':m.paused?'PAUSED':'GATE '+m.ring+' / 9'),52,gold,'center',900,true)
            m.scores.forEach((p,j)=>{
                const x=464+j*672
                wing(c,x-180,336,1.15,0,j,t,.25)
                title(x+77,260,p.name,44,colors[j])
                title(x+77,351,p.points,91,white)
                title(x+77,440,p.load+' AT RISK',29,gold)
            })
            if(m.final)title(800,540,m.offer?'FLIP THIS RACE   /   PRESS C ON THE PILOT SCREEN':'STEAL THE WIN   /   PRESS C FOR AN EXHIBITION',28,gold)
            else title(800,540,'CROWN RUN    /    DAILY PODIUM',28,teal)
            ;(m.table?.scores||[]).slice(0,3).forEach((p,i)=>title(800,607+i*71,pad(i+1)+'      '+p.name+'      '+p.points+' PTS',38,i?white:gold))
            return
        }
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
        if(!air)ctl('swap',800,824,316,'CROWN BOARD',false,49,20)
        else if (!lead) title(800, 824, 'FIRST FLIGHT SETS THE PACE', 21, white)
        else if (air) {
            const gap = lead.points - max(...air.scores.map(p => p.points))
            const msg = air.final ? 'TARGET   /   ' + lead.points + ' PTS' : gap > 0 ? gap + ' TO MATCH THE LEADER' : gap < 0 ? 'A NEW HIGH IN SIGHT' : 'LEVEL WITH THE LEADER'
            title(800, 824, msg, 20, gold)
        }
    }

    // Capture a single outgoing frame when a mode changes. The underlying
    // simulation stays live, including the shortest 1.6-second remix.
    const cuts=new WeakMap()
    function enterPage(ctx,state){
        if(!ctx.canvas||typeof OffscreenCanvas!=='function')return
        const call=state.page==='board'?state.live?.call:state.page==='call'?state.call:null
        const scene=call?(call.pick<0?'pick':call.landing?'land':'runway'):state.page
        const prior=cuts.get(ctx)
        if(!prior){cuts.set(ctx,{scene});return}
        if(scene!==prior.scene){
            prior.scene=scene
            prior.since=state.clock
            prior.duration=scene==='runway'?.14:scene==='play'?.19:.295
            prior.image=new OffscreenCanvas(ctx.canvas.width,ctx.canvas.height)
            prior.image.getContext('2d').drawImage(ctx.canvas,0,0)
        }
        return prior
    }

    function paintView(ctx, frame) {
        const transition=enterPage(ctx,frame)
        c = ctx;
        ui = frame;
        t = ui.clock;
        buttons = []
        c.save();
        c.lineJoin = 'round';
        c.lineCap = 'round'
        Sky(c, t, ui.page === 'play' ? .84 : .24, 59,ui.page==='play'&&ui.rush?ui.elapsed/1000:0)
        switch (ui.page) {
            case 'pocket': pocket(); break
            case 'home':
                menu();
                break
            case 'setup':
                if(['bot','raid'].includes(ui.mode)) crownSetup();else setup();
                break
            case 'play':
                if(ui.rush)chase();else flight()
                if (ui.replay&&!ui.rush) {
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
                if(ui.rush)raceEnd();else finish();
                break
            case 'call':
                flipScreen(ui.call)
                break
            case 'board':
                board();
                break
        }
        if(transition?.image){
            const p=soft((t-transition.since)/transition.duration)
            if(p>=1||ui.paused)transition.image=null
            else alpha(1-p,()=>c.drawImage(transition.image,-24*p,-14*p,1600+48*p,900+28*p))
        }
        c.restore()
        return buttons
    }

    globalThis.flightRoad = flightRoad
    globalThis.paintView = paintView
})()
