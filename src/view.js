;(()=>{
'use strict'
function display(c,s,hover){
 const W='#fffbec',B='#62e4ff',R='#ff9c73',G='#ffe06a',M='#72ffd4',D='#051633',I='#0a2043f3',L='#b4d6ec',H='#ff94ac',line='#497599',colors=[B,R]
 const t=s.t/1000,buttons=[],{sin,cos,PI}=Math
 const clip=x=>Math.min(1,Math.max(0,x)),smooth=x=>clip(x)**2*(3-2*clip(x)),T=(a,b)=>s.cn?b:a
 const p2=n=>('0'+n).slice(-2),delta=n=>n>0?'+'+n:String(n)
 const box=(x,y,w,h,fill,stroke,r=14,l=3)=>{
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r)
    if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}
 }
 const arc=(x,y,r,col,l=4,a=0,b=PI*2)=>{
    c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=l;c.stroke()
 }
 const text=(x,y,str,n,col=W,width=1450,it=false)=>{
    c.font=(it?'italic ':'')+(n>=40?'900 ':'bold ')+n+'px Arial,"PingFang SC","Heiti TC",sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=col
    c.fillText(String(str),x,y,width)
 }
 const path=(a,fill,col=null,w=2)=>{
    c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
    if(fill){c.closePath();c.fillStyle=fill;c.fill()}
    if(col){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 }
 function halo(x,y,r,col){
    let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'88');g.addColorStop(1,col+'00')
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function seal(x,y,v,size){
    const a=v==='G',color=a?G:M
    c.save();c.translate(x,y);c.scale(size,size)
    halo(0,0,108,color)
    arc(0,0,59,D,18);arc(0,0,59,color,8)
    if(a){path([-42,-21,-20,-8,0,-33,20,-8,42,-21,30,18,-30,18],G,D,4);path([-29,26,29,26],null,W,5)}
    else {path([0,-40,38,0,0,40,-38,0],M,D,4);path([0,-19,17,0,0,19,-17,0],D)}
    c.restore()
 }
 function tap(k,x,y,w,h,label){buttons.push({k,x:x-w/2,y:y-h/2,w,h,label})}
 function button(k,x,y,w,h,label,color=W,hot=false,size=26){
    const on=hover===k
    box(x,y+5,w,h,D,D,12)
    box(x,y,w,h,hot?color:on?'#225886':I,on?W:color,12,on?5:2.5)
    text(x,y,label,size,hot?D:color,w-18,size>29);tap(k,x,y,w,h,label)
 }
 function headline(y,u,n,color,w=1380){
    c.save();c.transform(1,0,-.135,1,800,y)
    for(let [dy,col] of [[8,D],[3,'#164d72'],[0,color]])text(0,dy,u,n,col,w)
    c.restore()
 }
 const gold=T('GOLD','冲冠'),bank=T('BANK','存分')
 if(s.page==='stands'){
   const d=s.fan
   c.save()
   const sea=c.createLinearGradient(0,0,360,1280)
   sea.addColorStop(0,'#102757');sea.addColorStop(.64,'#081b3e');sea.addColorStop(1,'#021128')
   c.fillStyle=sea;c.fillRect(0,0,720,1280)
   for(let l=-1;l<=1;l+=2)for(let z=0;z<3;z++){
      path([360+l*(430+z*70),-10,360+l*(24+z*52),1280],null,'#1b3558',4)
   }
   text(361,59,'FLASH NINE',37,W,330,true)
   button('escape',94,60,144,74,T('EXIT','退出'),L,false,25)
   button('z',629,60,137,74,T('中文','EN'),L,false,26)
   const head=(y,str,col=W,n=46)=>text(360,y,str,n,col,655,true)
   const val=(y,str,col=L,n=26)=>text(360,y,str,n,col,653)
   if(!d){
      wing(c,105,187,.74,.25,0,t,.43)
      wing(c,615,187,.74,-.25,1,t,.43)
      text(360,168,T('IN THE STANDS','看台挑战'),46,G,396,true)
      text(360,225,T('One race. Your call.','同一场比赛，换你来赢。'),24,W,373)
      val(320,T('Type the 7 digits on the race screen','输入比赛屏幕上的 7 位看台码'),W,29)
      const digits=Stand.layout(s.ticket.padEnd(7,'_'))
      box(360,407,616,119,'#04132c',s.warn?H:B,20,3)
      text(360,409,digits.split('').join(' '),59,B,562)
      val(506,s.warn?T('Check all 7 digits. DEL erases one.','请检查全部 7 位，删除键可撤回一位。'):T('Or try a sample race below.','也可以点下方的示例试玩。'),s.warn?H:L,25)
      const pad=['1','2','3','4','5','6','7','8','9','backspace','0','enter']
      for(const [i,k]of pad.entries()){
         const x=360+(i%3-1)*213,y=604+Math.floor(i/3)*124
         button(k,x,y,194,101,i===9?T('DEL','删除'):i===11?T('PLAY','开局'):k,i===11?G:i===9?H:W,i===11,i===11||i===9?32:43)
      }
      if(s.lastRace)button('v',360,1092,622,79,T('V    /    LAST   ','V    /    上局  ')+Stand.layout(s.lastRace),G,false,30)
      else val(1090,T('No sign-in or connection needed.','打开后无需登录或联网。'))
      button('x',360,1197,622,89,T('X    /    TRY AN EXAMPLE','X    /    试试示例'),M,false,30)
   }else{
      const r=d.r,grade=d.grade,col=colors[r.side],teamName=r.side?T('ORANGE','橙队'):T('BLUE','蓝队')
      const target=d.high,credit=d.attempts===1?T('FIRST TRY','首次尝试'):T('TRY ','第 ')+d.attempts+T('',' 次')
      val(142,Stand.tag(d,T)+'    /    '+Stand.layout(d.code),G,28)
      if(s.rules){
         head(231,T('HOW TO SCORE','计分规则'),G,48)
         const parts=[
           [T('BANK','存分'),T('Save all cargo and add 100.','货物全部入账，额外加 100。'),T('End your streak. Saved points stay safe.','连击结束，已存的分数不会丢。'),M],
           [T('GOLD vs BANK','冲冠遇存分'),T('Carry 200 on your first gold in a row.','首次冲冠携带 200 分。'),T('Then add 260, 320, then 380 each time.','连续成功再加 260、320，之后每次加 380。'),G],
           [T('GOLD vs GOLD','双方都冲冠'),T('Both lose their cargo and streaks.','双方货物清零，连击中断。'),T('Lower saved score gets 250. Ties get 0.','已存分数较低者加 250。平分都不加。'),H]
         ]
         parts.forEach(([title,a,b,col],i)=>{
             const y=394+i*206
             box(360,y,646,179,I,line,20,3)
             val(y-48,title,col,30);val(y+5,a,W,26);val(y+46,b,L,26)
         })
         val(958,T('After gate 9, all remaining cargo scores.','第 9 门过后，剩余货物全部入账。'),W,28)
         val(1014,T('Your picks stay put while you read.','已选门号会保留。'))
         button('i',360,1118,582,100,T('I   /   BACK TO MY PICKS','I   /   返回选门'),G,true,31)
         button('m',360,1227,393,65,s.muted?T('SOUND OFF','声音关闭'):T('SOUND ON','声音开启'),B,false,25)
      }else if(!grade){
         head(215,T('RESCUE ','拯救')+teamName,col,51)
         val(276,T('Flip ','改 ')+r.limit+T(r.limit===1?' gate to win. Aim for +':' gates to win. Aim for +',' 门获胜。目标 +')+target,W,29)
         const mine=Crowd.face(r.orig^d.mask),other=r.rival
         const n=Crowd.count(d.mask),full=n===r.limit
         box(360,348,644,78,I,line)
         text(360,349,T('Start    ','开局  ')+r.base.totals.join('   vs   ')+T('      /      Now pick','    /    已选')+'   '+n+' / '+r.limit,29,W,605)
         for(let i=0;i<9;i++){
           const x=360+214*(i%3-1),y=490+178*Math.floor(i/3),on=!!(d.mask>>i&1)
           box(x,y+6,193,158,D,D)
           box(x,y,193,158,on?'#18526c':I,on?M:hover===String(i+1)?W:line,17,on?5:2)
           text(x-58,y-49,'0'+(i+1),26,on?M:L,57)
           if(on)path([x+39,y-47,x+50,y-37,x+71,y-61],null,M,6)
           seal(x,y-28,mine[i],.49)
           text(x,y+24,mine[i]==='B'?bank:gold,25,mine[i]==='B'?M:G,160)
           const foe=T('vs ','对手 ')+(other[i]==='B'?bank:gold)
           text(x,y+59,foe,21,L,165)
           tap(String(i+1),x,y,193,158,T('Gate ','门 ')+(i+1)+' '+(mine[i]==='B'?bank:gold)+' '+foe+(on?T(' flipped',' 已改'):''))
         }
         val(972,s.warn?T('Undo a pick or fill all slots.','点已选的门撤回，选满再揭晓。'):full?T('Lock in to reveal both scores.','选好了？锁定后同时揭晓两队得分。'):T('Tap a gate to swap bank and gold.','点门号切换存分和冲冠。'),s.warn?H:W,25)
         val(1021,T('Bank saves cargo + 100. A clash drops cargo.','存分保货再加 100，双方冲冠都丢货。'),L,24)
         button('r',150,1114,216,100,T('RESET','重置'),L,false,25)
         button('enter',480,1114,400,100,T('LOCK IN','锁定答案'),full?G:L,full,33)
         button('i',183,1222,282,76,T('I   /   RULES','I   /   规则'),M,false,26)
         button('t',504,1222,350,76,T('T   /   NEW CODE','T   /   换号码'),B,false,24)
      }else{
         const ownWin=grade.lead>0,ideal=grade.lead===target
         head(229,ideal?T('BEST POSSIBLE!','最佳翻盘！'):ownWin?T('COMEBACK!','反超成功！'):grade.lead===0?T('A DRAW','平手'):T('TRY A NEW LINE','换条路线再来'),ideal?G:ownWin?M:W,53)
         wing(c,143,381,.92,.32,r.side,t,.65)
         wing(c,577,381,.92,-.32,1-r.side,t,.65)
         text(360,334,teamName,31,col,274)
         text(360,406,delta(grade.lead),72,W,273,true)
         val(531,credit+'     /     '+grade.totals.join('   vs   '),L,30)
         box(360,706,622,232,I,col,22,3)
         val(637,T('YOUR GATES','你改的门号'),col,26)
         val(696,Stand.picks(d.mask),W,49)
         val(775,T('First ','首次 ')+delta(d.first.lead)+T('     Best ','    个人最高 ')+delta(d.best.lead)+T('     Target +','    目标 +')+target,M,25)
         val(878,T('Call out these gates at the booth.','把门号告诉主机前的朋友。'),W,29)
         val(933,T('Same moves, same result. No scores sent.','同样的改法，结局一致。成绩不上传。'),L,23)
         button('r',360,1049,610,113,T('R    /    TRY AGAIN','R    /    再试一次'),G,true,33)
         button('t',360,1197,610,94,T('T    /    ANOTHER RACE','T    /    换一局'),B,false,29)
      }
   }
   c.restore()
   return buttons
 }
 const team=j=>j===0?T('BLUE','蓝队'):s.mode===2?T('ORANGE','橙队'):s.mode===3?T('PRO','高手'):T('CPU','电脑')
 const names=['A','D','J','L']
 const keys=(j,k)=>names[2*j+k]
 const top=['ready','result','finale'].includes(s.page),edit=s.page==='edit',fly=s.page==='fly',pick=s.page==='pick'
 const time=s.age,v=clip(time/620),hit=clip((time-620)/850)
 const motion=fly?1.12+.63*sin(PI*v):.52
 c.save()
 Sky(c,t,motion,2633,s.world)
 const g=c.createLinearGradient(0,0,0,900)
 for(const [at,col]of [[0,'#020825f7'],[.31,'#07174093'],[.49,'#0c2d4c31'],[.8,'#06152ac7'],[1,'#03102efa']])g.addColorStop(at,col)
 c.fillStyle=g;c.fillRect(0,0,1600,900)
 if(top){
    const h=s.hand,[a,b]=h.b,clash=h.r==='G',over=s.page==='result',rush=s.page==='finale'
    const rushT=rush?smooth(time/540):0
    const won=over&&h.paths[h.choice].gap>0
    const bonus=h.paths[1].bonus
    const prize=b=>200+60*Math.min(3,b.streak)
    const call=clash?T('Orange goes for gold','橙队将冲冠'):T('Orange banks','橙队将存分')
    const rule=clash?(bonus===-1?T('Both gold? Both lose cargo. Banks tied, no bonus.','双方都冲冠就丢货。已存分相同，没人加分。'):
        T('Both gold? Both lose cargo. ','双方冲冠都丢货。')+(bonus?T('Orange','橙队'):T('Blue','蓝队'))+T(' has less banked and gains 250.','已存较少，得 250 分。')):
        T('Orange saves '+b.load+' cargo plus 100. Gold is yours if you want it.','橙队存下 '+b.load+' 货物再加 100 分。没人跟你抢皇冠。')
    text(192,53,'FLASH NINE',46,W,314,true)
    text(800,48,T('LAST GATE     /     ','最后一道门     /     ')+h.round+T('   OF   3',' / 3')+'     /     '+h.score+T(' RIGHT',' 次命中'),24,M,724)
    for(let j=0;j<2;j++){
       const sign=j?1:-1,move=j?h.r:(h.choice?'G':'B')
       const dx=rushT*(move==='G'?544:-18)
       const x=800+sign*(625-dx+7*sin(t*2+j))
       const y=356+14*sin(t*3+j)-rushT*172
       wing(c,x,y,rush?1.41:1.33,-sign*(.32+.1*cos(t)+.48*sin(PI*rushT)),j,t,rush?1:.55)
    }
    if(rush){
       for(let j=-1;j<=1;j++)seal(800+j*637,162,j===0?'G':'B',1.23)
       if(clash&&h.choice&&time>430){
          for(let i=0;i<37;i++){
              const th=i*2.41,r=(time-430)*(.33+.34*(i%5))
              path([800+r*cos(th),184+r*sin(th),800+(r+19)*cos(th),184+(r+19)*sin(th)],null,i%2?G:W,5)
          }
       }
       headline(479,clash&&h.choice?T('CLASH','相撞'):h.choice?gold:bank,91,W)
       text(800,592,call,35,R)
    }else{
       box(800,330,986,493,'#03142df0',line,25)
       if(!over){
          headline(148,T('HOW CAN BLUE WIN?','蓝队怎么赢？'),67,B,870)
          text(800,213,clash?T('Orange goes for gold. Alone, it banks cargo + '+prize(b)+'.','橙队将冲冠，独抢能存下全部货物再加 '+prize(b)+'。'):T('Orange will bank its cargo plus 100.','橙队将存下全部货物再加 100 分。'),33,W,880)
          for(const [i,u] of h.b.entries()){
             const x=800+(i?233:-233)
             box(x,304,431,111,I,colors[i])
             text(x,277,i?T('ORANGE','橙队'):T('BLUE     /     YOU','蓝队     /     你'),22,colors[i])
             text(x,327,u.bank+T(' saved    +    ',' 已存    +    ')+u.load+T(' cargo',' 货物'),30,W,406)
          }
          text(800,396,rule,26,L,937)
          button('a',567,479,426,86,T('A    BANK','A    存分'),M,true,37)
          button('d',1033,479,426,86,T('D    GOLD','D    冲冠'),G,true,37)
          text(567,550,T('Save cargo and add 100','存下货物，再加 100 分'),24,M,425)
          text(1033,550,clash?T('Force a crash','主动撞上对方'):T('Save cargo and add ','存下货物，再加 ')+prize(a),24,G,425)
       }else{
          headline(146,won?(h.score===3?T('THREE FOR THREE','三战全胜'):T('BLUE WINS','蓝队胜出')):h.paths[h.choice].gap===0?T('A DRAW','平局'):T('ORANGE WINS','橙队胜出'),60,won?M:G,920)
          text(800,209,call+T('. Here are both finishes.','。比较两种结局。'),28,L)
          for(const [i,u] of h.paths.entries()){
             const y=283+i*87,good=u.gap>0,tag=good?M:u.gap<0?R:L
             box(800,y,894,72,h.choice===i?'#194577':D,h.choice===i?W:line)
             text(438,y,h.choice===i?T('YOU','你的选择'):'',21,W,117)
             text(603,y,i?'D   '+gold:'A   '+bank,27,i?G:M,160)
             text(773,y,u.a,37,B,156);text(872,y,'vs',21,L);text(966,y,u.o,37,R,156)
             text(1137,y,u.gap?delta(u.gap):T('TIE','平手'),32,tag,152)
          }
          text(800,439,clash?rule:T('Gold adds '+prize(a)+' for Blue. Banking only adds 100.','蓝队独抢可多拿 '+prize(a)+'，存分只能加 100。'),26,W,939)
          button('n',800,513,689,77,h.round===3?T('N    /    THREE NEW FINISHES','N    /    再来三题'):T('N    /    NEXT FINISH','N    /    下一题'),B,true,32)
       }
       button('1',369,668,393,97,T('1    FLY SOLO','1    单人挑战'),B,false,36)
       button('2',800,668,400,97,T('2    TWO PILOTS','2    同屏双人'),G,false,37)
       button('3',1231,668,393,97,T('3    PLAY PRO','3    挑战高手'),R,false,36)
       text(800,769,T('Full race    /    9 secret choices. Blue A or D. Orange J or L.','完整对战    /    九门暗选。蓝队按 A 或 D，橙队按 J 或 L。'),28,W)
       button('t',558,837,739,65,s.lastRace?T('T   /   STANDS    ','T    /    看台挑战    ')+Stand.layout(s.lastRace):T('T   /   IN THE STANDS    ·    ENTER CODE','T    /    看台挑战    ·    输入号码'),M,false,26)
       button('c',1215,837,392,65,T('C    /    COUNTER DRILL','C    /    反击练习'),M,false,23)
    }
 }else if(s.page==='counter'){defense()
 }else if(!edit){
    const n=s.n,last=fly&&n===8
    const block=fly?s.result:null,show=fly&&time>=620
    for(let j=0;j<2;j++){
      const x=j?1216:384,a=s.banks[j],col=colors[j]
      box(x,152,638,131,'#06172eef',col,17)
      text(x-195,130,team(j),30,col,185,true)
      text(x-195,174,show?s.auto[j]?T('AUTO BANK','自动存分'):s.lines[j][n]==='G'?gold:bank:pick?s.locked[j]?T('LOCKED','已锁定'):T('PICK','请选'):T('FLY','飞行'),21,W,183)
      text(x,121,T('BANK','已存'),22,M);text(x,173,a.bank,54,M)
      text(x+192,121,T('CARGO','货物'),22,G);text(x+192,173,a.load,54,G)
    }
    text(800,120,T('GATE','关卡'),21,L);text(800,171,p2(n+1),54,W)
    if(s.lastRace)text(800,31,T('STANDS   /   LAST RACE     ','看台   /   上一局    ')+Stand.layout(s.lastRace),26,B,675)
    for(let i=0;i<9;i++)box(624+i*44,s.lastRace?65:47,34,i===n?15:9,i<n?M:i===n?G:line,null,3)
    const u0=pick?clip(s.age/s.limit):1
    const u=pick?-.46+.46*u0:time<620?s.launch+(1-s.launch)*v:1+hit*1.04
    const jetPos=(side,move)=>{
       const sign=side?1:-1
       const target=move==='G'?90:497
       const push=fly?smooth(time/420)*(1-smooth((time-835)/635)):0
       const bank=(fly?sin(PI*clip(time/420))-sin(PI*clip((time-835)/635)):0)
       const wobble=fly?hit*(1-hit):0
       const clash=fly&&block.x===block.y&&block.x==='G'
       return [800+sign*(336+(target-336)*push+(clash?160*wobble:0)),581-27*push+9*sin(3.2*t+side),sign*(target-336)*bank/260]
    }
    const clash=fly&&block.x==='G'&&block.y==='G'
    for(let row=1;row>=0;row--){
       if(last&&row===1)continue
       const k=u-row*2.5
       if(k>2.03)continue
       const z=k<0?.51/(1-.78*k):.51+.49*k*k
       const y=244+310*z
       for(let j=-1;j<=1;j++){
          const x=800+500*j*z,h=j===0?G:M
          c.save();c.globalAlpha*=row?.42+.56*hit:.98
          arc(x,y,138*z,D,21*z);arc(x,y,138*z,h,10*z)
          for(let i=0;i<6;i++)arc(x,y,151*z,W,6*z,t+i*PI/3,t+i*PI/3+.15)
          if(k<.83){c.globalAlpha*=1-smooth((k-.25)/.58);seal(x,y,j===0?'G':'B',.81*z)}
          c.restore()
       }
    }
    for(let j=1;j>=0;j--){
       const [x,y,b]=jetPos(j,fly?s.lines[j][n]:'')
       wing(c,x,y,1.03,b,j,t,.5+Math.abs(b)*.4)
    }
    if(show&&clash)for(let i=0;i<42;i++){
       const theta=i*2.41,r=Math.sqrt(hit)*((i*37)%290+100)
       const x=800+r*cos(theta),y=525+r*sin(theta)+85*hit
       c.save();c.globalAlpha*=1-hit;path([x,y,x+24*cos(theta),y+24*sin(theta)],null,i%2?W:G,3+i%4);c.restore()
    }
    const who=show?block.bonus:s.banks[0].bank===s.banks[1].bank?-1:s.banks[0].bank<s.banks[1].bank?0:1
    const say=pick?(n===0?T('Pick in secret. Gold together drops both loads.','各自暗选。同时冲冠，双方都会丢货。'):T('Clash → drop cargo. ','相撞就会丢货。')+(who<0?T('Banks tied. No bonus.','存分相同，无额外分。'):team(who)+T(' gets 250.','追分奖励 250。'))):
    !show?(clash?T('DOUBLE GOLD','同时冲冠'):T('CHOICES REVEALED','揭晓选择')):clash?(who===-1?T('CLASH   /   BOTH DROP CARGO','碰撞  /  双方丢货'):T('CLASH   /   ','碰撞   /   ')+team(who)+'   +250'):last?T('FINISH   /   CARGO BANKED','终点   /   货物自动存入'):block.x===block.y?T('BOTH BANKED','双方存分'):(block.x==='G'?team(0):team(1))+T(' TAKES GOLD',' 独得皇冠')
    box(800,276,1080,72,'#061530ea',show?G:line)
    text(800,275,say,show?38:33,show?G:W,1035,true)
    if(pick){
      const remain=1-u0
      box(800,330,880,10,D,null,3)
      box(360+440*remain,330,Math.max(1,880*remain),10,remain<.22?H:G,null,3)
    }
    for(let j=0;j<2;j++){
      const x=j?1202:398
      if(fly){
         const old=block.before[j],after=block.after[j]
         const call=s.auto[j]?T('AUTO BANK','自动存分'):(s.lines[j][n]==='G'?gold:bank)
         const phrase=show?T('BANK ','存分 ')+delta(after.bank-old.bank)+T('     CARGO ','    货物 ')+delta(after.load-old.load):call
         box(x,773,690,99,I,colors[j]);text(x,773,phrase,33,W,660,true)
      }else if(s.locked[j]){
         box(x,773,690,99,I,colors[j])
         text(x,771,(s.mode!==2&&j?T('RIVAL READY','对手已选'):T('LOCKED IN','已锁定'))+'   /   '+T('WAIT','等待揭晓'),30,colors[j])
      }else for(let k=0;k<2;k++){
         const cmd=keys(j,k),str=cmd+'    '+(k?gold:bank)+'  +'+(k?200+60*Math.min(3,s.banks[j].streak):100)
         button(cmd.toLowerCase(),x+(k?180:-180),773,337,99,str,k?G:M,false,29)
      }
    }
    text(800,865,fly?(last?T('Nine gates down. Pass the controls.','九门完成，把操控权交给下一位。'):T('Get ready for the next gate','准备下一门')):((s.limit-s.age)/1000).toFixed(1)+T('s   /   No input banks automatically. Cargo banks at the finish.',' 秒   /   未操作自动存分。终点货物自动入账。'),24,L)
 }else{
    board()
 }
 function inspect(){
    const d=s.defense,r=s.choice,n=s.inspect
    const a=team(d.side),b=team(1-d.side),color=colors[d.side],u=s.duels[r],v=s.duels[0]
    const brief=d.targets[r]?T('COUNTER AT ','反击门 ')+p2(d.targets[r]):T('AS FLOWN','原局')
    const worth=z=>z.bank+z.load
    const lead=row=>worth(row[0])-worth(row[1])
    const f=u.rows.map(lead),h=v.rows.map(lead)
    const spread=Math.max(120,...f.map(Math.abs),...h.map(Math.abs))
    const pos=(i,q)=>[232+i*142,365-128*q/spread]
    
    text(800,44,brief+'   /   '+T('REPLAY','逐门回放'),25,W,780)
    headline(114,T('WHERE DID THE LEAD TURN?','哪一门改变了分差？'),53,W)
    const signs=p=>p.what==='CLASH'?T('clash','碰撞'):p.what==='CROWN'?T('gold','冲冠'):T('bank','存分')
    const past=v.rows[n][1],now=u.rows[n][1]
    const note=!r||n<d.targets[r]-1?T('Your lead includes cargo. Select a gate to inspect each side.','分差包含未存的货物。选门号，核对这一门双方的得分。'):
       T('Rival total with cargo    ','对方含货物总分    ')+T('original ','原来')+signs(past)+' '+worth(past)+T('    /    counter ','    /    反击后')+signs(now)+' '+worth(now)+
       T('     •     Lead change ','    ·    你的分差变化 ')+delta(f[n]-h[n])
    text(800,176,note,28,L,1440)
    box(800,372,1450,331,I,line,18)
    const paintLine=(series,col,width,dash)=>{
       c.save();c.setLineDash(dash);c.beginPath()
       for(let i=0;i<9;i++)c.lineTo(...pos(i,series[i]))
       c.strokeStyle=col;c.lineWidth=width;c.stroke();c.restore()
    }
    path([161,365,1439,365],null,'#587996',2)
    text(123,365,'0',21,L)
    text(123,249,'+',34,M);text(123,481,'−',34,H)
    if(r)paintLine(h,'#ccdeff99',4,[10,10])
    paintLine(f,color,6,[])
    for(let i=0;i<9;i++){
       const [x,y]=pos(i,f[i]),on=i===n
       if(on){
         box(x,373,125,316,'#f0ffff0e',color,14,2)
         text(x,y>346?y-37:y+39,delta(f[i]),27,W,116)
       }
       arc(x,y,on?10:5,on?W:color,on?9:6)
       text(x,513,p2(i+1),21,on?W:L)
       tap(String(i+1),x,372,128,299,T('Gate ','门 ')+(i+1)+T('    Lead ','  分差 ')+delta(f[i]))
    }
    text(800,568,T('Gate ','第 ')+p2(n+1)+T('   LEAD  ',' 门    分差 ')+delta(f[n])+
       (r?T('      /      Dashed line without counter  ','    /    虚线为未反击分差  ')+delta(h[n]):''),27,W,1410)
    for(const k of [0,1]){
        const x=k?1166:434,row=u.rows[n][k],tone=colors[k?1-d.side:d.side]
        const action=row.what==='CLASH'?T('CLASH','碰撞'):(row.what==='CROWN'?gold:bank)
        const reason=row.bonus?T('   +250 CATCH-UP','   追分 +250'):row.what==='CLASH'&&row.amount?T('   LOST ','   损失 ')+(-row.amount):''
        box(x,663,701,128,'#061834ef',tone)
        text(x,637,(k?b:a)+'   /   '+action+reason,25,tone,656)
        text(x,688,bank+'   '+row.bank+T('      /      CARGO   ','      /      货物   ')+row.load,31,W,657)
    }
    button('v',378,805,495,86,T('V    /    NEXT REPLY','V    /    换一路反击'),L)
    button('i',1046,805,690,86,T('I    /    BACK TO CARDS','I    /    回到选牌'),G,true,31)
    text(800,878,T('Numbers select gates here. Your choices stay set.','回放中数字只切换门号，保留你的选择。'),20,L)
 }
 function defense(){
    if(s.inspect>=0){inspect();return}
    const d=s.defense,safe=s.won,j=s.choice
    const me=team(d.side),other=team(1-d.side),demo=!d.depth
    const word=u=>u==='G'?gold:bank
    const col=u=>u===0?G:u>0?M:H
    const border=f=>f===0?'#d5b351':f>0?'#35877e':'#a64a68'
    const shade=x=>x===0?'#45371ee9':x>0?'#0d3a3cfa':'#441e36fa'
    const explain=s.drill?T('PRACTICE','练习'):T('YOUR FINISH','本局赛果')
    const claim=demo?T('ALL NINE HELD','九门全守住了'):safe?T('THREE FOR THREE','三局全胜'):T('HOLD THE LEAD','守住领先')
    text(800,45,explain+'     /     '+me+'   '+delta(d.start[0]),24,colors[d.side],778)
    headline(111,claim,62,safe?M:W,1120)
    const sub=demo?T('You win even if the rival changes any one gate. Press V to inspect each reply.','对手任意修改一门，你都能赢。按 V 逐条查看。'):
      safe?T('One route beats the original and both counterattacks.','同一条路线胜过原局和对手的两次独立反击。'):
      T('Flip up to '+d.depth+(d.depth===1?' gate.':' gates.')+' Make all three margins positive. A tie fails.','最多改 '+d.depth+' 门。下方三个分差都要为正，打平不算赢。')
    text(800,175,sub,30,W,1400)
    if(!demo){
       for(let r=0;r<3;r++){
          const x=332+468*r,g=d.targets[r],v=s.results[r],on=j===r
          const mark=!g?T('AS FLOWN','原路线'):T('RIVAL FLIPS '+p2(g),'对手只改第 '+g+' 门')
          const line1='QWE'[r]+'    '+mark
          box(x,282,445,140,shade(v),on?W:border(v),18,on?5:3)
          if(on)path([x-14,353,x+14,353,x,368],W)
          text(x,246,line1,25,on?W:col(v),394)
          text(x-92,303,delta(v),49,col(v),176)
          const scores=s.duels[r].totals
          text(x+93,302,scores[0]+' : '+scores[1],28,W,197)
          tap('qwe'[r],x,282,445,140,line1+'   '+delta(v))
       }
    }else for(let i=0;i<10;i++){
       const x=197+134*i
       box(x,282,124,140,shade(1),j===i?W:border(1),15,j===i?5:2)
       text(x,251,i?p2(i):T('BASE','原局'),22,W)
       text(x,306,delta(s.results[i]),30,M,109)
    }
    const you=Crowd.face(s.code),base=Crowd.face(d.x),them=d.rivals[j]
    const target=d.targets[j]
    box(119,485,148,90,I,line);box(119,626,148,76,I,line)
    text(121,468,me,24,colors[d.side],163,true)
    text(121,506,T('YOU','你'),20,W)
    text(121,616,other,23,colors[1-d.side],166,true)
    text(121,649,target?T('FLIP ','改 ')+p2(target):T('AS FLOWN','不改'),19,L,170)
    const bg=(x,y,v)=>box(x,y,132,64,v?'#512b1e':'#092138ed',v?R:line,12,v?4:2)
    for(let i=0;i<9;i++){
       const x=274+147*i,key=String(i+1),on=hover===key,changed=you[i]!==base[i],g=s.hint===i
       const tone=you[i]==='G'?G:M
       box(x,478,132,186,g?'#324360':changed?'#164f62':'#061e38f7',g||on?W:changed?B:line,17,g||on?5:changed?4:2)
       if(changed)path([x-44,414,x-37,421,x-25,408],null,B,4)
       text(x+(changed?8:0),416,p2(i+1),25,g?W:changed?B:L,101)
       seal(x,480,you[i],.48)
       text(x,544,word(you[i]),22,tone,110)
       if(g)path([x-11,361,x+11,361,x,380],W)
       bg(x,627,i+1===target)
       text(x,627,word(them[i]),23,i+1===target?W:them[i]==='G'?G:M,116)
       if(!safe)tap(key,x,478,132,186,T('Gate ','门 ')+key+' '+word(you[i])+(changed?T(' changed',' 已改'):'')+T('. Rival ', '。对手 ')+word(them[i]))
    }
    let guide=T('Tap a card to swap bank and gold. Tap a score to see that rival below.','点上排切换存分和冲冠。点比分框，下排显示该局的对手。')
    if(demo)guide=T('Rival options checked    10 / 10    •    No changes needed.','已核过原局和全部九种反击，无须再改。')
    else if(safe)guide=T('All three won. Weakest lead  ','三局全胜。最小优势  ')+delta(Math.min(...s.results))+
        T('    /    Winning routes  ','    /    最少步数解法  ')+d.solutions+(s.assists?T('    /    Hint used','    /    用过提示'):T('    /    No hints','    /    未用提示'))
    else if(s.over||s.hint===-2||s.used===d.depth)guide=T('Undo a checked card or reset. All three margins must be above zero.','再点已改的门号撤销，或重置。三个分差都要大于零。')

    else if(s.used)guide=T('Gate ','第 ')+p2(s.last+1)+T('    /    ',' 门    /    ')+word(you[s.last])+T('    •    ','    ·    ')+s.results.filter(v=>v>0).length+T(' of 3 ahead. The outlined score shows one reply below.',' 局领先。白框比分对应下排的对手路线。')
    if(!safe&&s.hint>=0&&!s.over){
       const proposed=d.scores(s.code^1<<s.hint)
       guide=T('Try gate ','试改第 ')+p2(s.hint+1)+T('    /    Next margins    ',' 门    /    改后分差    ')+proposed.map(delta).join('    ')+T('    •    Hints on','    ·    已求助')
    }
    text(800,707,guide,27,W,1460)
    if(safe){
       button('v',307,794,399,82,T('V  /  NEXT REPLY','V  /  查看下一路'),M)
    }else{
       button('h',194,794,212,82,T('H  /  HINT','H  /  提示'),M)
       button('r',438,794,232,82,T('R  /  RESET','R  /  重置'),L)
       text(645,794,s.used+' / '+d.depth,35,W,135)
    }
    button('i',safe?760:885,794,safe?455:330,82,T('I  /  REPLAY','I  /  逐门回放'),B)
    button(' ',1290,794,419,82,T('SPACE  /  NEW RACE','空格  /  新对局'),G,true,27)
    text(800,868,(safe?T('I for replay    •    V cycles replies    •    Resets in ','I 逐门回放    ·    V 切换对手    ·    '):T('1–9 changes your card    •    Q W E selects a rival route    •    Resets in ','数字 1 到 9 改门    ·    Q W E 查看对手路线    ·    '))+Math.ceil(((safe?17000:45000)-s.idle)/1000)+T('s',' 秒后重置'),21,L)
 }
 function board(){
    const p=s.r,q=s.current,side=p.side,r=1-side,who=team(side)
    const label=s.won?who+T(' TAKES IT BACK!',' 翻盘成功！'):s.winner<0?T('BREAK THE TIE','打破平局'):team(s.winner)+T(' WON. YOUR TURN.',' 胜出。该你了。')
    const prior=s.winner<0?T('TIED','平局'):team(s.winner)+T(' WON',' 胜出')
    text(800,46,prior+'    '+p.base.totals[1]+' / '+p.base.totals[0]+'    •    '+T('REWIND','回放'),25,L,800)
    headline(146,label,80,s.won?M:G,1200)
    const sub=s.won?T('New finish. Original score above.','这是新结局。上方保留原局比分。'):
    T('Change ','改动 ')+who+T(' only. Win in ',' 的选择，用 ')+p.limit+T(p.limit===1?' flip.':' flips.',' 步反超。')
    text(800,226,sub,35,W,1150,true)
    const panelShade=j=>colors[j?1-side:side]
    const gap=q.lead
    box(800,330,1250,128,I,line)
    for(let j=0;j<2;j++){
       const x=j?1185:415
       text(x,302,team(j?r:side)+(j?T('   /   FIXED MOVES','   /   路线固定'):T('   /   YOU','   /   你')),23,panelShade(j))
       text(x,352,q.totals[j]+'  ('+delta(q.totals[j]-p.base.totals[j])+')',43,W,394)
    }
    wing(c,147,330,.77,.18,side,t,.45)
    wing(c,1453,330,.77,-.18,r,t,.45)
    text(800,301,T('MARGIN','分差'),21,L);text(800,352,delta(gap),50,s.won?M:G)
    const yours=Crowd.face(s.code)
    for(let i=0;i<9;i++){
       const x=264+134*i,j=i+1,u=yours[i],on=s.hint===i,f=u!==p.from[i]
       const glow=hover===String(j)||on
       box(x,514,121,185,f?'#1b4762':I,glow?W:f?M:line,15,on?6:3)
       text(x,449,(f?'• ':'')+p2(j),23,on?W:f?M:L)
       seal(x,511,u,.47)
       text(x,577,u==='G'?gold:bank,22,u==='G'?G:M,107)
       text(x,643,p.rival[i]==='G'?gold:bank,20,p.rival[i]==='G'?G:M,104)
       if(on)path([x-11,393,x+11,393,x,411],W)
       if(!s.won)tap(String(j),x,514,121,185,T('Flip gate ','反选第 ')+j+' '+(u==='G'?gold:bank))
    }
    box(103,509,157,59,I,line);text(103,509,who,24,colors[side],149);text(103,645,team(r),23,colors[r],155)
    const n=s.used,k=s.r.limit
    box(1470,517,154,108,I,line);text(1470,498,n+' / '+k,35,W);text(1470,546,T('FLIPS','已改'),22,L)
    let coach=T('Tap a gate or press 1–9 to swap bank and gold.','点门号或按数字 1 至 9，在存分与冲冠之间切换。')
    if(n>0){
      const i=s.last,g=p2(i+1),pair=q.rows[i]
      const action=pair[0].what==='CLASH'?T('clash','碰撞'):pair[0].what==='CROWN'?T('take gold','冲冠'):T('bank','存分')
      const effect=pair[0].what==='CLASH'&&p.base.rows[i][1].what==='CROWN'?
         (i>0&&p.base.rows[i-1][1].load>0?T(' cuts the '+team(r).toLowerCase()+' streak','，打断'+team(r)+'连击'):T(' blocks gold','，挡住冲冠')):''
      const total=delta(gap-p.base.lead)
      coach=T('Gate ','第 ')+g+T('  /  ',' 门')+action+effect+T('. Total changes    ','。累计    ')+team(side)+' '+delta(q.totals[0]-p.base.totals[0])+'    '+team(r)+' '+delta(q.totals[1]-p.base.totals[1])+T('    SWING ','    分差变化 ')+total
    }
    if(s.won)coach+=s.assists?T('    /    HINT USED','    /    用过提示'):T('    /    NO HINTS','    /    未用提示')
    else if(s.hint===-2||s.over)coach=T('Undo a marked gate or reset. You can still win.','再按一次已改的关卡撤回，或重置再试。')
    else if(s.hint>=0)coach=T('Try gate ','试试第 ')+p2(s.hint+1)+T('. See what happens to the cargo.',' 门。观察货物变化。')
    else if(n===k&&gap===0)coach=T('Tie. Undo a changed gate and try to take the lead.','打成平手了。再点已改的门号撤回，试着反超。')
    else if(n===k)coach=T('Still behind. Tap a changed gate to undo it.','仍未反超。再点已改的门号撤回。')
    text(800,711,coach,29,W,1440)
    if(!s.won){
       button('h',328,805,331,80,T('H   /   HINT','H   /   提示'),M)
       button('r',678,805,310,80,T('R   /   RESET','R   /   重置'),L)
    }
    if(s.won)button('c',471,805,610,81,T('C   /   FACE THE COUNTERS','C   /   迎战反击'),M,true,31)
    button(' ',1155,805,559,81,T('SPACE   /   RACE AGAIN','空格   /   再来一局'),G,true,30)
    if(s.finished)text(800,873,T('Open another copy   /   Press T   /   ','在另一份游戏按 T 输入看台码   /   ')+Stand.layout(s.finished)+T('     •     Reset in ','     ·     剩余 ')+Math.ceil(((s.won?17000:45000)-s.idle)/1000)+T('s',' 秒'),27,B,1490)
    else text(800,873,T('No pilot input. No challenge code.','本场未操作，不出看台码。'),22,L)
 }
 if(!top){
    button('escape',107,46,169,46,T('ESC  HOME','ESC  首页'),L,false,19)
    button('p',273,46,122,46,T('PAUSE','暂停'),L,false,19)
 }
 button('m',1326,46,160,46,'SFX  '+(s.muted?'OFF':'ON'),L,false,20)
 button('z',1494,46,125,46,T('中文','EN'),L,false,21)
 if(s.paused){
    buttons.length=0
    box(800,450,1600,900,'#04122ee8',null,0)
    headline(350,T('FLIGHT PAUSED','暂停中'),77,W)
    button('p',800,510,488,106,T('SPACE   /   RESUME','空格   /   继续'),G,true,36)
    button('escape',800,650,325,68,T('ESC   /   HOME','ESC   /   首页'),B)
 }
 c.restore()
 return buttons
}
globalThis.CrowdView=display
})()
