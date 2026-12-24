function oval(x,y,a,b,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill()
}
function poly(c,...pts){
 ctx.fillStyle=c;ctx.beginPath()
 for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1])
 ctx.closePath();ctx.fill()
}
function label(t,x,y,size){
 ctx.font="bold "+size+"px system-ui";ctx.textAlign="center"
 ctx.strokeStyle="#042444";ctx.lineWidth=4;ctx.lineJoin="round"
 ctx.strokeText(t,x,y);ctx.fillStyle="#fff7dc";ctx.fillText(t,x,y)
}

const ocean=$("ocean"),ctx=ocean.getContext("2d")
const islands=[[-185,-230],[140,-305],[305,75],...maps.map((_,i)=>[Math.cos(i*Math.PI/5)*660,Math.sin(i*Math.PI/5)*660])].map(([x,y],i)=>({x,y,i}))
const keys=new Set()
const beach=new Image(),sea=new Image()
beach.src="beach.png";sea.src="sea.png"
const wreckView=new Image()
wreckView.src="../maps/cursed-ship.jpg"
let walker=null,castTime=0
function onFoot(active){
 $("shipBar").hidden=true
 castView=null
 walker=active?{x:.5,y:.73,steps:0,angle:0,pitch:s.place===cursedShip ? .26:0}:null
 keys.clear()
 $("chartKey").hidden=$("searchSand").hidden=true
 $("services").hidden=!active
 $("troll").hidden=active
 $("port").textContent=active?"F · Board":"F · Exit"
 $("port").disabled=!active
 for(const b of document.querySelectorAll("[data-key]")){
  if(b.dataset.key==="a")b.textContent="A ↶"
  if(b.dataset.key==="d")b.textContent="D ↷"
 }
}
let boat,w,h,previous,trip,shakes=0,twitch=0,near
function resize(){
 w=innerWidth;h=innerHeight
 const d=Math.min(2,devicePixelRatio)
 ocean.width=w*d;ocean.height=h*d;ctx.setTransform(d,0,0,d,0,0)
 ctx.imageSmoothingQuality="high"
}
window.addEventListener("resize",resize)
function launch(from){
 cancelAnimationFrame(trip)
 play(true);onFoot(false)
 const p=islands[from],next=islands[(from+1)%islands.length]
 boat={x:p?p.x:0,y:p?p.y+78:0,a:0,v:0,turn:0,bank:0}
 boat.a=Math.atan2(next.y-boat.y,next.x-boat.x)
 ocean.hidden=false;document.body.classList.add("aboard")
 resize();ocean.focus();keys.clear()
 near=null;$("port").disabled=true
 say("Sail with WASD. Red dots are pirates. B boards within 45 m.")
 previous=performance.now();trip=requestAnimationFrame(sail)
}
$("start").onclick=()=>{
 if(s.boat===submarineId)s.boat=0
 launch(-1)
 say("At the helm · W/S sail · A/D steer · F lands near an island")
}
$("troll").onclick=()=>{
 if(mode||walker||ocean.hidden)return
 trolling=true
 boat.trollDistance=0
 $("action").click()
}
$("island").onclick=()=>{launch(s.place);onFoot(true);say(s.place===cursedShip?"F boards your boat at the bow.":"W/S walk · A/D turn · F boards at the pier.")}
function requestExit(){
 keys.clear()
 if(window.confirm("Leave the game and return to the start screen?"))leave()
}
function leave(i){
 shipDefense.reset()
 cancelAnimationFrame(trip);keys.clear();ocean.hidden=true
 document.body.classList.remove("aboard")
 if(i!=null)s.place=i
 play(i!=null)
 if(i!=null)say("Docked at "+ports[i]+". Sell your catch or set sail.")
}
if(parent!==window){
 $("collectionButton").hidden=true
 window.addEventListener("message",event=>{
  if(event.source!==parent)return
  if(event.data?.type==="fish-guide"){
   const {place,boat,hook,bait,level}=s
   parent.postMessage({type:"fish-guide",place,boat,hook,bait,level},"*")
   return
  }
  if(event.data?.type==="fish-market"){
   if($("market").open)return
   keys.clear()
   if(mode)change("","Fishing stopped to visit the fish market.")
   $("sell").click()
   return
  }
  if(event.data?.type==="equipment"){
   if(shipDefense.active)return
   if(mode)change("","Fishing stopped to change equipment.")
   keys.clear()
   $("category").value="boat"
   shop()
   if(!$("store").open)$("store").showModal()
   return
  }
  if(event.data?.type!=="ficsh-leave")return
  for(const dialog of document.querySelectorAll("dialog[open]"))dialog.close()
  leave()
 })
}
$("services").onclick=()=>{if(walker&&!mode)leave(s.place)}
$("port").onclick=()=>{
 if(mode)return
 if(walker){
  if($("port").disabled)return
  const p=islands[s.place]
  boat.a=Math.atan2(boat.y-p.y,boat.x-p.x)
  onFoot(false);say("Back aboard. W drives forward. Z casts.")
 }else if(near!=null){
  boat.v=0;s.place=near;onFoot(true);draw()
  say("W/S walk · A/D turn · Drag to look · B shop · F board")
 }
}
$("shake").onclick=()=>{
 if(mode==="waiting"){twitch=performance.now();clearTimeout(timer);timer=setTimeout(hookFish,350);return}
 if(mode!=="cast")return
 twitch=performance.now()
 if(shakes++<3){
  left-=3;width+=6
  $("zone").style.cssText="left:"+left+"%;width:"+width+"%"
 }
 say("Something hooked! Press E in green."+(shakes<3?" Q widens the zone.":""))
}
const keyName=e=>({ArrowUp:"w",ArrowDown:"s",ArrowLeft:"a",ArrowRight:"d"}[e.key]||e.key.toLowerCase())
window.addEventListener("keydown",e=>{
 if(shipDefense.player||panel.hidden||document.querySelector("dialog[open]")||mode==="dive")return
 const k=keyName(e)
 if(!ocean.hidden&&["w","a","s","d"].includes(k)){e.preventDefault();keys.add(k);return}
 if(k==="e"&&!mode&&walker&&!ocean.hidden&&s.place!==cursedShip){if(!e.repeat)islandHunt.search();return}
 if(!["q","e","z"," ","f","b","escape"].includes(k))return
 if(k===" "&&ocean.hidden&&e.target.tagName==="BUTTON")return
 e.preventDefault()
 if(e.repeat)return
 if(k==="q"&&(mode==="cast"||mode==="waiting"))$("shake").click()
 if((k==="e"&&mode==="cast")||((k==="z"||k===" ")&&!mode))$("action").click()
 if(!ocean.hidden&&k==="b"&&walker)$("services").click()
 if(!ocean.hidden&&k==="f")$("port").click()
 if(!ocean.hidden&&k==="escape")requestExit()
})
window.addEventListener("keyup",e=>keys.delete(keyName(e)))
window.addEventListener("blur",()=>keys.clear())
for(const b of document.querySelectorAll("[data-key]")){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)}
 b.onlostpointercapture=()=>keys.delete(b.dataset.key)
}
const dist=p=>Math.hypot(p.x-boat.x,p.y-boat.y)
function sail(now){
 const dt=Math.min(.05,(now-previous)/1000);previous=now
 const b=boat
 if(lifting&&keys.size)lifting.reveal()
 if($("market").open||$("adminLock")?.open||$("adminPanel")?.open){trip=requestAnimationFrame(sail);return}
 shipDefense.tick(dt)
 if(mode==="dive"||$("store").open){trip=requestAnimationFrame(sail);return}
 if(walker){walk(now,dt);trip=requestAnimationFrame(sail);return}
 const stopped=shipDefense.player||$("shipChest").open||mode&&!trolling
 b.turn=stopped?0:keys.has("d")-keys.has("a")
 // Steer along the shoreline before the collision boundary stops the boat.
 if(trolling&&!stopped&&!b.turn&&!keys.has("s")){
  const shore=islands.find(p=>dist(p)<92)
  if(shore){
   const heading=Math.atan2(shore.y-b.y,shore.x-b.x)-b.a
   const bearing=Math.atan2(Math.sin(heading),Math.cos(heading))
   if(Math.abs(bearing)<Math.PI/2)b.turn=bearing>0?-1:1
  }
 }
 b.bank+=(b.turn-b.bank)*(1-Math.exp(-5*dt))
 b.a+=b.turn*dt*1.5
 const throttle=keys.has("w")||keys.has("s")
  ?keys.has("w")-.6*keys.has("s")
  :trolling?0.35:0
 const speed=stopped?0:throttle*(38+10*s.boat)
 b.v+=(speed-b.v)*(1-Math.exp(-dt*4))
 if(stopped)b.v=0
 const oldX=b.x,oldY=b.y
 b.x+=Math.cos(b.a)*b.v*dt;b.y+=Math.sin(b.a)*b.v*dt
 const sorted=[...islands].sort((a,b)=>dist(a)-dist(b)),p=sorted[0]
 if(dist(p)<58){
  const angle=Math.atan2(b.y-p.y,b.x-p.x)
  b.x=p.x+58*Math.cos(angle);b.y=p.y+58*Math.sin(angle);b.v=0
 }
 near=dist(p)<95?p.i:null
 if(trolling)b.trollDistance+=Math.hypot(b.x-oldX,b.y-oldY)
 if(!stopped)s.place=p.i
 $("port").disabled=near==null||!!mode
 render(now,sorted)
 trip=requestAnimationFrame(sail)
}
function line(color,size,...points){
 ctx.strokeStyle=color;ctx.lineWidth=size;ctx.beginPath()
 for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
 ctx.stroke()
}
// Eight real minutes per day, starting just before sunrise.
let dayStart
function drawSea(now,horizon,heading){
 if(dayStart===undefined)dayStart=now
 const hours=(5.5+(now-dayStart)/20000)%24
 const phase=(hours-6)*Math.PI/12
 const altitude=Math.sin(phase)
 const clamp=x=>Math.max(0,Math.min(1,x))
 const daylight=clamp((altitude+.18)*2.7)
 const twilight=clamp(1-Math.abs(altitude)*3.5)
 function color(night,day,dusk){
  const rgb=day.map((v,i)=>Math.round((night[i]+(v-night[i])*daylight)*(1-twilight)+dusk[i]*twilight))
  return 'rgb('+rgb.join(',')+')'
 }
 const sky=ctx.createLinearGradient(0,0,0,horizon)
 sky.addColorStop(0,color([5,12,38],[26,120,202],[58,49,115]))
 sky.addColorStop(.72,color([19,37,77],[125,203,245],[242,126,103]))
 sky.addColorStop(1,color([41,65,99],[217,240,255],[255,201,103]))
 ctx.fillStyle=sky
 ctx.fillRect(0,0,w,horizon+1)
 const drift=Math.sin(heading)
 ctx.save()
 if(sea.naturalWidth){
  // Sample only the left side to exclude the photograph's fixed sun and reflection.
  const sw=sea.naturalWidth,sh=sea.naturalHeight
  const left=-w*.12*(1+drift)
  ctx.globalAlpha=.16+.24*twilight
  ctx.drawImage(sea,0,0,sw*.64,sh*.37,left,0,w*1.25,horizon)
  ctx.globalAlpha=1
  ctx.drawImage(sea,0,sh*.39,sw*.64,sh*.61,left,horizon,w*1.25,h-horizon)
 }
 ctx.globalAlpha=.32+.5*(1-daylight)
 ctx.fillStyle=color([4,16,45],[0,128,162],[133,64,53])
 ctx.fillRect(0,horizon,w,h-horizon)
 ctx.beginPath();ctx.rect(0,0,w,horizon);ctx.clip()
 ctx.globalAlpha=(1-daylight)*(1-twilight)
 if(ctx.globalAlpha>0){
  for(let i=0;i<110;i++)oval((i*137.47-drift*90+w)%w,(i*73.3)%(horizon*.93),1,1,'#e7f6ff')
 }
 const moon=altitude<-.14
 const visibility=moon?clamp((-altitude-.14)*8):clamp((altitude+.14)*12)
 const x=w*(.5-.37*Math.cos(phase)*(moon?-1:1)-.07*drift)
 const y=horizon*(1-.78*(moon?-altitude:altitude))
 const r=Math.max(7,Math.min(w,h)*.026)
 const light=moon?'#d7ebff':'#fff5bc'
 const glow=ctx.createRadialGradient(x,y,r,x,y,r*7)
 glow.addColorStop(0,moon?'#abdcff88':'#ffdf89ef')
 glow.addColorStop(1,moon?'#abdcff00':'#ffdf8900')
 ctx.globalAlpha=visibility
 ctx.fillStyle=glow;ctx.fillRect(x-7*r,y-7*r,14*r,14*r)
 oval(x,y,r,r,light)
 ctx.restore()
 ctx.save()
 ctx.fillStyle=light
 for(let i=0;i<110;i++){
  const depth=i/110
  const width=r*(.3+depth*2.8)
  ctx.globalAlpha=(1-depth)*(.27+.2*Math.sin(i*51+now*.003))*visibility*(moon?1:clamp(1+altitude*10))
  ctx.fillRect(x+width*(Math.sin(i*37+now*.001)-.5),horizon+depth*depth*(h-horizon),width,1+depth)
 }
 ctx.restore()
 return {horizon,hours,daylight,twilight,shade:(1-daylight)*.29}
}
function finishLight(light,cockpit=false){
 ctx.fillStyle='rgba(2,10,38,'+light.shade+')'
 ctx.fillRect(0,0,w,h)
 if(cockpit)subCockpit(ctx,w,h,0,Math.abs(boat.v)*3.6)
 const minutes=Math.floor(light.hours*60)
 label(String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0'),w-100,82,14)
}
// Keep the helm visible on devices without WebGL.
const woodenBow=new Image(),steeringWheel=new Image()
woodenBow.src="boat1.png"
steeringWheel.src="helm.png"
function paintSailingBoat(t){
 ctx.save()
 ctx.translate(w/2,h*(.46+.005*Math.sin(t*2)))
 ctx.rotate(boat.bank*.035)
 const width=Math.max(w*1.12,h*.92)
 if(woodenBow.naturalWidth)ctx.drawImage(woodenBow,-width/2,-h*.066,width,h*.68)
 else poly("#914622",0,0,w*.65,h*.36,w*.65,h*.65,-w*.65,h*.65,-w*.65,h*.36)
 const wheel=Math.min(w*.73,h*.56)
 ctx.translate(0,h*.28)
 ctx.rotate(boat.bank*.29)
 if(steeringWheel.naturalWidth)ctx.drawImage(steeringWheel,-wheel/2,-wheel*.28,wheel,wheel*.56)
 ctx.restore()
}
function render(now,sorted){
 const player=shipDefense.player
 const t=now/1000,b=boat,c=w/2,heading=b.a-(player?.yaw||0)
 const f=player?h/(2*Math.tan(deckFov(w/h)*Math.PI/360)):Math.min(w*.78,h)
 const y=player?h/2+f*Math.tan(player.pitch):.35*h+3*Math.sin(t*2)
 const light=drawSea(now,y,heading)
 const cos=Math.cos(heading),sin=Math.sin(heading)
 // Project wave crests from fixed points on the water into the helm view.
 for(let i=0;i<700;i++){
  const dx=((i*31.217-b.x)%180+270)%180-90,dy=((i*53.789-b.y)%180+270)%180-90
  const z=dx*cos+dy*sin
  if(z<3)continue
  const k=f/z
  oval(c+(dy*cos-dx*sin)*k,y+(2.6+.18*Math.sin(t*3+i))*k,.64*k,.045*k,"#ccffff28")
 }
 for(const p of [...sorted].reverse()){
  const a=Math.atan2(p.y-b.y,p.x-b.x)-heading,d=dist(p)
  const angle=Math.atan2(Math.sin(a),Math.cos(a))
  const x=c+f*Math.tan(angle),k=f/d
  // Enlarge distant shorelines gradually, keeping the pier scale intact up close.
  const wreck=p.i===cursedShip
  const width=wreck?Math.min(51*k,.55*h,.88*w):88*k*(1+.55*Math.min(1,Math.max(0,(d-105)/250)))
  if(Math.cos(angle)>0&&Math.abs(x-c)<c+width/2){
   const shore=y+3*f/(d-35)+(wreck?width*.018:0)
   const coast=coasts[p.i],height=width*coast.naturalHeight/(coast.naturalWidth||1)
   ctx.save()
   ctx.globalAlpha=Math.max(.88,1-Math.max(0,d-280)/6000)
   if(coast.naturalWidth){
    ctx.drawImage(coast,x-width/2,shore-height,width,height)
    ctx.save()
    ctx.translate(x,shore);ctx.scale(1,-.36)
    // Break up the reflection into wind-driven ripples.
    const strip=Math.max(2,height/70)
    for(let j=0;j<height;j+=strip){
     const dy=Math.min(strip,height-j)
     const offset=Math.sin(j*.42+t*2.3)*Math.min(6,width*.012)
     ctx.globalAlpha=.32*(1-j/height)
     ctx.drawImage(coast,0,coast.naturalHeight*(1-(j+dy)/height),coast.naturalWidth,dy*coast.naturalHeight/height,
      -width/2+offset,-j-dy,width,dy)
    }
    ctx.restore()
   }
   ctx.restore()
   if(p.i!==cursedShip&&d<420)drawPier(f,y,3,(u,v)=>[(d-v)*Math.sin(angle)+u*Math.cos(angle),(d-v)*Math.cos(angle)-u*Math.sin(angle)],d>180)
  }
 }
 const cockpit=s.boat===submarineId&&!player
 finishLight(light,cockpit)
 if(s.boat!==submarineId&&!shipDefense.paint(t,light))paintSailingBoat(t)
 if(player)return
 if(trolling)label("Trolling · "+Math.floor(b.trollDistance)+" m",c,55,14)
 const target=sorted[0]
 const arrived=near===target.i
 const bearing=Math.atan2(target.y-b.y,target.x-b.x)-heading
 const angle=Math.atan2(Math.sin(bearing),Math.cos(bearing))
 const turn=Math.abs(angle)<.1?"↑":angle<0?"←":"→"
 const destination=turn+" "+ports[target.i]+" · "+Math.round(dist(target))+" m"+(arrived?" · F Exit":"")
 if(cockpit||localDeveloper){
  ctx.save()
  ctx.font="bold "+(w<540?13:16)+"px system-ui"
  ctx.textAlign="center";ctx.textBaseline="middle"
  // Keep the instrument panel clear of the music and settings buttons.
  const left=localDeveloper?(w<=680?132:224):120,right=w-12
  const width=Math.min(right-left,ctx.measureText(destination).width+28)
  const x=Math.max(c,left+width/2)
  if(cockpit){
   ctx.beginPath()
   ctx.roundRect(x-width/2,3,width,29,12)
   ctx.fillStyle="#081e29";ctx.fill()
   ctx.strokeStyle="#78bcb9";ctx.lineWidth=1.5;ctx.stroke()
  }else{
   ctx.strokeStyle="#042444";ctx.lineWidth=4;ctx.lineJoin="round"
   ctx.strokeText(destination,x,22,width-18)
  }
  ctx.fillStyle=cockpit?"#dcfff6":"#fff7dc";ctx.fillText(destination,x,cockpit?18:22,width-18)
  ctx.restore()
 }else label(destination,c,28,w<540?13:16)
 oval(53,86,42,42,"#041932cc")
 for(const p of islands){
  const a=Math.atan2(p.y-b.y,p.x-b.x)-heading
  oval(53+30*Math.sin(a),86-30*Math.cos(a),2,2,"#abefff")
 }
 const gx=53+30*Math.sin(angle),gy=86-30*Math.cos(angle)
 line("#ffd576",2,53,86,gx,gy)
 oval(gx,gy,5,5,"#ffd576")
 poly("#ffd576",53,76,47,92,53,89,59,92)
 if(s.boat!==submarineId)rivals.helm(heading)
 ctx.save();ctx.textBaseline="middle"
 label(Math.round(Math.abs(b.v)*3.6)+" km/h",w-100,54,14)
 ctx.restore()

 if((mode==="cast"||mode==="waiting"||lifting)&&world3D?.paint(now,null,y,f)){
  if(lifting)liftFish(now,world3D.tip.x,world3D.tip.y)
 }else drawRod(now)
}
function drawRod(now){
 const c=w/2,t=now/1000
 if(lifting||mode==="cast"||mode==="waiting"){
  const shake=Math.max(0,1-(now-twitch)/400)*Math.sin(now/30)*32

  const u=Math.min(1,(now-castTime)/690),arc=Math.sin(Math.PI*u)
  const tip=c+w*(.12+.26*(1-u))+shake,top=h*(.24-.14*arc)+shake
  const fx=c+w*.28*(1-u),fy=h*(.49-.31*arc)+shake/4+Math.sin(t*5)*3
  const bend=mode==="cast"?18+7*Math.sin(t*7):0
  const midX=(tip+w*.89)/2-bend,midY=(top+h)/2-38
  for(const [color,size] of [["#161d27",8],["#a48958",2]]){
   ctx.beginPath();ctx.moveTo(w*.89,h);ctx.quadraticCurveTo(midX,midY,tip,top+bend)
   ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke()
  }
  if(lifting)return liftFish(now,tip,top+bend)
  line("#faf5e2",1,tip,top+bend,fx,fy)
  if(u===1){
   ctx.beginPath();ctx.ellipse(fx,fy,10+now%900/22,3+now%900/85,0,0,7)
   ctx.strokeStyle="#ffffff99";ctx.stroke()
  }
  oval(fx,fy,6,9,"#ff5543");oval(fx,fy+3,6,3,"white")
 }
}


const coasts=islands.map(({i})=>{
 const image=new Image()
 image.src="../maps/views/"+i+".png"+(i===cursedShip?"?galleon":"")
 return image
})
const trees=new Image()
trees.src="trees.png"
const terrain=document.createElement("canvas")
terrain.width=terrain.height=1536
const ground=terrain.getContext("2d")
const grove=Array.from({length:21},(_,i)=>({
 x:3+i*4.2,y:9+3*Math.sin(i*7.3),height:8+3*Math.cos(i*4)
}))
let dragX,dragY
ocean.onpointerdown=e=>{
 if(!walker)return
 ocean.setPointerCapture(e.pointerId)
 dragY=e.clientY
 dragX=e.clientX
}
ocean.onpointermove=e=>{
 if(!walker||dragX==null||mode)return
 if(lifting)lifting.reveal()
 walker.pitch=Math.max(-.23,Math.min(.26,(walker.pitch||0)+(e.clientY-dragY)/h))
 walker.angle+=(e.clientX-dragX)*3/w
 dragY=e.clientY
 dragX=e.clientX
}
ocean.onlostpointercapture=()=>{dragX=null}

function shipWidth(z){return 5.4-.018*(z-1)**2}
let castView=null
function walk(now,dt){
 const wreck=s.place===cursedShip
 // A temporary casting camera keeps the walking direction intact.
 const fishing=mode==="waiting"||mode==="cast"||lifting
 if(!fishing)castView=null
 else if(!castView)castView={...walker}
 const p=castView||walker
 if(fishing){
  p.pitch=(p.pitch||0)*Math.exp(-dt*10)
  // Aim the cast out to sea, clearing the pier and beach.
  const target=wreck?(p.x<.5?-Math.PI/2:Math.PI/2):p.y>.59&&Math.abs(p.x-.5)<.02?Math.PI-.85:Math.atan2(p.x-.5,.466-p.y)
  const turn=Math.atan2(Math.sin(target-p.angle),Math.cos(target-p.angle))
  p.angle+=turn*(1-Math.exp(-dt*10))
 }
 if(!mode&&!lifting)p.angle+=(keys.has("d")-keys.has("a"))*dt*1.8
 const sin=Math.sin(p.angle),cos=Math.cos(p.angle)
 const step=mode||lifting?0:(keys.has("w")-keys.has("s"))*dt*5
 const x=p.x+sin*step/90,y=p.y-cos*step/60
 const valid=(a,b)=>{
  const x=a*90-45,z=b*60-28
  if(wreck){
   if(z< -9.15||z>16.5||Math.abs(x)>shipWidth(z)-.42)return false
   if(Math.abs(x)<.65&&Math.abs(Math.abs(z)-6)<.7)return false
   if(Math.abs(x)<1.18&&Math.abs(z+3)<.6)return false
   return !(Math.abs(x)>shipWidth(z)-2.25&&[-6,2,9].some(spot=>Math.abs(z-spot)<1))
  }
  const detailed=world3D?.hasBackdrop(s.place)
  if(!detailed&&z< -4.9){
   if([0,3,10].includes(s.place)&&Math.abs(x)<(s.place===10?7:3.5))return false
   if(s.place===3&&Math.abs(Math.abs(x)-11)<3.5)return false
  }
  if(s.place===2&&Math.hypot(x,z+6)<5.25)return false
  if(!detailed&&s.place===12&&Math.hypot(x,z+7)<2.9)return false
  return (Math.abs(a-.5)<.015&&b>.5&&b<.88)||((b<=35/60||Math.abs(a-.5)>.023)&&Math.hypot((a-.5)/.315,(b-.466)/.184)<1)
 }
 if(valid(x,p.y))p.x=x
 if(valid(p.x,y))p.y=y
 p.steps+=step*2.4
 const pier=wreck?p.y>.69:Math.abs(p.x-.5)<.016&&p.y>.62
 $("port").disabled=!pier
 const eye=1.68+.045*Math.sin(p.steps)+(Math.abs(p.x-.5)<.016?pierHeight(p.y*60):0)
 const horizon=Math.round(h*(.39+(p.pitch||0))),f=Math.min(w*.77,h*.94)
 ctx.fillStyle="#408ba0";ctx.fillRect(0,0,w,h)
 const light=drawSea(now,horizon,p.angle)
 if(wreck){
  ctx.fillStyle="rgba(6,29,46,.62)"
  ctx.fillRect(0,0,w,h)
 }
 const rendered=world3D?.paint(now,p,horizon,f,light)
 if(!rendered&&wreck){
  if(wreckView.naturalWidth){
   const scale=Math.max(w/wreckView.naturalWidth,h/wreckView.naturalHeight)
   const width=scale*wreckView.naturalWidth,height=scale*wreckView.naturalHeight
   ctx.drawImage(wreckView,(w-width)/2,(h-height)/2,width,height)
  }
 }else if(!rendered){
 // Rotate the aerial terrain around the walker, then project each
 // horizontal strip at its distance below the eye-level horizon.
 if(beach.naturalWidth){
  ground.setTransform(1,0,0,1,0,0)
  ground.clearRect(0,0,1536,1536)
  ground.translate(768,768)
  ground.rotate(-p.angle)
  ground.drawImage(beach,-p.x*1080,-p.y*720,1080,720)
  const stride=Math.max(1,Math.floor(h/600))
  for(let row=1;row<h-horizon;row+=stride){
   const depth=eye*f/row
   if(depth>63)continue
   const span=w*depth/f*12
   ctx.drawImage(terrain,768-span/2,768-depth*12,span,Math.max(1,12*depth*stride/(row+stride)),0,horizon+row,w,stride)
  }
 }
 function project(x,y){
  const dx=x-p.x*90,dy=y-p.y*60
  const z=dx*sin-dy*cos
  return {z,x:w/2+(dx*cos+dy*sin)*f/z,y:horizon+eye*f/z}
 }
 if(trees.naturalWidth){
  const sw=trees.naturalWidth/2,sh=trees.naturalHeight
  const plants=grove.map(a=>({...project(a.x,a.y),height:a.height})).sort((a,b)=>b.z-a.z)
  for(const a of plants){
   if(a.z<1)continue
   const height=f*a.height/a.z,width=height*sw/sh
   ctx.drawImage(trees,s.place===1?sw:0,0,sw,sh,a.x-width/2,a.y-height,width,height)
  }
 }
 if(s.place===2){
  ctx.fillStyle="#a4d9ff30";ctx.fillRect(0,0,w,h)
  for(let i=0;i<60;i++)oval((i*71+now*.02)%w,(i*113+now*.04)%h,1.5,1.5,"#ffffffba")
 }
 drawPier(f,horizon,eye,(u,v)=>{
  const dx=45+u-p.x*90,dy=v-p.y*60
  return [dx*cos+dy*sin,dx*sin-dy*cos]
 })
 }
 finishLight(light)
 if(!rendered)drawRod(now)
 else if(lifting)liftFish(now,world3D.tip.x,world3D.tip.y)
 islandHunt.paint(now,p,horizon,f,eye)
 const dx=45-p.x*90,dy=43.8-p.y*60
 const diff=Math.atan2(dx,-dy)-p.angle
 const angle=Math.atan2(Math.sin(diff),Math.cos(diff))
 const arrow=Math.abs(angle)<.16?"↑":angle<0?"←":"→"
 label(ports[s.place]+(wreck?" · On deck":" · On foot"),w/2,27,17)
 label(pier?"F · Board boat":arrow+(wreck?" Bow · ":" Pier · ")+Math.round(Math.hypot(dx,dy))+" m",w/2,53,15)
}


const landingHook=new Image()
landingHook.src="../fish/hook.svg"
// Draw the catch on the same line as the bobber, before showing its details.
function liftFish(now,tipX,tipY){
 const {sheet,cols,rows,col,row,start}=lifting
 const t=Math.max(0,(now-start)/1000)
 const rise=1-Math.pow(1-Math.min(t/.95,1),3)
 const water=h*.49
 const size=Math.min(w*.72,h*.48,390)*(.25+.75*rise)
 const angle=1.05-.86*rise+.14*Math.sin(t*17)
 const x=w/2+Math.sin(t*6)*size*.06
 const y=water-h*.145*rise+Math.sin(t*10)*4
 const mouthX=x-.46*size*Math.cos(angle),mouthY=y-.46*size*Math.sin(angle)
 const tilt=Math.atan2(tipX-mouthX,mouthY-tipY)
 const scale=Math.min(.32,size/930)
 ctx.save()
 ctx.translate(mouthX,mouthY)
 ctx.rotate(tilt)
 if(landingHook.naturalWidth){
  ctx.filter=catalog.hook[s.hook][3]?.filter||"none"
  ctx.drawImage(landingHook,-42*scale,-115*scale,80*scale,130*scale)
 }
 ctx.restore()
 line("#fff8de",1.25,tipX,tipY,mouthX+22*scale*Math.cos(tilt)+115*scale*Math.sin(tilt),mouthY+22*scale*Math.sin(tilt)-115*scale*Math.cos(tilt))
 if(t<.75){
  ctx.save()
  ctx.globalAlpha=1-t/.75
  ctx.beginPath();ctx.ellipse(w/2,water,12+t*130,4+t*26,0,Math.PI*2);ctx.stroke()
  for(let j=0;j<24;j++){
   const dx=Math.sin(j*12.1)*t*190
   const dy=t*(335*t-100-(j%7)*24)
   if(dy<0)oval(w/2+dx,water+dy,2,3,"#d5ffff")
  }
  ctx.restore()
 }
 if(!sheet.naturalWidth)return
 const sw=sheet.naturalWidth/cols,sh=sheet.naturalHeight/rows
 const height=size*sh/sw
 ctx.save()
 ctx.beginPath();ctx.rect(0,0,w,water+rise*h*.18);ctx.clip()
 ctx.translate(x,y);ctx.rotate(angle)
 ctx.shadowColor="#00122b99";ctx.shadowBlur=12;ctx.shadowOffsetY=6
 ctx.drawImage(sheet,col*sw,row*sh,sw,sh,-size/2,-height/2,size,height)
 ctx.restore()
}


// Metres above the beach. Walkers and deck geometry share the same slope.
function pierHeight(z){return Math.max(0,Math.min(1,(z-35)/4))*1.15}
function drawPier(f,horizon,eye,camera,far=false){
 const faces=[]
 function face(color,...vertices){
  const points=vertices.map(([x,z,height])=>{
   const [side,depth]=camera(x,z)
   return [side,depth,eye-height]
  })
  // Clip at the camera so nearby boards and rails never flip behind the player.
  const path=[]
  let depth=0
  for(let j=0;j<points.length;j++){
   const a=points[j],b=points[(j+1)%points.length]
   depth+=a[1]
   if(a[1]>=.08)path.push(a)
   if((a[1]>=.08)!==(b[1]>=.08)){
    const t=(.08-a[1])/(b[1]-a[1])
    path.push([a[0]+(b[0]-a[0])*t,.08,a[2]+(b[2]-a[2])*t])
   }
  }
  if(path.length>=3)faces.push({color,depth:depth/points.length,path})
 }
 function beam(x,a,b,low,high,color){
  face(color,[x,a,low],[x,b,low],[x,b,high],[x,a,high])
 }
 const wood=["#ab7048","#b88054","#996243","#bd895d","#ad754c"]
 const n=far?9:72
 for(let i=0;i<n;i++){
  const a=35+i*18/n,b=a+18/n,A=pierHeight(a),B=pierHeight(b)
  face(wood[i%5],[-1.8,a,A],[1.8,a,A],[1.8,b,B],[-1.8,b,B])
  if(!far){
   const z=b-.014,H=pierHeight(z)+.004
   face("#573323",[-1.8,z,H],[1.8,z,H],[1.8,b,B+.004],[-1.8,b,B+.004])
  }
 }
 for(const side of [-1,1]){
  const x=side*1.68
  for(let z=35;z<=53;z+=3){
   const h=pierHeight(z)+1.04
   for(const d of [-.1,.1]){
    beam(x+d,z-.1,z+.1,-.3,h,d>0?"#835236":"#503223")
    face(d>0?"#70442a":"#ac7749",[x-.1,z+d,-.3],[x+.1,z+d,-.3],[x+.1,z+d,h],[x-.1,z+d,h])
   }
   face("#e8bd84",[x-.1,z-.1,h],[x+.1,z-.1,h],[x+.1,z+.1,h],[x-.1,z+.1,h])
   if(z===53)break
   beam(side*1.77,z,z+3,pierHeight(z)-.32,pierHeight(z),"#553526")
   const rope=t=>pierHeight(z+t)+.88-.2*Math.sin(t*Math.PI/3)
   for(let j=0;j<6;j++){
    const a=j/2,b=a+.5
    face("#e7c28e",[x,z+a,rope(a)],[x,z+b,rope(b)],[x,z+b,rope(b)+.055],[x,z+a,rope(a)+.055])
   }
  }
 }
 face("#633c27",[-1.8,53,.8],[1.8,53,.8],[1.8,53,1.15],[-1.8,53,1.15])
 for(const {color,path} of faces.sort((a,b)=>b.depth-a.depth)){
  ctx.fillStyle=color;ctx.beginPath()
  for(const [x,z,y] of path)ctx.lineTo(w/2+x*f/z,horizon+y*f/z)
  ctx.closePath();ctx.fill()
 }
}

