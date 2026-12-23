// The deck is composited over the existing ocean and island navigation view.
function makeGalleon(){
 const T=THREE,gl=new T.WebGLRenderer({alpha:true,antialias:true})
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(59,1,.05,500)
 const sun=new T.DirectionalLight(0xffe8bb,2.2),sky=new T.HemisphereLight(0xfff8ec,0xbfb0bb,1.5)
 sun.position.set(-4,9,6);scene.add(sun,sky)
 gl.localClippingEnabled=true
 gl.shadowMap.enabled=true
 gl.shadowMap.type=T.PCFSoftShadowMap
 sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:15,bottom:-15,near:.1,far:42})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.035
 const oak=0x713917,pine=0xbf7b3e,iron=0x172232,gold=0xe5a642,rope=0x473128
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,14,10),tube=new T.CylinderGeometry(1,1,1,16)
 const materials=new Map()
 function mesh(shape,color,x,y,z,w,h,d,parent=scene){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.65}))
  const obj=new T.Mesh(shape,materials.get(color))
  obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj
 }
 const box=(...args)=>mesh(cube,...args),orb=(...args)=>mesh(sphere,...args)
 const pole=(...args)=>mesh(tube,...args)
 function beam(color,a,b,r,parent=scene){
  const v=new T.Vector3(...a),u=new T.Vector3(...b),m=v.clone().lerp(u,.5)
  const part=pole(color,m.x,m.y,m.z,r,v.distanceTo(u),r,parent)
  part.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.sub(v).normalize())
  return part
 }
 // Staggered plank seams, grain and countersunk nails.
 const wood=document.createElement("canvas");wood.width=1024;wood.height=1024
 const g=wood.getContext("2d")
 let seed=137
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let row=0;row<32;row++){
  const y=row*32
  g.fillStyle="hsl(27,42%,"+(32+rand()*12)+"%)";g.fillRect(0,y,1024,31)
  for(let j=0;j<58;j++){
   const x=rand()*1024,v=y+rand()*31
   g.strokeStyle=j%2?"#381a103b":"#ffca7a2a";g.lineWidth=.55+rand()
   g.beginPath();g.moveTo(x,v);g.quadraticCurveTo(x+rand()*155,v+rand()*6-3,x+rand()*270,v);g.stroke()
  }
  for(let x=rand()*170;x<1024;x+=167+rand()*140){
   g.fillStyle="#2b170e";g.fillRect(x,y,2,32)
   for(const d of [6,24])g.fillRect(x+5,y+d,3,3)
  }
 }
 const woodMap=new T.CanvasTexture(wood);woodMap.colorSpace=T.SRGBColorSpace
 woodMap.anisotropy=4;woodMap.wrapS=woodMap.wrapT=T.RepeatWrapping
 woodMap.repeat.set(2.6,1)
 const surface=new T.MeshStandardMaterial({map:woodMap,bumpMap:woodMap,bumpScale:.023,roughness:.88})
 // Curved gunwales, broadside cannons, rigging and lanterns.
 const width=z=>5.1-.014*Math.min(z+2,0)**2
 const floor=new T.PlaneGeometry(26,10.2,52,1)
 const floorPos=floor.attributes.position
 for(let i=0;i<floorPos.count;i++){
  const z=floorPos.getX(i)-5
  floorPos.setXYZ(i,Math.sign(floorPos.getY(i))*width(z),0,z)
 }
 floor.computeVertexNormals()
 const planks=new T.Mesh(floor,surface);planks.receiveShadow=true;scene.add(planks)
 for(const z of [-18,8]){
  for(const y of [.23,.56,1.07])beam(oak,[-width(z),y,z],[width(z),y,z],.12)
  for(let j=-2;j<=2;j++)box(oak,width(z)*j/2,.57,z,.22,1.18,.22)
 }
 for(const side of [-1,1]){
  for(let j=0;j<13;j++){
   const z=8-j*2,x=side*width(z),nx=side*width(z-2)
   box(oak,x,.57,z,.23,1.14,.24)
   box(gold,x,1.17,z,.27,.11,.28)
   for(const y of [.15,.46,1.1])beam(y===1.1?pine:oak,[x,y,z],[nx,y,z-2],.14)
   if(j%3===0){
    pole(iron,x,1.54,z,.19,.66,.19)
    pole(0xffd56b,x,1.54,z,.21,.49,.21).material.emissive.setHex(0xff941a)
   }
  }
  for(const z of [1,-4,-9]){
   const x=side*(width(z)-.84)
   box(0x76251c,x,.46,z,1.4,.52,.88)
   for(const d of [-.51,.51])for(const k of [-.45,.45])
    beam(iron,[x+k,.27,z+d-.09],[x+k,.27,z+d+.09],.26)
   beam(iron,[x-side,.82,z],[x+side*1.64,1.28,z],.31)
   for(const u of [-.65,.65,1.45])beam(gold,[x+side*u,1+.17*u,z],[x+side*(u+.08),1.014+.17*u,z],.335)
  }
  for(const z of [4,1,-2,-5,-8,-11,-14])beam(rope,[side*width(z),1,z],[0,10,-11],.032)
  for(let i=0;i<10;i++){
   const v=i*.064
   beam(rope,[side*width(-2)*(1-v),1+9*v,-2-9*v],[side*width(1)*(1-v),1+9*v,1-12*v],.027)
  }
 }
 for(const z of [-11,-16]){
  pole(oak,0,6,z,.23,12,.23)
  for(const y of [.3,1,5.9,8.7])pole(gold,0,y,z,.265,.14,.265)
  beam(oak,[-6,7.5,z],[6,7.5,z],.13)
 }
 // Wind-filled canvas with a stitched black and gold pennant.
 const cloth=document.createElement("canvas");cloth.width=1024;cloth.height=384
 const brush=cloth.getContext("2d")
 brush.fillStyle="#ede1bd";brush.fillRect(0,0,1024,384)
 for(let i=0;i<1024;i+=64){brush.fillStyle="#8b542620";brush.fillRect(i,0,3,384)}
 brush.fillStyle="#701d22";brush.fillRect(0,345,1024,26)
 brush.fillStyle="#141929";brush.fillRect(371,0,282,344)
 brush.strokeStyle="#ffcf64";brush.lineWidth=9;brush.strokeRect(380,-10,264,343)
 brush.translate(512,170);brush.fillStyle="#fff1cb";brush.strokeStyle="#fff1cb"
 for(const a of [-.56,.56]){
  brush.save();brush.rotate(a);brush.fillRect(-108,44,216,14)
  for(const u of [-108,108])for(const v of [43,59]){brush.beginPath();brush.arc(u,v,11,0,7);brush.fill()}
  brush.restore()
 }
 brush.beginPath();brush.arc(0,-34,72,0,7);brush.fill();brush.fillRect(-42,0,84,65)
 brush.fillStyle="#141929"
 for(const u of [-31,31]){brush.beginPath();brush.arc(u,-28,19,0,7);brush.fill()}
 for(const u of [-22,0,22])brush.fillRect(u-3,37,6,30)
 const fabric=new T.CanvasTexture(cloth);fabric.colorSpace=T.SRGBColorSpace
 const sailGeo=new T.PlaneGeometry(11.6,3.65,32,10),points=sailGeo.attributes.position
 const sail=new T.Mesh(sailGeo,new T.MeshLambertMaterial({map:fabric,side:T.DoubleSide}))
 sail.position.set(0,5.68,-11);scene.add(sail)
 // Batch fixed geometry once. Animated objects stay independent.
 for(const geometry of [cube,tube,sphere]){
  const objects=scene.children.filter(o=>o.geometry===geometry&&!o.material.emissive.getHex())
  if(!objects.length)continue
  const batch=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.72}),objects.length)
  objects.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,o.material.color);scene.remove(o)})
  batch.castShadow=true;batch.receiveShadow=true;scene.add(batch)
 }
 const fleet=buildFleet(scene)
 const strongbox=pirateChest(mesh,new T.Vector3(-2.87,.04,1.92),.28,true)
 strongbox.chest.scale.setScalar(1.28);scene.add(strongbox.chest)
 const wheel=new T.Group()
 wheel.position.set(0,1.02,4.25);scene.add(wheel)
 mesh(new T.TorusGeometry(.86,.08,8,44),oak,0,0,0,1,1,1,wheel)
 for(let j=0;j<8;j++){
  const a=j*Math.PI/4,x=Math.cos(a),y=Math.sin(a)
  beam(pine,[0,0,0],[x*1.14,y*1.14,0],.045,wheel)
  orb(gold,x*.86,y*.86,.06,.055,.055,.055,wheel)
 }
 orb(gold,0,0,0,.22,.22,.12,wheel)
function pirate(i){
  const root=new T.Group(),coat=[0x8e1b1d,0x184656,0x5b293f,0x215442,0x392533][i]
  const skin=[0xb96f48,0xe0a074,0x874830][i%3],hair=[0x36221a,0x71351b,0x251817][i%3]
  const legs=[],arms=[],gun=i===1||i===3
  scene.add(root)
  const taper=(parent,color,x,y,z,top,bottom,h,depth=1)=>mesh(new T.CylinderGeometry(top,bottom,h,12),color,x,y,z,1,1,depth,parent)
  taper(root,coat,0,1.14,0,.293,.193,.48,.68)
  taper(root,coat,0,.82,0,.2,.305,.23,.74)
  pole(0x492916,0,.94,0,.253,.115,.18,root)
  box(gold,0,.94,.183,.112,.081,.025,root)
  box(hair,0,.94,.2,.076,.051,.013,root)
  orb(0xe6d5ae,0,1.25,.145,.105,.155,.055,root)
  beam(0x66361f,[-.18,1.39,.16],[.17,.99,.158],.042,root)
  for(const side of [-1,1]){
   beam(gold,[side*.18,1.37,.166],[side*.065,1.01,.177],.011,root)
   for(let n=0;n<4;n++)orb(gold,side*(.115+n*.02),1.03+n*.07,.17,.015,.016,.012,root)
  }
  pole(skin,0,1.425,0,.094,.17,.093,root)
  orb(skin,0,1.59,0,.165,.207,.174,root)
  orb(hair,0,1.47,.034,.171,.138,.153,root)
  orb(skin,0,1.56,.175,.036,.049,.047,root)
  orb(0x1f1011,0,1.495,.18,.056,.012,.013,root)
  beam(iron,[-.153,1.67,.095],[.149,1.57,.101],.012,root)
  for(const side of [-1,1]){
   orb(skin,side*.168,1.575,0,.032,.055,.031,root)
   orb(hair,side*.122,1.56,-.083,.076,.179,.087,root)
   orb(hair,side*.045,1.525,.176,.066,.02,.027,root).rotation.z=-side*.25
   if(side<0)orb(iron,-.067,1.61,.163,.054,.041,.017,root)
   else{
    orb(0xffefd2,.067,1.61,.158,.031,.016,.017,root)
    orb(0x1e1110,.065,1.61,.173,.013,.015,.008,root)
    beam(hair,[.023,1.634,.17],[.105,1.655,.146],.014,root)
   }
   const leg=new T.Group(),arm=new T.Group()
   leg.position.set(side*.115,.81,0);arm.position.set(side*.27,1.328,0)
   legs.push(leg);arms.push(arm);root.add(leg,arm)
   taper(leg,0x31313d,0,-.215,0,.118,.084,.44)
   taper(leg,0x3e2319,0,-.566,0,.103,.073,.38)
   pole(0x61351d,0,-.395,0,.113,.07,.113,leg)
   orb(0x2b201b,0,-.74,.052,.102,.076,.174,leg)
   orb(coat,0,0,0,.106,.106,.124,arm)
   taper(arm,coat,0,-.163,0,.098,.079,.32)
   beam(coat,[0,-.292,0],[0,-.525,.116],.071,arm)
   beam(gold,[0,-.46,.086],[0,-.497,.104],.085,arm)
   orb(skin,0,-.56,.134,.073,.085,.085,arm)
  }
  pole(0x9c201f,0,1.719,0,.188,.085,.185,root)
  taper(root,iron,0,1.83,0,.183,.23,.156)
  for(const sign of [-1,1]){
   box(iron,sign*.131,1.793,.078,.297,.132,.32,root).rotation.z=sign*.31
   box(gold,sign*.131,1.862,.078,.299,.018,.33,root).rotation.z=sign*.31
  }
  orb(0xfae3be,0,1.798,.246,.039,.044,.016,root)
  const hand=new T.Group()
  arms[1].add(hand);hand.position.set(0,-.56,.14)
  let flame
  if(gun){
   beam(oak,[0,-.15,-.07],[0,.07,.045],.051,hand)
   box(oak,0,.071,.198,.083,.078,.47,hand)
   beam(iron,[0,.135,-.053],[0,.135,.56],.052,hand)
   for(const z of [.07,.41,.544])beam(gold,[0,.135,z],[0,.135,z+.025],.058,hand)
   beam(gold,[-.04,.065,0],[-.073,.213,-.056],.022,hand)
   flame=orb(0xffac28,0,.135,.674,.15,.15,.27,hand)
   flame.material.emissive.setHex(0xff7211)
  }else{
   beam(oak,[0,-.17,0],[0,.16,0],.033,hand)
   beam(gold,[-.14,.12,0],[.14,.12,0],.027,hand)
   mesh(new T.TorusGeometry(.149,.015,6,15,Math.PI),gold,0,0,0,1,1,1,hand).rotation.z=-Math.PI/2
   const blade=new T.Shape()
   blade.moveTo(-.042,.14);blade.quadraticCurveTo(-.035,.75,.133,1.12)
   blade.quadraticCurveTo(.127,.65,.054,.14);blade.closePath()
   mesh(new T.ExtrudeGeometry(blade,{depth:.013,bevelThickness:.005,bevelSize:.008,bevelSegments:1}),0xdcedf5,0,0,0,1,1,1,hand)
   hand.rotation.z=-.49
  }
  root.traverse(o=>{if(o.isMesh)o.castShadow=true})
  return {root,legs,arms,hand,flame}
 }
 const crew=Array.from({length:5},(_,i)=>pirate(i))
 function project(obj,level){
  const p=new T.Vector3(0,level,0).applyMatrix4(obj.matrixWorld).project(eye)
  return {x:(1+p.x)*w/2,y:(1-p.y)*h/2,visible:p.z>=-1&&p.z<=1}
 }
 let lastW,lastH
 return function paint(t,light,raid,open,player){
  if(lastW!==w||lastH!==h){
   lastW=w;lastH=h;gl.setSize(w,h,false)
   eye.aspect=w/h;eye.fov=deckFov(eye.aspect);eye.updateProjectionMatrix()
  }
  if(player){
   eye.position.set(player.x,1.68+player.bob+.024*Math.sin(t*1.65),player.z)
   eye.rotation.set(player.pitch,player.yaw,0,"YXZ")
  }else{
   eye.position.set(0,3.65+.055*Math.sin(t*1.6),8+(1-Math.min(1,eye.aspect))*5)
   // Match the projected horizon to the ocean canvas at every aspect ratio.
   const focal=h/(2*Math.tan(eye.fov*Math.PI/360))
   eye.rotation.set(Math.atan((light.horizon-h/2)/focal),0,0,"YXZ")
  }
  sun.intensity=1.35+light.daylight*1.45
  wheel.rotation.z=-boat.bank*.86;wheel.visible=!mode&&!lifting
  fleet(t,raid)
  const rival=raid?.target
  sail.material.color.setHex(rival?0xd34844:(catalog.boat[s.boat][3]?.sail??0xffffff))
  surface.color.setHex(rival?0x99544b:0xffffff)
  strongbox.lid.rotation.x=rival?0:open?-1.9:-.69
  strongbox.hoard.visible=!rival&&!!(s.cash||s.seaGems||Object.keys(s.jewels||{}).length)
  strongbox.hoard.scale.y=.87
  strongbox.syncLoot()
  for(let i=0;i<points.count;i++){
   const x=points.getX(i),y=points.getY(i)
   points.setZ(i,(1.84-y)*(.21+.08*Math.sin(t*2+x*1.3))+.47*Math.cos(x*.62))
  }
  points.needsUpdate=true
  crew.forEach(({root,legs,arms,hand,flame},i)=>{
   const p=raid?.enemies[i]
   root.visible=!!p&&p.hp>0&&p.delay<=0
   if(!root.visible)return
   const step=Math.sin(p.stride)*.44,wind=p.wind>0,fire=p.burst/.24
   root.position.set(p.x,Math.abs(step)*.07,p.z)
   root.rotation.y=p.angle
   root.rotation.z=p.flash>0?.18:0
   legs[0].rotation.x=step;legs[1].rotation.x=-step
   arms[0].rotation.x=-step*.73
   if(p.gun){
    arms[1].rotation.x=wind?-1.31:fire?-1.31-.35*fire:-.55+step*.35
    hand.rotation.x=-arms[1].rotation.x+(wind?-.05:fire?-.3*fire:.14)
    hand.rotation.y=wind?-.051:0
    flame.visible=fire>.45
   }else{
    arms[1].rotation.x=wind?-2.14:fire?-.65-fire*1.4:-.66+step*.6
    hand.rotation.x=-arms[1].rotation.x+(wind?-.36:fire?1.54-fire*1.65:.3)
    hand.rotation.z=wind?-.7:fire?.64-fire*1.3:-.5
   }
  })
  gl.render(scene,eye)
  ctx.drawImage(gl.domElement,0,0,w,h)
  if(raid)crew.forEach(({root},i)=>{
   if(!root.visible)return
   const top=project(root,2.16),feet=project(root,0)
   Object.assign(raid.enemies[i],{screenX:top.x,screenY:top.y,height:top.visible&&feet.visible?feet.y-top.y:0})
  })
  const chestPoint=project(strongbox.chest,.53)
  return chestPoint.visible?chestPoint:null
 }
}
