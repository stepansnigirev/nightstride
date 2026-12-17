const $=s=>document.querySelector(s), canvas=$('canvas'), c=canvas.getContext('2d')
const mint='#74ffe4', pink='#ff80b2'
let mode='ready', best=0, distance, islands, shards, y, vy, grounded, boost, grace, buffer
try{best=Number(localStorage.nightstride)||0}catch{}
$('#record').textContent=best+' m'
let airJump, airDash, dashBonus
function reset(){
 distance=y=vy=boost=buffer=dashBonus=0
 grounded=airJump=airDash=true
 grace=.09
 islands=[{x:-500,end:400,h:0,rocks:[],index:0}]
 shards=[]
 extend()
}
function speedAt(d){
 // Approach a playable top speed gradually, including on long runs.
 return 345+175*d/(d+10000)+dashBonus
}
function extend(){
 const viewWidth=Math.max(615,540*innerWidth/innerHeight)
 while(islands.length>1 && islands[0].end<distance-viewWidth*.225-100) islands.shift()
 while(islands.at(-1).end<distance+viewWidth+1200){
  const last=islands.at(-1)
  const speed=speedAt(last.end)
  const index=last.index+1
  // Introduce a wide gap after the second island, then vary the spacing.
  last.wide=index===2 || (index>2 && Math.random()<.30)
  const flight=last.wide ? 1.39+Math.random()*.08 : .32+Math.random()*.24
  const x=last.end+speed*flight
  const split=index>=3 && !last.upper && (index===3 || Math.random()<.30)
  const end=x+(split?1980:760)+Math.random()*300
  const h=last.wide ? last.h : Math.round(Math.random()*2-1)*34
  const rocks=[]
  let upper
  if(split){
   // A clear approach lets the player land before choosing a route.
   upper={x:x+620,end:end-560,h:h-124,rocks:[]}
   const early=upper.x+250+Math.random()*100
   const late=upper.end-180-Math.random()*100
   const firstLane=Math.random()<.5 ? rocks : upper.rocks
   firstLane.push(early)
   const secondLane=firstLane===rocks ? upper.rocks : rocks
   secondLane.push(late)
   if(Math.random()<.5) secondLane.push(late+84)
  }else if(index>=2 && Math.random()<.95){
   // Mix landing hazards with crystals farther along the island.
   const first=Math.random()<.4 ? x+42+Math.random()*95 : x+160+Math.random()*(end-x-420)
   rocks.push(first)
   // A close pair fits inside one dash, even at starting speed.
   if(Math.random()<.45) rocks.push(first+74+Math.random()*42)
   // Leave time for a fresh dash and a clear takeoff before the gap.
   const next=first+420
   if(next<end-200 && Math.random()<.8) rocks.push(next+Math.random()*(end-200-next))
  }
  islands.push({index,x,end,h,rocks,upper})
 }
}
function state(next){
 mode=next
 $('main').hidden=mode==='run'
 $('#pause').hidden=mode!=='run'
 if(mode==='dead'||mode==='paused'){
  $('h1').textContent=mode==='dead'?'RUN OVER':'PAUSED'
  $('p').textContent=Math.floor(distance/10)+' m　·　Best '+best+' m'
  $('#play').textContent=mode==='dead'?'Try again':'Resume'
 }
}
function start(){
 if(mode==='dead') reset()
 state('run')
}
function action(id){
 if(mode!=='run') start()
 if(id==='jump') buffer=.12
 else if(boost<=0 && (grounded || airDash)){
  boost=.40
  // Each dash adds 3% of the remaining bonus, up to 100 units/s.
  dashBonus+=(100-dashBonus)*.03
  if(!grounded) airDash=false
 }
}
$('#play').onclick=start
$('#pause').onclick=()=>state('paused')
for(const id of ['jump','dash']){
 const b=$('#'+id)
 b.onpointerdown=e=>{e.preventDefault();action(id)}
 b.onclick=e=>{if(!e.detail) action(id)}
}
onkeydown=e=>{
 const key=e.code
 if(!['Space','ArrowUp','KeyX','ArrowRight','Escape','KeyP','Enter'].includes(key))return
 if(key==='Enter'&&document.activeElement.tagName==='BUTTON'&&!document.activeElement.hidden&&document.activeElement.offsetParent)return
 e.preventDefault()
 if(e.repeat)return
 if(['KeyP','Escape'].includes(key)){
  if(mode==='run')state('paused')
  else if(mode==='paused') start()
 }else if(key==='Enter')start()
 else action(['Space','ArrowUp'].includes(key)?'jump':'dash')
}
document.onvisibilitychange=()=>{if(document.hidden&&mode==='run')state('paused')}
function die(){
 best=Math.max(best,Math.floor(distance/10))
 try{localStorage.nightstride=best}catch{}
 $('#record').textContent=best+' m'
 state('dead')
}
function hitCrystals(lane){
 for(let i=lane.rocks.length-1;i>=0;i--){
  const rock=lane.rocks[i]
  if(Math.abs(rock-distance)>=39 || y<=lane.h-66) continue
  if(boost<=0)return true
  for(let j=0;j<24;j++)shards.push({x:rock,y:lane.h-38,vx:Math.random()*480-120,vy:-Math.random()*420,t:.56})
  lane.rocks.splice(i,1)
 }
 return false
}
function step(dt){
 if(mode!=='run')return
 if(buffer>0 && (grace>0 || airJump)){
  if(grace<=0) airJump=false
  vy=-665
  grace=buffer=0
 }
 grace-=dt
 buffer-=dt
 distance+=(speedAt(distance)+(boost>0?245:0))*dt
 const previous=y
 vy+=1450*dt
 y+=vy*dt
 grounded=false
 extend()
 for(const a of islands){
  if(distance+13<a.x||distance-13>a.end)continue
  // The upper deck only catches descending feet. Running beneath it is safe.
  const deck=a.upper
  const onDeck=deck && distance+13>=deck.x && distance-13<=deck.end &&
    previous<=deck.h && y>=deck.h
  const lane=onDeck ? deck : a
  if(previous<=lane.h && y>=lane.h){
   y=lane.h;vy=0;grounded=airJump=airDash=true;grace=.09
  }else if(y>a.h+3)return die()
  if(hitCrystals(a) || (deck && previous<=deck.h && hitCrystals(deck)))return die()
 }
 boost-=dt
 if(y>190)die()
 shards=shards.filter(s=>(s.t-=dt)>0)
 for(const s of shards){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=850*dt}
 $('#meters').textContent=Math.floor(distance/10)+' m'
}
function poly(color,...p){
 c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 c.closePath();c.fill()
}
function disk(x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
}
const noise=i=>Math.abs(Math.sin(i*897.32+8)*43758)%1
function sky(w,h,z){
 const g=c.createLinearGradient(0,0,0,h*.8)
 ;['#070a20','#21194c','#674085','#f88999','#241944'].forEach((v,i)=>g.addColorStop(i/4,v))
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<170;i++){
  const x=noise(i)*w,b=noise(i+240)*h*.52
  disk(x,b,i%7?.85:1.55,'#ffffffaa')
  if(i%19===0)poly('white',x-4,b,x,b-1,x+4,b,x,b+1)
 }
 c.save()
 c.translate(w*.81,h*.385)
 const r=Math.min(w*.135,h*.166)
 c.shadowColor='#ff6688';c.shadowBlur=50
 disk(0,0,r,'#ffb39e')
 c.shadowBlur=0;c.clip()
 for(let i=0;i<7;i++){
  c.fillStyle='#ff718f';c.fillRect(-r,r*(i*.15-.02),r*2,r*(.025+i*.015))
 }
 c.restore()
 for(let k=0;k<3;k++){
  const size=h*(.28-k*.055),off=distance*z*(.035+k*.08)
  for(let i=Math.floor(off/size)-1;i<(w+off)/size+1;i++){
   const x=i*size-off,b=h*(.55+k*.08-noise(i+k*71)*.14)
   poly(['#59356e','#34265b','#171637'][k],x-size,b+size,x,b,x+size,b+size,x+size,h,x-size,h)
   poly(['#754579','#453063','#212044'][k],x,b,x+size,b+size,x+size*.24,b+size*.43)
  }
 }
}
function horse(t){
 // Extended suspension, foreleg landing, collection, then hind-leg push.
 const reach=Math.cos(t)
 c.save()
 c.translate(0,y-38-(grounded?4*reach+2:0))
 if(grounded)c.rotate(.10*Math.sin(t))
 if(!grounded)c.rotate(vy*.00023)
 if(boost>0)poly(mint,-210,0,30,-25,64,-12,32,14)
 for(let i=0;i<3;i++){
  const wave=Math.sin(t+i)*6
  poly([pink,'#ae86ff',mint][i],-19,-7+i*5,-52,-12+i*7+wave,-102-(boost>0?85:0),i*9+wave,-57,2+i*6,-21,6)
 }
 for(let j=0;j<4;j++){
  const front=j%2===1, side=front?1:-1
  const phase=t+(j<2?.37:-.37)
  const stride=grounded?Math.cos(phase):.78
  const lift=grounded?Math.sin(phase):0
  const color=j<2?'#8f96d7':'#e5eaff'
  // Forelegs sweep back as the hind legs gather beneath the body.
  const kneeX=side*(11*stride+5)
  const kneeY=14-5*stride*stride
  const hoofX=side*(24*stride+3)
  const hoofY=grounded?22-8*stride*stride+8*side*lift:12
  c.save()
  c.translate(side*19,4)
  poly(color,-7,-5,7,-5,kneeX+4,kneeY+2,kneeX-4,kneeY+2)
  poly(color,kneeX-4,kneeY-2,kneeX+4,kneeY-2,hoofX+3,hoofY,hoofX-3,hoofY)
  poly(mint,hoofX-3,hoofY-1,hoofX+3,hoofY-1,hoofX+6,hoofY+4,hoofX-3,hoofY+4)
  c.restore()
 }
 poly('#fafaff',-33,1,-24,-13,9,-11,28,-35,39,-24,25,5,11,12,-21,9)
 poly('#a3aff0',-28,1,7,6,26,-9,16,10,-16,11)
 poly(pink,31,-34,11,-36,-17,-21,4,-22,-9,-14,12,-16)
 poly(mint,36,-32,67,-54,44,-26)
 poly('white',29,-26,24,-46,36,-36,45,-32,59,-16,53,-10,34,-18)
 poly('#15183c',33,-29,46,-26,49,-21,38,-22)
 disk(42,-25,2,mint)
 c.restore()
}
function drawCrystals(lane){
  for(const rock of lane.rocks){
   c.save()
   c.translate(rock-lane.x,0);c.shadowColor=pink
   poly(pink,-25,-22,-6,-76,24,-32,14,0,-15,0)
   c.shadowBlur=0
   poly('#ffdaef',-25,-22,-6,-76,-8,-32)
   poly('#bb266c',-8,-32,24,-32,14,0)
   poly('#f34384',-15,0,-8,-32,14,0)
   c.restore()
  }
}
function draw(){
 const w=innerWidth,h=innerHeight,z=Math.min(h/540,w/615)
 sky(w,h,z)
 c.save();c.translate(w*.225,h*.68);c.scale(z,z)
 // Keep the unicorn visible at the peak of a double jump.
 c.translate(0,Math.max(0,145-y-h*.68/z))
 for(const a of islands){
  const x=a.x-distance,l=a.end-a.x
  if(x>w/z||x+l<-w/z)continue
  c.save();c.translate(x,a.h)
  poly('#10112e',0,0,l,0,l,70,l*.57,230,18,104)
  for(let i=0;i<l-32;i+=32){
   poly(i%64?'#20204a':'#171838',i,3,i+32,3,i+18,50+noise(i+x+distance)*80)
   poly('#387784',i,2,i+30,2,i+8,8+noise(i)*16)
  }
  c.shadowBlur=14;c.shadowColor=mint;c.fillStyle=mint;c.fillRect(0,-2,l,5)
  if(a.wide){
   for(const tip of [l-46,l-22]){
    poly(mint,tip-16,-18,tip,-34,tip+16,-18,tip+8,-18,tip,-26,tip-8,-18)
   }
  }
  drawCrystals(a)
  if(a.upper){
   const deck=a.upper, width=deck.end-deck.x
   c.translate(deck.x-a.x,deck.h-a.h)
   c.shadowBlur=0
   poly('#27214f',0,0,width,0,width-24,18,24,18)
   for(let i=18;i<width-30;i+=36)
    poly('#63559e',i,3,i+24,3,i+12,14)
   c.shadowBlur=14;c.shadowColor='#cab1ff';c.fillStyle='#cab1ff'
   c.fillRect(0,-2,width,5)
   drawCrystals(deck)
  }
  c.restore()
 }
 for(const s of shards)poly(pink,s.x-distance,s.y,s.x-distance+8,s.y-9,s.x-distance+5,s.y+6)
 horse(distance/19)
 c.restore()
}
let last=0
function frame(now){
 let dt=Math.min(.06,(now-last)/1000);last=now
 while(dt>0){step(Math.min(dt,1/120));dt-=1/120}
 draw()
 requestAnimationFrame(frame)
}
function resize(){
 const d=Math.min(devicePixelRatio,2)
 canvas.width=innerWidth*d;canvas.height=innerHeight*d;c.scale(d,d)
}
onresize=resize
resize();reset();requestAnimationFrame(frame)
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault()
 const b=$('#install')
 b.hidden=false
 b.onclick=()=>{b.hidden=true;e.prompt()}
})
