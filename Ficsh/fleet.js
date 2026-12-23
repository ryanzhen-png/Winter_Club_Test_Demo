// One patrol around each island and another in the starting waters.
const rivals=(()=>{
 const names=["Red Kite","Iron Widow","Night Bell","Storm Crow","Brimstone","Sea Wolf","Black Gull","Revenge","Thorn","Viper","Black Tide","Tempest","Grey Fang","Fox"]
 const ships=names.map((name,i)=>{
  const port=islands[i-1]||{x:0,y:0}
  return {name,port,angle:i?Math.PI/2+.44:-1.95,radius:i?136:124,
   speed:2.7+i%4,coins:300+50*(i%7),sink:s.sunkShips?.includes(name)?1:0}
 })
 const range=45
 function update(dt){
  for(const ship of ships){
   if(ship.sink){
    ship.sink=Math.min(1,ship.sink+dt/5)
    continue
   }
   ship.angle+=dt*ship.speed/ship.radius
   ship.x=ship.port.x+Math.cos(ship.angle)*ship.radius
   ship.y=ship.port.y+Math.sin(ship.angle)*ship.radius
  }
 }
 update(0)
 function defeat(ship){
  if(ship.sink)return
  ship.sink=.001
  ;(s.sunkShips??=[]).push(ship.name)
  boat.a=Math.atan2(ship.y-boat.y,ship.x-boat.x)
 }
 function visible(ship){
  if(ship.sink===1)return false
  const dx=ship.x-boat.x,dy=ship.y-boat.y
  const length=dx*dx+dy*dy
  if(length>430*430)return false
  return !islands.some(p=>{
   const t=((p.x-boat.x)*dx+(p.y-boat.y)*dy)/length
   return t>0&&t<1&&Math.hypot(boat.x+dx*t-p.x,boat.y+dy*t-p.y)<48
  })
 }
 function nearest(){
  return ships.filter(ship=>!ship.sink&&visible(ship)).sort((a,b)=>dist(a)-dist(b))[0]
 }
 function boardingTarget(){
  const target=nearest()
  return target&&dist(target)<=range?target:null
 }
 function helm(heading){
  const target=nearest(),button=$("boardRival")
  button.hidden=!target||shipDefense.piratesPaused
  if(!target)return
  const bearing=Math.atan2(target.y-boat.y,target.x-boat.x)-heading
  const angle=Math.atan2(Math.sin(bearing),Math.cos(bearing))
  const direction=Math.abs(angle)<.09?"↑":angle<0?"←":"→"
  const distance=dist(target),close=distance<=range
  button.disabled=!close
  const caption=(close?"B · Board ":direction+" ")+target.name+" · "+Math.ceil(distance)+" m · "+target.coins+" coins"
  if(button.textContent!==caption)button.textContent=caption
  for(const ship of ships){
   if(ship.sink||!visible(ship))continue
   const a=Math.atan2(ship.y-boat.y,ship.x-boat.x)-heading
   const r=15+Math.min(23,dist(ship)/9)
   const x=53+r*Math.sin(a),y=86-r*Math.cos(a)
   oval(x,y,5,5,"#351123");oval(x,y,3.6,3.6,"#ff4d43")
  }
 }
 return {ships,update,defeat,visible,helm,boardingTarget}
})()

// Build one shared three-masted hull and reuse its geometry across the fleet.
function buildFleet(scene){
 const T=THREE,model=new T.Group(),wood=0x4a251c,black=0x201921,gold=0xe5a958
 const box=new T.BoxGeometry(),materials=new Map()
 function part(color,x,y,z,w,h,d,angle=0){
  if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  const obj=new T.Mesh(box,materials.get(color))
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.z=angle
  model.add(obj);return obj
 }
 function spar(a,b,r,color){
  const dx=b[0]-a[0],dy=b[1]-a[1]
  part(color,(a[0]+b[0])/2,(a[1]+b[1])/2,0,Math.hypot(dx,dy),r,r,Math.atan2(dy,dx))
 }
 for(let j=-12;j<=12;j++){
  const width=7.6-.034*j*j
  const height=3.6+.011*j*j
  part(wood,j,height*.5-.4,0,1.04,height,width)
  part(gold,j,height-.48,0,1.04,.16,width+.15)
  part(black,j,1.35,0,1.05,.36,width+.08)
  if(j%3===0)part(black,j,2.38,0,.73,.7,width+.3)
 }
 part(wood,-9,5.1,0,6,2.9,5.4)
 for(let j=0;j<4;j++)part(0xffce69,-11+j*1.25,5.64,0,.78,.86,5.52).material.emissive.setHex(0xe68526)
 spar([9,3],[18,7],.35,wood)
 for(const [x,height,size] of [[-8,18,6],[0,24,9],[8,19,6]]){
  part(wood,x,height/2,0,.36,height,.36)
  for(const side of [-1,1])spar([x,height-1],[x+side*6,4],.07,black)
  for(let row=0;row<2;row++){
   const y=height-2-row*size*.78
   part(wood,x,y,0,size*1.14,.23,.24)
   const sail=part(row?0x8b1725:0x32212d,x,y-size*.35,.12,1,1,1)
   const geo=new T.PlaneGeometry(size,size*.68,12,6)
   const points=geo.attributes.position
   for(let k=0;k<points.count;k++){
    const u=points.getX(k)/size,v=points.getY(k)/size
    points.setZ(k,1.3*Math.cos(u*Math.PI)*Math.cos(v*3.8))
   }
   geo.computeVertexNormals();sail.geometry=geo
   sail.rotation.y=.29
   part(gold,x,y-size*.68,.1,size,.12,.14).rotation.y=.29
  }
  part(0xb62020,x-1.7,height-.5,0,3.4,1.12,.09,.08)
 }
 const mark=new T.CanvasTexture(pirateFlag())
 mark.colorSpace=T.SRGBColorSpace
 const emblem=new T.Mesh(new T.PlaneGeometry(5,4.8),new T.MeshBasicMaterial({map:mark,transparent:true,side:T.DoubleSide}))
 emblem.rotation.y=.29
 for(const side of [-1,1]){
  const badge=emblem.clone()
  badge.position.set(0,18.8,side*1.7)
  model.add(badge)
 }
 // All the hull planks, spars and fittings share two draw calls per ship.
 for(const luminous of [false,true]){
  const pieces=model.children.filter(o=>o.geometry===box&&!!o.material.emissive.getHex()===luminous)
  const hull=new T.InstancedMesh(box,new T.MeshLambertMaterial({emissive:luminous?0xe68526:0}),pieces.length)
  pieces.forEach((piece,i)=>{
   piece.updateMatrix()
   hull.setMatrixAt(i,piece.matrix)
   hull.setColorAt(i,piece.material.color)
   model.remove(piece)
  })
  model.add(hull)
 }
 // Clip the hull and sinking masts at the sea surface, leaving the player's deck alone.
 const seaY=-1.65
 const waterline=[new T.Plane(new T.Vector3(0,1,0),-seaY)]
 model.traverse(part=>{if(part.isMesh)part.material.clippingPlanes=waterline})
 const boats=rivals.ships.map(()=>{const obj=model.clone();scene.add(obj);return obj})
 return (time,raid)=>{
  const c=Math.cos(boat.a),sn=Math.sin(boat.a)
  rivals.ships.forEach((ship,i)=>{
   const obj=boats[i]
   obj.visible=!raid?.target&&rivals.visible(ship)
   if(!obj.visible)return
   const dx=ship.x-boat.x,dy=ship.y-boat.y
   const separation=Math.max(1,25/Math.max(.001,dist(ship)))
   const sink=ship.sink
   const y=seaY-.52+.14*Math.sin(time+i)-26*sink*sink
   obj.position.set((dy*c-dx*sn)*separation,y,-(dx*c+dy*sn)*separation)
   obj.rotation.set(.035*Math.sin(time+i)+sink*1.1,boat.a-ship.angle,.025*Math.cos(time*1.3+i)-sink*.44,"YXZ")
  })
 }
}
function pirateFlag(){
 const c=document.createElement("canvas")
 c.width=c.height=128
 const g=c.getContext("2d")
 g.fillStyle="#fff2c9"
 for(const a of [-.47,.47]){
  g.save();g.translate(64,87);g.rotate(a);g.fillRect(-55,-5,110,10);g.restore()
 }
 g.beginPath();g.arc(64,45,35,0,Math.PI*2);g.fill()
 g.fillRect(43,59,42,26)
 g.fillStyle="#1d1625"
 for(const x of [51,77]){g.beginPath();g.arc(x,45,9,0,Math.PI*2);g.fill()}
 return c
}
