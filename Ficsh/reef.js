let sound, song, beat=0, musicOn=true, endDive=()=>{}
function playMusic(active){
 clearInterval(song)
 if(!active||!musicOn||!window.AudioContext)return
 sound??=new AudioContext()
 sound.resume()
 function note(pitch,length,volume){
  const wave=sound.createOscillator(),gain=sound.createGain(),t=sound.currentTime
  wave.frequency.value=220*2**(pitch/12)
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(volume,t+.05)
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  wave.connect(gain).connect(sound.destination)
  wave.start(t);wave.stop(t+length)
 }
 function pulse(){
  const root=[0,-5,-8,-3][beat>>3]
  if(beat%4===0)note(root-12,2,.065)
  if(beat%8!==7)note(root+[12,19,24,19,15,22,19][beat%8],1.3,mode==="dive"?.026:.045)
  beat=(beat+1)%32
 }
 pulse();song=setInterval(pulse,370)
}
$("music").onclick=()=>{
 musicOn=!musicOn
 $("music").textContent=musicOn?"♫ Music on":"♫ Music off"
 playMusic(musicOn)
 if(!musicOn)sound?.suspend()
}
window.addEventListener("keydown",e=>{
 if(e.key.toLowerCase()!=="m"||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return
 $("music").click()
})
$("submerge").onclick=()=>{if(!mode)$("scuba").click()}

let reefRenderer
function startDive(){
 if(!world3D||!window.THREE)return startFlatDive()
 try{
  reefRenderer??=new THREE.WebGLRenderer({antialias:true})
  if(reefRenderer.getContext().isContextLost())return startFlatDive()
 }catch{return startFlatDive()}
 change("dive","")
 keys.clear()
 const box=$("dive"),hud=document.createElement("canvas"),pen=hud.getContext("2d")
 hud.style.cssText="position:absolute;inset:0"
 box.append(reefRenderer.domElement,hud)
 const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(65,1,.05,70)
 world.add(new THREE.HemisphereLight(0xcfffff,0x205076,1.2))
 const sun=new THREE.DirectionalLight(0xfffadd,1)
 sun.position.set(-6,12,4);world.add(sun)
 const ball=new THREE.SphereGeometry(1,16,10),materials=new Map()
 function mesh(shape,color,x,y,z,w,h,d,parent=world){
  if(!materials.has(color))materials.set(color,new THREE.MeshLambertMaterial({color}))
  const obj=new THREE.Mesh(shape,materials.get(color))
  obj.scale.set(w,h,d);obj.position.set(x,y,z);parent.add(obj)
  return obj
 }
 const {bubbles,obstacles,plankton,chests}=buildHabitat(s.place,world,mesh,ball)
 const inSub=s.boat===submarineId
 const shallow=world.background.clone(),deep=new THREE.Color(0x031726)
 const lamp=new THREE.SpotLight(0xc9efff,65,18,.69,.84,1.65)
 lamp.target.position.set(0,0,-1)
 camera.add(lamp,lamp.target);world.add(camera)
 const targets=[],gemShape=new THREE.OctahedronGeometry(1)
 const bodies=[]
 const species=reefSpecies(s.place)
 for(let i=0;i<species.length+3;i++){
  const id=i<3?null:species[i-3],obj=new THREE.Group()
  world.add(obj);targets.push(obj)
  obj.userData={id,lane:i}
  if(id===null)mesh(gemShape,0x48fffc,0,0,0,.45,.68,.45,obj)
  else{
   const model=swimmingBody(id)
   bodies.push(model.geometry)
   model.scale.setScalar(/shark|marlin|squid|sturgeon|baiji|sea cow|vaquita|manta/i.test(fish[id].name)?3.2:/minnow|pupfish|shrimp|sprat/i.test(fish[id].name)?.84:1.65)
   obj.add(model)
  }
 }
 const held=new Set(),diver=new THREE.Vector3(),velocity=new THREE.Vector3(),wish=new THREE.Vector3()
 let previousTime=0,heading=0
 let yaw=0,pitch=0,touch=null,shot=-Infinity,message=""
 const ray=new THREE.Raycaster(),start=performance.now(),events=new AbortController()
 function aim(e){
  const sweep=Math.atan(camera.aspect*.95)
  if(e.pointerType==="mouse"){
   yaw=(1-2*e.clientX/innerWidth)*sweep
   pitch=(.5-e.clientY/innerHeight)*1.6
  }else if(touch?.id===e.pointerId){
   const dx=e.clientX-touch.x,dy=e.clientY-touch.y
   if(Math.hypot(dx,dy)<6&&!touch.drag)return
   touch.drag=true
   yaw=THREE.MathUtils.clamp(touch.yaw-2*dx*sweep/innerWidth,-sweep,sweep)
   pitch=THREE.MathUtils.clamp(touch.pitch-1.6*dy/innerHeight,-.8,.8)
  }
 }
 function target(){
  ray.setFromCamera({x:0,y:0},camera)
  ray.far=30
  const hit=ray.intersectObjects(targets,true).find(({object,uv})=>{
   const mask=object.geometry.userData.mask
   if(!mask)return true
   const {w,h,rgba}=mask
   return rgba[4*(Math.round(uv.x*(w-1))+w*Math.round(uv.y*(h-1)))+3]>0
  })
  if(!hit)return
  ray.far=hit.distance
  if(!ray.intersectObjects(obstacles,false).length)return hit.object.parent
 }
 function nearbyChest(){
  return chests.find(item=>!item.opened&&camera.position.distanceToSquared(item.chest.position)<2.6**2)
 }
 const {openChest,openButton,surface,collect,counts}=diveRewards(nearbyChest)
 function fire(){
  if(performance.now()-shot<360)return
  shot=performance.now()
  const obj=target()
  message="Miss"
  if(!obj)return
  world.remove(obj);targets.splice(targets.indexOf(obj),1)
  message=collect(obj.userData.id)
 }
 const opts={signal:events.signal}
 reefRenderer.domElement.addEventListener("webglcontextlost",e=>{
  e.preventDefault()
  surface()
  say("Graphics interrupted. Your loot is saved. Dive again to continue in 2D.")
 },opts)
 hud.addEventListener("pointermove",aim,opts)
 hud.addEventListener("pointerdown",e=>{
  if(e.pointerType==="mouse")return fire()
  if(!e.isPrimary)return
  hud.setPointerCapture(e.pointerId)
  touch={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch}
 },opts)
 hud.addEventListener("pointerup",e=>{
  if(touch?.id!==e.pointerId)return
  if(!touch.drag)fire()
  touch=null
 },opts)
 hud.addEventListener("pointercancel",()=>{touch=null},opts)
 window.addEventListener("keydown",e=>{
  if(["KeyW","KeyA","KeyS","KeyD","KeyE","ShiftLeft","ShiftRight","ArrowLeft","ArrowRight"].includes(e.code)){
   e.preventDefault();held.add(e.code)
  }
  if(e.code==="Space"||e.key==="Escape"){
   e.preventDefault()
   $("surface").click()
  }
  if(e.key.toLowerCase()==="f"&&!e.repeat)openChest()
  if(e.key.toLowerCase()==="x"&&!e.repeat)fire()
 },opts)
 window.addEventListener("keyup",e=>held.delete(e.code),opts)
 window.addEventListener("blur",()=>held.clear(),opts)
 endDive=()=>{
  openButton.hidden=true;openButton.onclick=null
  $("surface").onclick=null
  events.abort();hud.remove();reefRenderer.domElement.remove()
  const shapes=new Set()
  world.traverse(o=>{if(o.geometry)shapes.add(o.geometry);if(o.isInstancedMesh){o.dispose();o.material.dispose()}})
  for(const shape of new Set([...shapes,...bodies,gemShape]))shape.dispose()
  plankton.material.dispose()
  materials.forEach(m=>m.dispose())
  reefRenderer.renderLists.dispose()
  endDive=()=>{}
 }
 function animate(now){
  const t=(now-start)/1000,w=innerWidth,h=innerHeight
  const air=Math.ceil(600-t)
  if(air<=0)return surface()
  if(hud.width!==w||hud.height!==h||!t){
   hud.width=w;hud.height=h;reefRenderer.setSize(w,h)
   camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  const dt=Math.min(.08,t-previousTime)
  previousTime=t
  heading+=(held.has("ArrowLeft")-held.has("ArrowRight"))*dt*1.9
  camera.rotation.set(pitch,yaw+heading,0,"YXZ")
  const side=held.has("KeyD")-held.has("KeyA"),forward=held.has("KeyW")-held.has("KeyS")
  wish.set(0,0,-forward).applyQuaternion(camera.quaternion)
  wish.x+=side*Math.cos(yaw+heading);wish.z-=side*Math.sin(yaw+heading)
  wish.y+=held.has("KeyE")-(held.has("ShiftLeft")||held.has("ShiftRight"))
  velocity.lerp(wish.clampLength(0,1).multiplyScalar(inSub?7.5:4.5),1-Math.exp(-6*dt))
  diver.addScaledVector(velocity,dt)
  diver.x=THREE.MathUtils.clamp(diver.x,-13,13)
  diver.z=THREE.MathUtils.clamp(diver.z,-18,7)
  diver.y=THREE.MathUtils.clamp(diver.y,seaFloor+1.35,seaLevel-1.4)
  camera.position.copy(diver)
  camera.position.y=Math.min(3.7,diver.y+3.6*Math.exp(-t*2)+.065*Math.sin(t*2))
  const depth=seaLevel-camera.position.y
  const darkness=THREE.MathUtils.smoothstep(depth,3,waterDepth)
  world.background.copy(shallow).lerp(deep,darkness)
  world.fog.color.copy(world.background)
  sun.intensity=1-.78*darkness
  lamp.intensity=inSub?35+darkness*115:darkness*65
  plankton.position.set(Math.sin(t*.21)*1.35,.48*Math.sin(t*.32),Math.cos(t*.18))
  bubbles.forEach((b,i)=>b.position.y=seaFloor+(t*.9+i*3.73)%waterDepth)
  for(const obj of targets){
   const i=obj.userData.lane
   if(i<3){
    obj.position.set((i-1)*5,seaFloor+1.6,-10)
    obj.rotation.y=t
    continue
   }
   const phase=i*2.4+t*(.22+i%5*.024),radius=4+i%4
   obj.position.set(Math.sin(phase)*radius+(i%3-1)*3,
    seaLevel-4-(i-3)*(waterDepth-7)/Math.max(1,species.length-1)+.65*Math.sin(t*.62+i),-3-i*7%10+Math.cos(phase)*1.9)
   obj.rotation.y=Math.atan2(-1.9*Math.sin(phase),-radius*Math.cos(phase))
   obj.rotation.z=-.085*Math.cos(t+i)
   const geo=obj.children[0].geometry,points=geo.attributes.position
   const beat=t*(4.1+i%4*.66)+i
   for(let k=0;k<points.count;k++){
    const u=points.getX(k)+.5
    const bend=.125*u*u*u*Math.sin(beat-u*5.8)
    points.setZ(k,geo.userData.rest[k*3+2]+bend)
   }
   points.needsUpdate=true
  }
  openButton.hidden=!nearbyChest()
  for(const item of chests){
   if(item.opened){
    item.lid.rotation.x=Math.max(-1.95,item.lid.rotation.x-dt*3)
    if(item.lid.rotation.x<-.7)item.hoard.scale.y=Math.min(1,item.hoard.scale.y+dt*.8)
   }
  }
  reefRenderer.render(world,camera)
  const x=w/2,y=h/2,age=now-shot
  pen.clearRect(0,0,w,h)
  pen.save()
  pen.globalAlpha=1-.95*darkness
  pen.globalCompositeOperation="lighter"
  for(let j=-3;j<=4;j++){
   const top=w*(j*.27+.06*Math.sin(t*.32+j)-.64*Math.sin(heading+yaw))
   const shaft=pen.createLinearGradient(0,0,0,h*.85)
   shaft.addColorStop(0,"rgba(176,241,251,.085)")
   shaft.addColorStop(1,"rgba(95,197,216,0)")
   pen.fillStyle=shaft;pen.beginPath();pen.moveTo(top,0);pen.lineTo(top+w*.06,0)
   pen.lineTo(top+w*.49,h);pen.lineTo(top+w*.21,h);pen.fill()
  }
  pen.restore()
  const light=pen.createLinearGradient(0,0,0,h)
  light.addColorStop(0,"#aaffff60");light.addColorStop(.65,"#09acd000");light.addColorStop(1,"#00213999")
  pen.globalAlpha=1-.9*darkness
  pen.fillStyle=light;pen.fillRect(0,0,w,h)
  pen.globalAlpha=1
  function line(a,b,c,d,color,size){
   pen.beginPath();pen.moveTo(a,b);pen.lineTo(c,d)
   pen.strokeStyle=color;pen.lineWidth=size;pen.stroke()
  }
  const rim=pen.createRadialGradient(x,y,h*.22,x,y,Math.hypot(w,h)*.54)
  rim.addColorStop(0,"rgba(1,20,29,0)");rim.addColorStop(1,"rgba(0,14,27,.5)")
  pen.fillStyle=rim;pen.fillRect(0,0,w,h)
  if(inSub)subCockpit(pen,w,h,depth,velocity.length()*3.6)
  const recoil=Math.max(0,1-age/230)
  const dx=x+w*.088+3*Math.sin(t*1.7),dy=h*.746+h*.065*recoil+2*Math.sin(t*2)
  pen.save()
  pen.translate(dx,dy)
  pen.rotate(-Math.atan2(dx-x,dy-y))
  const unit=Math.min(h/580,w/640)
  pen.scale(unit,unit)
  function rail(width,length,colors){
   const finish=pen.createLinearGradient(-width,0,width,0)
   colors.forEach((c,i)=>finish.addColorStop(i/(colors.length-1),c))
   pen.beginPath();pen.moveTo(-width*.46,0);pen.lineTo(width*.46,0)
   pen.lineTo(width,length);pen.lineTo(-width,length);pen.closePath()
   pen.fillStyle=finish;pen.fill()
  }
  const steel=["#081a20","#435b60","#b7c9c1","#556d73","#26393e","#0b171c"]
  const rubber=["#091619","#1c3033","#466067","#122429","#061118"]
  rail(57,320,rubber)
  rail(45,320,["#271c15","#835239","#ae8055","#765033","#312219"])
  for(let j=0;j<16;j++)line(-16+j*2,0,-38+j*4.7,320,"rgba(46,24,13,.28)",1.3)
  for(const s of [-1,1]){
   line(s*26,3,s*21,292,"#081316",13)
   line(s*26-2,3,s*21-2,292,"#365058",2.5)
  }
  pen.translate(0,-6);rail(37,22,steel);pen.translate(0,6)
  for(const s of [-1,1])line(s*13,3,s*13,-9,"#081719",5)
  rail(13,320,rubber)
  if(age>310){
   pen.translate(0,-52)
   rail(6,372,steel)
   line(0,-15,0,0,"#b4c6bd",2)
   line(1,-6,6,8,"#7b989a",2)
  }
  pen.restore()
  if(age<150)line(dx,dy,x,y,"#fffbc2",3)
  const focus=target(),tint=focus?"#ffe14d":"white"
  pen.beginPath();pen.arc(x,y,16,0,Math.PI*2);pen.strokeStyle=tint;pen.lineWidth=2;pen.stroke()
  line(x-24,y,x+24,y,tint,2);line(x,y-24,x,y+24,tint,2)
  const info=focus?(focus.userData.id===null?"Gem":fish[focus.userData.id].name)+" | X to fire":(t<9?"WASD swim | E up | Shift down | Arrows turn | X fire | Space surface":"X fire | Space surface")
  $("air").textContent=ports[s.place]+" | "+depth.toFixed(1)+" m | Air "+Math.floor(air/60)+":"+String(air%60).padStart(2,"0")+" | "+counts()+" | "+(age<1150?message:info)
  frame=requestAnimationFrame(animate)
 }
 animate(start)
}

function diveRewards(nearbyChest){
 const haul=[],notice=$("diveCatch")
 let gems=0
 notice.textContent=""
 let reward=0,opened=0,stolen=0
 const openButton=$("openChest")
 function openChest(){
  const item=nearbyChest()
  if(!item)return
  item.opened=true
  opened++
  const coins=100+Math.floor(Math.random()*151)
  reward+=coins;s.cash+=coins
  s.jewels??={}
  const finds=Object.entries(item.loot)
  for(const [name,count] of finds){
   s.jewels[name]=(s.jewels[name]||0)+count
   stolen+=count
  }
  notice.textContent="Pirate treasure! +"+coins+" coins | "+finds.map(([name,n])=>name+" x "+n).join(", ")
  openButton.hidden=true
  draw()
 }
 openButton.onclick=openChest
 function surface(){
  const items=haul.map(id=>fish[id].name)
  if(gems)items.push(gems+(gems===1?" gem":" gems"))
  if(opened)items.push(opened+(opened===1?" chest":" chests"))
  if(stolen)items.push(stolen+" stolen gems")
  if(reward)items.push(reward+" bonus coins")
  change("",items.length?"You got "+items.join(", ")+".":"Back at the surface.")
 }
 $("surface").onclick=surface
 function collect(id){
  let message
  if(id===null){
   s.seaGems=(s.seaGems||0)+1
   message="Sea gem added to your chest"
   if(++gems===3){
    const bonus=25+s.place*5
    reward+=bonus;s.cash+=bonus;message="Treasure +"+bonus+" coins"
   }
  }else{
   const first=recordCatch(id)
   s.bag.push(id);haul.push(id)
   const item=fish[id]
   message="Fish added to your bag"
   notice.textContent=(first?"New catch! ":"")+"You got "+item.name+" | "+item.rarity+" | Worth "+item.value+" coins"
  }
  draw()
  return message
 }
 const counts=()=>haul.length+" fish | "+gems+"/3 gems"
 return {openChest,openButton,surface,collect,counts}
}
