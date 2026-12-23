// Side view of the same 50 m dive. Canvas works without a GPU context.
function startFlatDive(){
 change("dive","")
 keys.clear()
 const canvas=document.createElement("canvas"),p=canvas.getContext("2d")
 $("dive").append(canvas)
 const events=new AbortController(),opts={signal:events.signal},held=new Set()
 const sub=s.boat===submarineId,ids=reefSpecies(s.place)
 const targets=ids.map((id,i)=>({id,depth:4+i*39/Math.max(1,ids.length-1),lane:i}))
 for(let i=0;i<3;i++)targets.push({id:null,depth:46,lane:i})
 const chests=Array.from({length:[3,9].includes(s.place)?4:3},()=>{
  const loot={}
  for(let j=0;j<24;j++){
   const [name]=pirateJewels[Math.floor(Math.random()*pirateJewels.length)]
   loot[name]=(loot[name]||0)+1
  }
  return {loot}
 })
 let depth=5,x=innerWidth/2,y=innerHeight/2,drag,shot=-Infinity,feedback=""
 const nearby=()=>depth>=46?chests.find(c=>!c.opened):null
 const {collect,counts,openButton,openChest,surface}=diveRewards(nearby)
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
 const scale=()=>Math.max(16,innerHeight/16)
 const focus=()=>targets.find(o=>Math.hypot((o.x-x)/o.rx,(o.y-y)/o.ry)<=1)
 function fire(){
  const now=performance.now()
  if(now-shot<360)return
  shot=now
  const hit=focus()
  if(!hit){feedback="Miss";return}
  targets.splice(targets.indexOf(hit),1)
  feedback=collect(hit.id)
 }
 canvas.addEventListener("pointerdown",e=>{
  canvas.setPointerCapture(e.pointerId)
  drag={y:e.clientY,depth,moved:false}
 },opts)
 canvas.addEventListener("pointermove",e=>{
  x=e.clientX;y=e.clientY
  if(!drag)return
  if(Math.abs(y-drag.y)>6)drag.moved=true
  if(drag.moved)depth=clamp(drag.depth+(drag.y-y)/scale(),1,48)
 },opts)
 canvas.addEventListener("pointerup",e=>{
  x=e.clientX;y=e.clientY
  if(drag&&!drag.moved)fire()
  drag=null
 },opts)
 canvas.addEventListener("pointercancel",()=>drag=null,opts)
 window.addEventListener("keydown",e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==="Space"||e.code==="Escape"){e.preventDefault();return surface()}
  if(e.code==="KeyX"&&!e.repeat)fire()
  if(e.code==="KeyF"&&!e.repeat)openChest()
  if(e.code.startsWith("Arrow"))e.preventDefault()
  held.add(e.code)
 },opts)
 window.addEventListener("keyup",e=>held.delete(e.code),opts)
 window.addEventListener("blur",()=>{held.clear();drag=null},opts)
 endDive=()=>{
  events.abort();canvas.remove()
  openButton.hidden=true;openButton.onclick=$("surface").onclick=null
  endDive=()=>{}
 }
 function sprite(id,size){
  const img=fish[id].image||catchSheets[id>=32?4:Math.floor(id/8)]
  if(!img?.naturalWidth){
   p.fillStyle="#ffd57a";p.beginPath();p.ellipse(0,0,size/2,size/5,0,0,Math.PI*2);p.fill()
   return
  }
  const single=!!fish[id].image,col=single?1:id>=32?3:2,row=single?1:id>=32?3:4
  const cell=single?0:id>=32?id-32:id%8
  const sw=img.naturalWidth/col,sh=img.naturalHeight/row
  const height=Math.min(size*.8,size*sh/sw)
  p.drawImage(img,cell%col*sw,Math.floor(cell/col)*sh,sw,sh,-size/2,-height/2,size,height)
 }
 const start=performance.now()
 let previous=start
 function animate(now){
  const t=(now-start)/1000,dt=Math.min(.08,(now-previous)/1000),air=Math.ceil(600-t)
  previous=now
  if(air<=0)return surface()
  const w=innerWidth,h=innerHeight,k=scale()
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const down=held.has("KeyS")||held.has("ShiftLeft")||held.has("ShiftRight")
  const up=held.has("KeyW")||held.has("KeyE")
  depth=clamp(depth+(down-up)*dt*(sub?7.5:4.5),1,48)
  x=clamp(x+dt*300*((held.has("ArrowRight")||held.has("KeyD"))-(held.has("ArrowLeft")||held.has("KeyA"))),0,w)
  y=clamp(y+dt*300*(held.has("ArrowDown")-held.has("ArrowUp")),0,h)
  const bg=p.createLinearGradient(0,0,0,h)
  bg.addColorStop(0,"hsl(188 80% "+(42-depth*.65)+"%)");bg.addColorStop(1,"#021635")
  p.fillStyle=bg;p.fillRect(0,0,w,h)
  const glow=p.createRadialGradient(x,y,0,x,y,sub?280:160)
  glow.addColorStop(0,sub?"#adffff66":"#adffff33");glow.addColorStop(1,"#adffff00")
  p.fillStyle=glow;p.fillRect(0,0,w,h)
  p.strokeStyle="#b6ffff55";p.lineWidth=1
  for(let i=0;i<65;i++){
   p.beginPath();p.arc((i*173)%w+6*Math.sin(t+i),h-(i*79+t*26+depth*k)%h,1+i%4,0,Math.PI*2);p.stroke()
  }
  const floor=h/2+(waterDepth-depth)*k
  p.fillStyle="#135064";p.fillRect(0,floor,w,h)
  chests.forEach((c,i)=>{
   const left=w*(i+.5)/chests.length-21
   p.fillStyle=c.opened?"#402d29":"#b56022";p.fillRect(left,floor-29,42,29)
   p.fillStyle=c.opened?"#916747":"#ffcf52";p.fillRect(left,floor-21,42,4);p.fillRect(left+18,floor-22,6,10)
  })
  for(const o of targets){
   const phase=t*(.44+.04*(o.lane%4))+o.lane*2.4
   const gem=o.id===null,size=clamp(k*2,54,108)
   o.x=gem?w*(o.lane+1)/4:w/2+Math.sin(phase)*Math.max(0,w/2-size*.55)
   o.y=h/2+(o.depth-depth)*k+6*Math.sin(phase*3)
   o.rx=gem?24:size*.5;o.ry=gem?25:Math.max(20,size*.3)
   if(o.y < -size||o.y>h+size)continue
   p.save();p.translate(o.x,o.y)
   if(gem){
    p.rotate(Math.PI/4);p.fillStyle="#52fffa";p.fillRect(-11,-11,22,22)
    p.fillStyle="white";p.fillRect(-9,-9,7,7)
   }else{
    if(Math.cos(phase)>0)p.scale(-1,1)
    sprite(o.id,size)
   }
   p.restore()
  }
  const hit=focus()
  p.strokeStyle=hit?"#ffdd52":"white";p.lineWidth=2
  p.beginPath();p.arc(x,y,15,0,Math.PI*2);p.moveTo(x-21,y);p.lineTo(x+21,y);p.moveTo(x,y-21);p.lineTo(x,y+21);p.stroke()
  openButton.hidden=!nearby()
  const hint=hit?(hit.id===null?"Gem":fish[hit.id].name)+" · X or tap":"W/S or drag to swim · Arrows aim · X or tap to catch"
  $("air").textContent="2D "+(sub?"sub":"dive")+" · "+ports[s.place]+" · "+depth.toFixed(1)+" m · "+Math.floor(air/60)+":"+String(air%60).padStart(2,"0")+" · "+counts()+" · "+(now-shot<1150?feedback:hint)
  frame=requestAnimationFrame(animate)
 }
 animate(start)
}
