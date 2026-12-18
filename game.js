const $=s=>document.querySelector(s), canvas=$('canvas'), c=canvas.getContext('2d')
const mint='#74ffe4', pink='#ff80b2'
let mode='ready', best=0, distance, islands, shards, y, vy, grounded, boost, grace, buffer
try{best=Number(localStorage.nightstride)||0}catch{}
$('#record').textContent=best+' m'
let airJump, airDash, dashBonus
let riding, crystals, multiplier=1
const difficulties=[...document.querySelectorAll('#difficulty button')]
function selectSpeed(value){
 multiplier=value
 // Recalculate upcoming gaps if the start screen already has a course.
 if(mode==='ready' && islands){
  islands.length=1
  extend()
 }
 for(const button of difficulties)button.setAttribute('aria-pressed',Number(button.dataset.speed)===value)
 try{localStorage.nightstrideSpeed=String(value)}catch{}
}
for(const button of difficulties)button.onclick=()=>selectSpeed(Number(button.dataset.speed))
try{
 const saved=Number(localStorage.nightstrideSpeed)
 if(difficulties.some(b=>Number(b.dataset.speed)===saved))multiplier=saved
}catch{}
selectSpeed(multiplier)
// Keep scenery and terrain anchored to the same stretch of world.
const regionLength=6000
let origin
function region(pos){
 return (origin+Math.max(0,Math.floor(pos/regionLength)))%4
}
function profile(x,end,split){
 const scene=region((x+end)/2)
 const spacing=[225,280,200,165][scene]
 const count=Math.max(2,Math.round((end-x-160)/spacing))
 const sign=Math.random()<.5?1:-1
 const heights=[0]
 for(let i=1;i<count;i++){
  heights.push(sign*(-1)**i*(split?7+Math.random()*3:[24,15,12,10][scene]+Math.random()*[11,14,7,9][scene]))
 }
 heights.push(0)
 return {scene,start:x+80,span:(end-x-160)/count,heights}
}
function surface(lane,pos){
 const {start,span,heights}=lane.curve
 const u=(pos-start)/span
 if(u<=0 || u>=heights.length-1)return lane.h
 const i=Math.floor(u), f=u-i
 // Faceted ridges, rolling hills, factory ramps and ocean swells.
 const scene=lane.curve.scene
 let t=(1-Math.cos(Math.PI*f))/2
 if(scene===0)t=.7*f+.3*t
 if(scene===2)t=Math.max(0,Math.min(1,(f-.22)/.56))
 return lane.h+heights[i]+(heights[i+1]-heights[i])*t
}
function reset(){
 origin=Math.floor(Math.random()*4)
 crystals=0
 $('#crystals').textContent='0'
 $('#meters').textContent='0 m'
 distance=y=vy=boost=buffer=dashBonus=0
 grounded=airJump=airDash=true
 grace=.09
 islands=[{x:-500,end:400,h:0,rocks:[],index:0}]
 riding=islands[0]
 riding.curve=profile(-500,400,false)
 y=surface(riding,0)
 shards=[]
 extend()
}
function speedAt(d,dashing=false){
 // Approach a playable top speed gradually, including on long runs.
 return (345+175*d/(d+10000)+dashBonus+(dashing?245:0))*multiplier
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
  const curve=profile(x,end,split)
  if(upper)upper.curve=curve
  islands.push({index,x,end,h,rocks,upper,curve})
 }
}
function state(next){
 mode=next
 $('#difficulty').hidden=mode==='paused'||mode==='run'
 $('main').hidden=mode==='run'
 $('#pause').hidden=mode!=='run'
 if(mode==='dead'||mode==='paused'){
  $('h1').textContent=mode==='dead'?'RUN OVER':'PAUSED'
  $('p').textContent=Math.floor(distance/10)+' m · '+crystals+' shattered · '+multiplier+'× speed'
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
 if((key==='Space'||key==='Enter') && document.activeElement.closest('#difficulty') && !$('#difficulty').hidden)return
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
  if(Math.abs(rock-distance)>=39 || y<=surface(lane,rock)-66) continue
  if(boost<=0)return true
  for(let j=0;j<24;j++)shards.push({x:rock,y:surface(lane,rock)-38,vx:Math.random()*480-120,vy:-Math.random()*420,t:.56})
  lane.rocks.splice(i,1)
  $('#crystals').textContent=String(++crystals)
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
 const previousX=distance, support=grounded && vy===0 ? riding : null
 riding=null
 distance+=speedAt(distance,boost>0)*dt
 const previous=y
 vy+=1450*dt
 y+=vy*dt
 grounded=false
 extend()
 for(const a of islands){
  if(distance+13<a.x||distance-13>a.end)continue
  // The upper deck only catches descending feet. Running beneath it is safe.
  const deck=a.upper
  const above=deck && previous<=surface(deck,previousX)
  const onDeck=deck && distance+13>=deck.x && distance-13<=deck.end &&
    (support===deck || (above && vy>=0 && y>=surface(deck,distance)))
  const lane=onDeck ? deck : a
  const floor=surface(lane,distance)
  if(support===lane || (previous<=surface(lane,previousX) && y>=floor)){
   riding=lane
   y=floor;vy=0;grounded=airJump=airDash=true;grace=.09
  }else if(y>floor+3)return die()
  if(hitCrystals(a) || (above && hitCrystals(deck)))return die()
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
// A single sky changes light as the runner approaches a new horizon.
const palettes=[
 ['#070a20','#21194c','#674085','#f88999','#241944','#ffb39e','#ff718f'],
 ['#040f24','#0b3049','#167274','#92e6a3','#092439','#dcffba','#68ffe1'],
 ['#100e29','#39204c','#a03d60','#ffac62','#361c42','#ffdf91','#ff7352'],
 ['#070b29','#182263','#5649ab','#f397de','#191858','#b5deff','#b98aff']
]
function sky(w,h,z){
 const ctx=c
 const a=region(distance-1100),b=region(distance+1100)
 const u=((distance+1100)%regionLength)/2200
 const f=a===b?0:u*u*(3-2*u)
 const colors=palettes[a].map((v,i)=>{
  if(!f)return v
  const channels=[1,3,5].map(j=>{
   const from=parseInt(v.slice(j,j+2),16),to=parseInt(palettes[b][i].slice(j,j+2),16)
   return Math.round(from+(to-from)*f)
  })
  return 'rgb('+channels.join(',')+')'
 })
 function shape(color,...pts){
  ctx.fillStyle=color;ctx.beginPath()
  for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1])
  ctx.fill()
 }
 function circle(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
 }
 const g=ctx.createLinearGradient(0,0,0,h*.8)
 colors.slice(0,5).forEach((v,i)=>g.addColorStop(i/4,v))
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
 for(let i=0;i<170;i++){
  const x=noise(i)*w,b=noise(i+240)*h*.52
  circle(x,b,i%7?.85:1.55,'#ffffffaa')
  if(i%19===0)shape('white',x-4,b,x,b-1,x+4,b,x,b+1)
 }
 ctx.save()
 ctx.translate(w*.81,h*.385)
 const r=Math.min(w*.135,h*.166)
 ctx.shadowColor=colors[6];ctx.shadowBlur=50
 circle(0,0,r,colors[5])
 ctx.shadowBlur=0
 const ring=(a===3?1-f:0)+(b===3?f:0)
 if(ring>0){
  ctx.strokeStyle='#ffe0ffbb';ctx.lineWidth=r*.09*ring
  ctx.beginPath();ctx.ellipse(0,0,r*(1+.65*ring),r*.24,-.35,0,Math.PI*2);ctx.stroke()
 }
 ctx.clip()
 const stripes=(a%2===0?1-f:0)+(b%2===0?f:0)
 for(let i=0;i<7;i++){
  ctx.fillStyle=colors[6];ctx.fillRect(-r,r*(i*.15-.02),r*2,r*(.025+i*.015)*stripes)
 }
 ctx.restore()
 // Water lies behind the shoreline, revealed by gaps in the land.
 {
  const water=ctx.createLinearGradient(0,h*.53,0,h)
  water.addColorStop(0,colors[2]);water.addColorStop(.4,'#212561');water.addColorStop(1,'#080e28')
  ctx.fillStyle=water;ctx.fillRect(0,h*.53,w,h*.47)
  for(let i=0;i<190;i++){
   const depth=noise(i+48), size=h*(.01+.08*depth)
   const x=(noise(i)*(w+size)-distance*z*(.015+.11*depth)%(w+size)+w+size)%(w+size)-size
   ctx.fillStyle=Math.abs(x-w*.81)<r*(.45+depth)?'#ffcaf2bc':'#b1ceff44'
   ctx.fillRect(x,h*(.53+.47*depth),size,1+depth*2)
  }
 }
 // Objects scroll past individually. Stagger the treeline, roofs and
 // shoreline across depth layers so neighboring regions interlock.
 for(let k=0;k<3;k++){
  const rate=.2+k*.14, stride=205-k*22
  const scale=z*rate, anchor=w*.225
  const first=Math.floor((distance-anchor/scale)/stride)-5
  const last=Math.ceil((distance+(w-anchor)/scale)/stride)+5
  for(let i=first;i<=last;i++){
   const world=i*stride
   const scene=region(world+(1-k)*270+(noise(i+31*k)-.5)*230)
   const size=stride*scale
   const x=anchor+(world-distance)*scale,b=h*(.55+k*.08-noise(i+k*71)*.14)
   if(scene===3){
    if(k===1 && i%5===0){
     const base=h*(.55+.05*noise(i)),s=Math.min(h*.09,size)*(.5+.5*noise(i+2))
     shape('#33216a',x-s,base,x+s*.65,base,x+s*.4,base+s*.2,x-s*.7,base+s*.2)
     shape('#d9bcff',x,base-s*1.6,x,base-2,x-s*.76,base-2)
     shape('#7151a8',x+3,base-s,x+s*.51,base-2,x+3,base-2)
    }
   }else if(scene===1){
    const color=['#216064','#153f50','#091c34'][k]
    const top=b-h*(.05+.14*noise(i+41))
    ctx.fillStyle=color;ctx.fillRect(x-size*.055,top,size*.11,h)
    for(let j=0;j<5;j++){
     const base=top+h*(.12+j*.056),radius=size*(.46+.16*j)
     shape(color,x-radius,base,x,base-h*.13,x+radius,base,x,base-h*.02)
    }
    ctx.fillRect(x,top+h*.37,size+1,h)
    if(k===2)circle(x+size*.22,b,1.8,'#ceff96')
   }else if(scene===2){
    const color=['#723455','#46274b','#1d1936'][k]
    ctx.fillStyle=color;ctx.fillRect(x,b,size+1,h*.24)
    // Sloping breakwaters extend past the last factory into the bay.
    shape(color,x,b+h*.15,x+size,b+h*.15,x+size*2.7,h,x-size*1.6,h)
    if(i%3===0){
     ctx.fillRect(x+size*.2,b-h*.15,size*.18,h*.16)
     ctx.fillRect(x+size*.55,b-h*.1,size*.18,h*.11)
     circle(x+size*.29,b-h*.15,2,'#ff836b')
     for(let j=0;j<5;j++)circle(x+size*(.3+j*.13),b-h*(.19+j*.022),size*(.1+j*.043),'#ffbdab20')
    }else shape(color,x,b+1,x+size,b-h*.054,x+size,b+1)
    ctx.fillStyle='#ffb47488'
    for(let j=0;j<12;j++)if(noise(i*12+j)>.45)
     ctx.fillRect(x+size*(.1+j%4*.22),b+size*(.14+.2*Math.floor(j/4)),size*.12,size*.06)
   }else{
    if(i%2!==0 && region(world-stride)===0 && region(world+stride)===0)continue
    const radius=size*2.35
    shape(['#59356e','#34265b','#171637'][k],x-radius*1.6,h,x-radius,b+h*.23,x,b,x+radius,b+h*.23,x+radius*1.6,h)
    shape(['#754579','#453063','#212044'][k],x,b,x+radius,b+h*.23,x+radius*.24,b+h*.1)
   }
  }
 }
}
function horse(t){
 // Extended suspension, foreleg landing, collection, then hind-leg push.
 const reach=Math.cos(t)
 c.save()
 c.translate(0,y-38-(grounded?4*reach+2:0))
 if(riding){
  const slope=(surface(riding,distance+6)-surface(riding,distance-6))/12
  c.rotate(Math.atan(slope)+.10*Math.sin(t))
 }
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
   c.translate(rock-lane.x,surface(lane,rock)-lane.h);c.shadowColor=pink
   poly(pink,-25,-22,-6,-76,24,-32,14,10,-15,10)
   c.shadowBlur=0
   poly('#ffdaef',-25,-22,-6,-76,-8,-32)
   poly('#bb266c',-8,-32,24,-32,14,10)
   poly('#f34384',-15,10,-8,-32,14,10)
   c.restore()
  }
}
function drawRibbon(lane,upper){
 // The solid terrain and its luminous rim mask the crystal bases.
 drawCrystals(lane)
 const scene=lane.curve.scene
 const width=lane.end-lane.x, n=Math.ceil(width/8)
 const edge=new Path2D(), body=new Path2D()
 const height=x=>surface(lane,lane.x+x)-lane.h
 for(let i=0;i<=n;i++){
  const x=i*width/n
  edge.lineTo(x,height(x))
  body.lineTo(x,height(x))
 }
 for(let i=n;i>=0;i--){
  const x=i*width/n
  const taper=Math.min(1,x/120,(width-x)/120)
  let depth=18
  if(!upper){
   if(scene===0)depth=44+taper*(52+82*Math.abs((x/80)%2-1))
   if(scene===1)depth=32+taper*(70+33*Math.sin(x/56)+20*Math.sin(x/23))
   if(scene===2)depth=54+24*Math.floor(noise(Math.floor(x/96))*4)
   if(scene===3)depth=32+taper*(37+18*Math.cos(x/27))
  }
  body.lineTo(x,height(x)+depth)
 }
 body.closePath()
 c.save()
 c.fillStyle=upper?'#27214f':['#10112e','#08252e','#211c34','#151740'][scene]
 c.fill(body)
 c.save()
 c.clip(body)
 for(let i=0;i<width;i+=32){
  const b=height(i)
  if(upper || scene===0){
   poly(upper?'#63559e':'#20204a',i,b,i+32,height(i+32),i+14,b+(upper?17:60+noise(i)*95))
   if(!upper)poly('#387784',i,b,i+32,height(i+32),i+9,b+10+noise(i)*15)
  }else if(scene===1){
   poly('#155145',i,b,i+32,height(i+32),i+13,b+22+noise(i)*46)
   poly('#34856b',i,b,i+25,height(i+25),i+9,b+9+noise(i)*13)
  }else if(scene===2){
   c.fillStyle='#41304a';c.fillRect(i,b+9,29,25)
   poly('#b06a52',i,b+31,i+16,b+11,i+24,b+11,i+8,b+31)
   disk(i+14,b+46,2,'#ffb775')
  }else{
   c.fillStyle='#26457c';c.fillRect(i,b-10,33,45)
   disk(i+14,b+16,4,'#5295ae')
   disk(i+23,b+25,2,'#7fdaec')
  }
 }
 c.restore()
 const color=upper?'#cab1ff':[mint,'#a8ff98','#ffc16d','#81deff'][scene]
 if(!upper && scene===1){
  for(let x=45;x<width-30;x+=75){
   const b=height(x),bottom=b+105+noise(x)*69
   c.beginPath();c.moveTo(x,b+40);c.quadraticCurveTo(x-22,b+92,x,bottom)
   c.strokeStyle='#216659';c.lineWidth=3;c.stroke()
   poly('#419878',x,bottom,x+4,bottom-12,x+16,bottom-18,x+11,bottom-6)
  }
 }
 if(!upper && (scene===0 || scene===3)){
  // Roll each glowing lip into a spiral under the running surface.
  for(const side of [1,-1]){
   const x=side===1?0:width
   edge.moveTo(x,0)
   edge.bezierCurveTo(x-25*side,0,x-23*side,42,x+4*side,42)
   edge.bezierCurveTo(x+31*side,42,x+25*side,10,x+8*side,17)
   edge.bezierCurveTo(x+1*side,20,x+4*side,29,x+11*side,28)
  }
 }
 c.shadowBlur=14;c.shadowColor=color;c.strokeStyle=color
 c.lineWidth=5;c.lineCap='round';c.stroke(edge)
 c.restore()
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
  drawRibbon(a,false)
  if(a.wide){
   for(const tip of [l-46,l-22]){
    poly(mint,tip-16,-18,tip,-34,tip+16,-18,tip+8,-18,tip,-26,tip-8,-18)
   }
  }
  if(a.upper){
   const deck=a.upper
   c.translate(deck.x-a.x,deck.h-a.h)
   drawRibbon(deck,true)
  }
  c.restore()
 }
 for(const s of shards)poly(pink,s.x-distance,s.y,s.x-distance+8,s.y-9,s.x-distance+5,s.y+6)
 horse(distance/19)
 c.restore()
}
let last=0
function frame(now){
 // Gravity, jump timing and dash duration always use real seconds.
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
