;(()=>{
'use strict'
const ease=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
const tau=Math.PI*2
function draw(c,t,fly,dt,x,y,still=false){
 c.save()
 c.setTransform(c.canvas.width/1600,0,0,c.canvas.height/900,0,0)
 const p=fly?Math.min(1,dt/960):0
 const clash=fly&&x==='G'&&y==='G'
 const power=fly?Math.sin(p*Math.PI):0
 Sky(c,t,still?0:.25+power*.75,29,still?0:t*1.3)
 const sh=c.createLinearGradient(0,0,0,900)
 sh.addColorStop(0,'#020c2c88');sh.addColorStop(.47,'#02132e00');sh.addColorStop(1,'#021128b6')
 c.fillStyle=sh;c.fillRect(0,0,1600,900)
 // Project repeating markers in the forward direction. At impact the
 // aircraft pull out of the dive on separate sides of the centre arch.
 const ang=t*1.6
 for(let z=0;z<9;z++){
   const q=((z+t*(still?0:2.1))/9)%1
   const depth=1/(1.2-q)
   for(const side of [1,-1]){
    c.strokeStyle='rgba(210,250,255,'+(.1+q*.55)+')'
    c.lineWidth=4+depth
    c.beginPath();c.moveTo(800+side*74*depth,270+143*depth)
    c.lineTo(800+side*88*depth,270+150*depth);c.stroke()
   }
 }
 const cross=ease(p/.54)*(1-ease((p-.59)/.41))
 const cx=800,cy=390+Math.cos(t*1.7)*9+cross*106
 const size=1+Math.sin(ang)*.06+.24*power
 c.save();c.translate(cx,cy);c.scale(size,size)
 if(!clash||p<.6){
   c.shadowColor='#ffce34';c.shadowBlur=34;c.strokeStyle='#ffe99d'
   c.lineWidth=10;c.beginPath();c.arc(0,0,86,0,tau);c.stroke()
   c.lineWidth=4;c.beginPath();c.arc(0,0,103,t*1.1,t*1.1+4);c.stroke()
   c.beginPath();c.moveTo(0,-53);for(const [a,b]of [[37,0],[0,53],[-37,0]])c.lineTo(a,b)
   c.closePath();c.fillStyle='#ffbd37';c.fill();c.strokeStyle='#fff5ae';c.stroke()
   c.beginPath();c.moveTo(0,-47);c.lineTo(0,43);c.lineTo(29,0);c.fillStyle='#FFFDCF';c.fill()
 }
 c.restore()
 const jets=[x,y]
 for(let i=1;i>=0;i--){
  const side=i===0?-1:1,gold=jets[i]==='G'
  const d=gold?350*(1-cross)+cross*(clash?42:0):350+105*cross
  const dx=800+side*(d+Math.sin(t*2.8+i*4)*14)
  const dy=603-Math.cos(t*2+i*2)*21-cross*(gold?105:54)
  const bank=fly?Math.sin(p*tau)*side*(gold?-1:.66):Math.sin(t*2.3+i)*.13
  c.save();c.translate(dx,dy);c.rotate(bank*.28)
  wing(c,0,0,1.77-.49*cross,bank,i,t,.42+.58*power);c.restore()
 }
 if(fly&&p>.48){
  for(let j=0;j<27;j++){
   const p2=(p-.48)/.52,dir=tau*j/27,r=(90+430*p2)*(.4+.65*(j*47%19)/19)
   const on=clash||x==='G'||y==='G'
   const bx=on?cx:j%2?1240:360
   c.globalAlpha=(1-p2)**.7;c.fillStyle=clash?j%2?'#ff5c4a':'#ffe2ab':on?'#ffec92':'#8dffec'
   c.save();c.translate(bx+Math.cos(dir)*r,cy+Math.sin(dir)*r+p2*p2*150);c.rotate(dir+5*p)
   c.fillRect(-13,-4,28,10);c.restore()
  }
  if(clash){
   c.globalAlpha=1-ease((p-.51)/.33)
   const b=c.createRadialGradient(cx,cy,4,cx,cy,240)
   b.addColorStop(0,'#fff');b.addColorStop(.3,'#fff6bb');b.addColorStop(1,'#ff733300')
   c.fillStyle=b;c.fillRect(cx-260,cy-260,520,520)
  }
 }
 c.restore()
}
globalThis.paintChase=draw
})()
