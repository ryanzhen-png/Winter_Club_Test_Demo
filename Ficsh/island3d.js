// Coordinates are metres relative to the island centre. The sea and sky behind
// the transparent WebGL layer use the same horizon as the sailing camera.
const world3D=(()=>{
 if(!window.THREE)return null
 const T=THREE
 let renderer
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{return null}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.035,210)
 const sun=new T.DirectionalLight(0xffebc4,2.1)
 sun.position.set(-24,38,18)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-35,right:35,top:33,bottom:-33,near:1,far:110})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.035
 const ambient=new T.HemisphereLight(0xe1f4ff,0xbaa18a,1.65)
 scene.add(camera,sun,ambient)
 scene.fog=new T.FogExp2(0xa1d4df,.0025)
 const cube=new T.BoxGeometry(),sphere=new T.IcosahedronGeometry(1,2)
 const cone=new T.ConeGeometry(1,1,20),tube=new T.CylinderGeometry(1,1,1,28)
 const materials=new Map()
 const textureLoader=new T.TextureLoader()
 const surfaces=new Map()
 function surface(obj,name,repeatX,repeatY,tint=0xffffff,variant=0){
  const key=[name,repeatX,repeatY,tint,variant].join(':')
  if(!surfaces.has(key)){
   const material=new T.MeshStandardMaterial({color:obj.material.color,roughness:.9})
   surfaces.set(key,material)
   textureLoader.load('textures/'+name+'.jpg',tex=>{
    tex.colorSpace=T.SRGBColorSpace
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.offset.set(variant*.23,variant*.25)
    tex.repeat.set(repeatX,repeatY)
    tex.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy())
    material.color.setHex(tint)
    material.map=material.bumpMap=tex
    material.bumpScale=name==='rock' ? .23:.065
    material.needsUpdate=true
   })
  }
  obj.material=surfaces.get(key)
  return obj
 }
 const foliage=[null,null]
 for(let i=0;i<2;i++)textureLoader.load('trees.png',tex=>{
  tex.colorSpace=T.SRGBColorSpace
  tex.repeat.x=.5;tex.offset.x=i*.5
  foliage[i]=new T.SpriteMaterial({map:tex,alphaTest:.4,transparent:false})
  if(active>=0)active=-1
 })

 function mesh(parent,geometry,color,x,y,z,a,b,c){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true,roughness:.81}))
  const obj=new T.Mesh(geometry,materials.get(color))
  obj.position.set(x,y,z);obj.scale.set(a,b,c)
  if(parent===land){obj.castShadow=b>.2;obj.receiveShadow=true}
  parent.add(obj)
  return obj
 }
 const box=(...args)=>mesh(args[0],cube,...args.slice(1))
 function beam(group,color,start,end,r){
  const a=new T.Vector3(...start),b=new T.Vector3(...end)
  const mid=a.clone().lerp(b,.5)
  const obj=mesh(group,tube,color,mid.x,mid.y,mid.z,r,a.distanceTo(b),r)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  return obj
 }
 const land=new T.Group()
 scene.add(land)
 const palettes=[
  [0x85a458,0xe6bb83,0x24634a],[0x98bc55,0xffdc93,0x249552],[0xe7f7ff,0x92c6dc,0x387385],
  [0x949b52,0xf2c281,0x457247],[0xafc961,0xffeba8,0x2b9459],[0xe4a458,0xffdb90,0x67944b],
  [0x553e46,0x312938,0xff6429],[0xc4f2ff,0x79c6e7,0xd7ffff],[0x486853,0x807854,0x214d43],
  [0x515468,0x827f83,0x4ce5bf],[0x80796a,0xb6a78e,0x425b4d],[0xff90bd,0xffe5ca,0xbe68fb],
  [0x76d3cb,0xe2f9ff,0x2099fb]
 ]
 const gravelMaterial=new T.MeshStandardMaterial({roughness:1})
 const pathGeometry=new T.PlaneGeometry(1,1,1,48)
 const grassMaterial=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1})
 const blade=new T.ConeGeometry(.019,.28,3)
 let active=-1
 const horizonArt=new Map()
 const ridgeGeometry=new T.PlaneGeometry(1,1)
 function backdrop(id){
  if(!horizonArt.has(id)){
   horizonArt.set(id,null)
   textureLoader.load('../maps/views/'+id+'.png',tex=>{
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=8
    const mat=new T.MeshBasicMaterial({map:tex,alphaTest:.32})
    const ridge=new T.Mesh(ridgeGeometry,mat)
    const width=[86,68,105,80,62,98,86,108,100,78,70,90,72][id]
    const height=width*tex.image.height/tex.image.width
    ridge.scale.set(width,height,1)
    ridge.position.set(0,height/2-.24,-24)
    horizonArt.set(id,ridge)
    if(active===id)active=-1
   })
  }
  const ridge=horizonArt.get(id)
  if(ridge)land.add(ridge)
  return !!ridge
 }
 // A separate deck and rigging replace the island terrain at Phantom Waters.
 const helmRing=new T.TorusGeometry(.76,.075,8,40)
 const lanterns=[]
 const sailFabric=new T.MeshBasicMaterial({side:T.DoubleSide,alphaTest:.4,color:0x33414a})
 textureLoader.load('textures/ghost-sail.png',map=>{
  map.colorSpace=T.SRGBColorSpace
  sailFabric.map=map
  sailFabric.color.setHex(0xffffff)
  sailFabric.needsUpdate=true
  renderer.shadowMap.needsUpdate=true
 })
 const sailShape=new T.PlaneGeometry(8.6,4.3,30,12)
 const cloth=sailShape.attributes.position
 for(let i=0;i<cloth.count;i++){
  const fullness=1-(cloth.getX(i)/4.3)**2
  cloth.setZ(i,fullness*.53*Math.cos(cloth.getY(i)*Math.PI/4.3))
 }
 sailShape.computeVertexNormals()
 function buildWreck(){
  const oak=0x432e35,iron=0x212431,rope=0x958372
  const timber=(x,y,z,w,h,d)=>surface(box(land,oak,x,y,z,w,h,d),'timber',2,1,0x886775)
  const rail=(x,z)=>beam(land,oak,[x,0,z],[x,1.16,z],.12)
  for(let j=0;j<64;j++){
   const z=j*.5-14
   const width=shipWidth(z)
   surface(box(land,oak,0,-.1,z,2*width,.2,.495),'timber',3,.24,0x937980,j%4)
   if(j%4===0)for(const side of [-1,1]){
    const x=width*side,next=shipWidth(z+2)*side
    rail(x,z)
    beam(land,oak,[x,1.1,z],[next,1.1,z+2],.1)
    beam(land,rope,[x,.55,z],[next,.55,z+2],.035)
    if(j%16===0){
     mesh(land,tube,iron,x,1.55,z,.26,.8,.26)
     const lamp=mesh(land,tube,0x4dffd2,x,1.56,z,.28,.59,.28)
     lamp.material.emissive.setHex(0x40ffc5)
     mesh(land,cone,iron,x,2,z,.4,.37,.4)
     if(j===48||j===16){
      const glow=new T.PointLight(0x38ffc4,18,8)
      glow.position.set(x-side*.45,1.6,z)
      lanterns.push(glow)
      land.add(glow)
     }
    }
   }
  }
  // Stern cabin, green-lit windows and iron-bound door.
  timber(0,2,-11.8,8.1,4,4)
  timber(0,4.15,-11.8,9,.4,4.8)
  timber(0,1.45,-9.72,1.8,2.9,.2)
  for(const y of [.4,2.55])box(land,iron,0,y,-9.56,1.85,.17,.12)
  for(const side of [-1,1]){
   for(let j=0;j<4;j++)box(land,0x4dffd2,side*(1.5+j*.63),2,-9.74,.46,1.6,.12)
   timber(side*2.55,2,-9.61,2.75,.12,.16)
   for(const z of [-6,2,9]){
    const x=side*(shipWidth(z)-1.2)
    timber(x,.46,z,1.65,.82,1.22)
    beam(land,iron,[x-side*.6,.98,z],[x+side*2,1.5,z],.27)
    for(const dz of [-.65,.65])beam(land,iron,[x,.43,z+dz],[x,.43,z+dz+.12],.41)
   }
  }
  for(const z of [-6,6]){
   surface(mesh(land,tube,oak,0,7,z,.35,15,.35),'timber',1,6,0x745447)
   for(const y of [.25,.94,3.7,6,10,13])mesh(land,tube,iron,0,y,z,.405,.19,.405)
   for(const side of [-1,1]){
    beam(land,rope,[0,11,z],[side*4.6,1,z+3],.052)
    beam(land,rope,[0,12,z],[side*4.6,1,z-3],.052)
   }
   if(z>0){
    beam(land,oak,[-4.6,7.35,z+.4],[4.6,7.35,z+.4],.14)
    const sail=new T.Mesh(sailShape,sailFabric)
    sail.position.set(0,5.16,z+.4)
    sail.castShadow=true
    land.add(sail)
    continue
   }
   beam(land,oak,[-6,9,z],[6,9,z],.15)
   // Ragged sail with uneven, bowed strips.
   for(let j=-15;j<=15;j++){
    const length=4.7+.7*Math.cos(j*.36)-((j*17+60)%5)*.26
    const strip=box(land,j%2?0x34454a:0x304045,j*.36,8.95-length/2,z+.05,.37,length,.07)
    strip.rotation.x=-.12
   }
  }
  const wheel=new T.Mesh(helmRing,materials.get(oak))
  wheel.position.set(0,1.45,-3)
  land.add(wheel)
  timber(0,.7,-3.2,.3,1.5,.34)
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4
   beam(land,0xad8153,[0,1.45,-3],[Math.sin(a),1.45+Math.cos(a),-3],.046)
  }
 }
 function build(id){
  active=id
  for(const child of land.children)if(child.isInstancedMesh)child.dispose()
  land.clear()
  renderer.shadowMap.needsUpdate=true
  lanterns.length=0
  if(id===cursedShip)return buildWreck()
  const detailed=backdrop(id)
  const [grass,sand,leaf]=palettes[id]
  let seed=283+id
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  // Vary the outlying coves and headlands while keeping the pier accessible.
  const coves=[[1,1],[3,.65],[5,1],[2,.8],[1,.45],[4,.65],[6,.8],[4,1.2],[7,.55],[2,1],[3,.7],[5,.9],[8,.5]]
  const [lobes,rise]=coves[id]
  for(let j=0;j<lobes;j++){
   const a=(j+.5)*Math.PI/lobes
   const x=Math.cos(a)*27,z=-Math.sin(a)*13
   mesh(land,sphere,sand,x,-.5,z,6+random()*6,rise,5+random()*5)
  }
  // A flat walking surface with a sloping shoreline and a dry central clearing.
  const beachFloor=mesh(land,tube,sand,0,-.37,0,34,.7,14.8)
  const soil=mesh(land,tube,grass,0,-.11,-1,29,.22,11.2)
  if([6,9].includes(id)){
   surface(beachFloor,'rock',10,5,0xcac3cf)
   surface(soil,'rock',10,4,id===6?0xb68978:0xc0bbd2)
  }else if(![2,7,11,12].includes(id)){
   surface(beachFloor,'sand',12,6)
   if([4,5].includes(id))surface(soil,'sand',10,5,id===5?0xffce88:0xfff5db)
   else surface(soil,'grass',15,6,id===8?0x729887:0xd8e6bb)
  }
  for(let i=0;i<42;i++){
   const a=i*2.4,x=Math.cos(a)*31,z=Math.sin(a)*13
   if(Math.abs(x)<4&&z>0)continue
   const r=.35+random()*1.3
   const rock=mesh(land,sphere,i%3?sand:grass,x,-.23,z,r*1.7,r*.55,r)
   rock.rotation.y=a
   if(id!==11)surface(rock,'rock',2,1,id===6?0x9c8880:0xffffff)
  }
  // Low foothills bridge the walkable beach and the distant skyline.
  if(detailed){
   for(let i=0;i<22;i++){
    const x=30*Math.sin(i*2.4),z=-12-random()*4
    const height=.4+random()*2.2
    const boulder=mesh(land,sphere,sand,x,-.25,z,2+random()*4,height,3)
    boulder.rotation.y=i*.82
    if([2,7].includes(id))boulder.material=materials.get(sand)
    else if(id!==11)surface(boulder,[1,4,5].includes(id)?'sand':'rock',3,1)
   }
  }
  // Small clustered stones and plants break up the sand at walking height.
  const pebbles=new T.InstancedMesh(sphere,gravelMaterial,460)
  const dummy=new T.Object3D()
  for(let i=0;i<pebbles.count;i++){
   const angle=random()*Math.PI*2,r=Math.sqrt(random())
   const x=Math.cos(angle)*r*28,z=Math.sin(angle)*r*10-1
   const plant=i%4===0&&Math.abs(x)>3
   const size=.02+random()*.095
   dummy.position.set(x,0,z)
   dummy.scale.set(size,plant?size*3:size*.33,size*.75)
   dummy.rotation.y=angle
   dummy.updateMatrix()
   pebbles.setMatrixAt(i,dummy.matrix)
   pebbles.setColorAt(i,new T.Color(plant?leaf:i%3?grass:sand).multiplyScalar(.55+random()*.65))
  }
  pebbles.receiveShadow=true
  land.add(pebbles)
  const bend=[3,-4,2,0,-5,4,-3,5,-4,2,0,3,-2][id]
  // One continuous UV strip keeps the trail texture aligned around bends.
  const path=mesh(land,pathGeometry,sand,0,.018,0,1,1,1)
  const vertices=pathGeometry.attributes.position
  for(let j=0;j<=48;j++){
   const t=j/48
   const center=Math.sin(t*3.2)*bend
   for(let side=0;side<2;side++){
    vertices.setXYZ(j*2+side,center+(side?-1:1)*(1.22+random()*.24),0,7-14*t)
   }
  }
  vertices.needsUpdate=true
  pathGeometry.computeVertexNormals()
  pathGeometry.computeBoundingSphere()
  if(![2,6,7,9,11,12].includes(id))surface(path,'sand',1,5)
  if([0,1,3,8,10].includes(id)){
   const grassBlades=new T.InstancedMesh(blade,grassMaterial,3600)
   for(let j=0;j<grassBlades.count;j++){
    const t=random(),side=random()<.5?-1:1
    const x=Math.sin(t*3.2)*bend+side*(1.34+random()**2*12)
    const height=.25+random()*.78
    dummy.position.set(x,height*.13,7-14*t)
    dummy.scale.set(1,height,1)
    dummy.rotation.set(random()-.5,random()*6,random()-.5)
    dummy.updateMatrix()
    grassBlades.setMatrixAt(j,dummy.matrix)
    grassBlades.setColorAt(j,new T.Color(j%3?0x819637:0xb5ae58).multiplyScalar(.4+random()*.7))
   }
   grassBlades.receiveShadow=true
   land.add(grassBlades)
  }
  // Boardwalk rises from the beach. Match the player's eye height to each plank.
  for(let j=0;j<36;j++){
   const z=7+j*.5
   const plank=box(land,j%2?0xb57748:0xcc9156,0,pierHeight(z+28)-.07,z,3.6,.14,.486)
   plank.rotation.x=z<11?-.28:0
   surface(plank,'timber',1,.235,j%2?0xd3c4b1:0xf4e6d8,j%4)
   for(const side of [-1,1])mesh(land,tube,0x434041,side*1.48,pierHeight(z+28)+.005,z,.035,.016,.035)
  }
  for(const side of [-1,1])for(let z=7;z<=25;z+=3){
   const y=pierHeight(z+28)
   surface(mesh(land,tube,0x63402e,side*1.76,y-.65,z,.135,3.4,.135),'timber',1,3,0xa6846a)
   mesh(land,tube,0xf4cf96,side*1.76,y+.88,z,.148,.14,.148)
   if(z<25){
    const point=t=>[side*1.76,y+.83+t*(pierHeight(z+31)-y)-.23*Math.sin(t*Math.PI),z+3*t]
    for(let k=0;k<6;k++)beam(land,0xd8ab73,point(k/6),point((k+1)/6),.034)
   }
  }
  function tree(x,z,height){
   const palm=[1,3,4,5].includes(id)
   if(foliage[+palm]&&[0,1,2,3,4,5,10].includes(id) ){
    const tree=new T.Sprite(foliage[+palm])
    tree.position.set(x,height*.485,z)
    tree.scale.set(height*(x>0?-1:1),height,1)
    land.add(tree)
    return
   }
   beam(land,0x745139,[x,0,z],[x,height*.8,z],.22)
   if(id===8){
    for(let k=-2;k<=2;k++){
     mesh(land,sphere,leaf,x+k,height*.76,z,2.1,1.5,2)
     beam(land,0x517f59,[x+k,height*.75,z+1],[x+k,height*.25,z+1],.14)
    }
   }else if(id===11){
    mesh(land,sphere,random()>.5?0xff546b:0x47e6ce,x,height*.8,z,1.5,1.5,.55)
    for(let j=0;j<12;j++){
     const a=j*.6
     mesh(land,sphere,0xfff5de,x+Math.cos(a)*j*.1,height*.8+Math.sin(a)*j*.1,z+.48,.19,.19,.12)
    }
   }else if(palm){
    for(let j=0;j<7;j++){
     const a=j*6.28/7
     const frond=mesh(land,sphere,j%2?leaf:0x61b947,x+Math.cos(a)*1.45,height*.78,z+Math.sin(a)*1.45,2.2,.24,.65)
     frond.rotation.set(0,-a,-.23,'YXZ')
    }
   }else for(let j=0;j<3;j++){
    const r=height*(.32-j*.05)
    mesh(land,cone,id===2&&j>0?0xffffff:leaf,x,height*(.43+j*.21),z,r,height*.52,r)
   }
  }
  const treeCount=[35,12,9,13,4,3,16,12,17,0,4,14,0][id]
  for(let i=0;i<treeCount;i++){
   const x=random()*54-27,z=-10+random()*4
   const height=4+random()*6
   if(detailed&&[6,7].includes(id))continue
   if(id===7){
    box(land,i%2?0x94daff:0xd6fcff,x,height*.57,z,4,height*1.3,5).rotation.z=(random()-.5)*.48
   }else if(id===6){
    mesh(land,cone,id===6?0x513c42:0x9ce5ff,x,height*.5,z,5,height,5)
   }else if(![9,12].includes(id)&&Math.abs(x)>5)tree(x,z,height)
  }
  for(const x of [-23,23])if(![6,7,9,12].includes(id))tree(x,2,7)
  if(id===0&&!detailed){
   // Forest lookout with a timber ladder.
   for(const x of [-2,2])for(const z of [-9,-5])beam(land,0x543529,[x,0,z],[x*.75,10,z],.22)
   for(let j=0;j<12;j++)box(land,0xd99b55,0,j*.68,-4.6,2,.16,.16)
   for(const x of [-1,1])box(land,0x7b472b,x,4,-4.6,.13,8,.13)
   box(land,0xa75728,0,9,-7,5,2.3,5)
   box(land,0xffdf95,0,9.3,-7,5.1,.84,5.1)
   mesh(land,cone,0x273b38,0,11,-7,4,2,4)
  }
  if(id===1){
   for(const x of [-9,4,13]){
    mesh(land,tube,0xfff1ca,x,1.7,-3,.09,3.4,.09)
    mesh(land,cone,x===4?0xff7042:0xffb332,x,3.4,-3,2.8,1.4,2.8)
    box(land,0xfff2ba,x,.3,-2,1.6,.18,3).rotation.x=.18
   }
  }
  if(id===2){
   if(!detailed)for(const x of [-17,0,14]){
    mesh(land,cone,0x567597,x,6,-14,10,14,10)
    mesh(land,cone,0xf7ffff,x,10,-14,4.6,6.4,4.6)
   }
   mesh(land,sphere,0xd3f5ff,0,0,-6,5,4,5)
   box(land,0x92cfe9,0,1,-1.6,3,2.4,3)
   box(land,0x18365e,0,.95,-.06,2,1.9,.1)
  }
  if(id===4){
   for(const x of [-5,5])beam(land,0x624124,[x,0,-4],[x,5,-4],.16)
   for(let j=-5;j<5;j++)beam(land,0xffedd2,[j,1.3+j*j*.08,-4],[j+1,1.3+(j+1)**2*.08,-4],.22)
  }
  if([3,10].includes(id)&&!detailed){
   for(const x of (id===3?[-11,0,11]:[0])){
    const width=id===10?13:6
    const wall=box(land,id===10?0x7a837a:0xb86942,x,2,-8,width,4,5)
    surface(wall,'timber',3,2,id===10?0x99b6ae:0xf5c099)
    box(land,id===2?0xe9f9ff:0x623438,x,4.15,-8,width+1,.55,6)
    if(id!==10){
     for(const side of [-1,1]){
      box(land,id===2?0xe6f6ff:0x963e2c,x+side*1.8,4.95,-8,4.15,.24,6.4).rotation.z=-side*.38
      box(land,0x64361f,x+side*2.87,2,-5.38,.2,4,.2)
      box(land,0x64361f,x+side*width*.31,2,-5.31,.09,1.65,.12)
      box(land,0x64361f,x+side*width*.31,2,-5.31,1.6,.09,.12)
     }
     box(land,0x683729,x,4.85,-8,5,1.2,5)
     box(land,0x683729,x,5.4,-8,2.2,.55,5)
     box(land,0x824c36,x+1.8,5.4,-8,.64,2,.72)
    }
    box(land,0x342932,x,1.3,-5.45,1.5,2.6,.15)
    for(const side of [-1,1]){
     box(land,id===10?0x1d363c:0xffce69,x+side*width*.31,2,-5.4,width*.23,1.5,.1)
     if(id===10)box(land,0x694437,x+side*4,2,-5.25,3.8,.34,.16).rotation.z=side*.4
    }
    if(id===10)for(let i=-6;i<=6;i++)box(land,i%2?0x923535:0xf4bf86,i,3.55,-5,1,.55,1.8)
   }
  }
  if(id===3){
   if(!detailed){
   beam(land,0x583424,[4,0,-3],[4,10,-3],.11)
   box(land,0x141a2b,5.7,9,-3,3.4,1.8,.07)
   for(const tilt of [-.52,.52])box(land,0xfff3d2,5.7,9,-2.94,2,.17,.08).rotation.z=tilt
   }
   for(const x of [-5,-4,5]){
    surface(mesh(land,tube,0x90512a,x,.71,-2,.48,1.42,.48),'timber',2,1)
    for(const y of [.18,1.22])mesh(land,tube,0x383637,x,y,-2,.5,.1,.5)
   }
  }
  if(id===5){
   for(const x of [-17,-8,4,15])mesh(land,sphere,0xf4b557,x,-1,-15,14,5+random()*6,9)
   mesh(land,tube,0x20c3d3,-6,.03,-3,6,.05,3.5)
   tree(-10,-6,9)
   tree(-13,-3,7)
  }
  if(id===6&&!detailed){
   surface(mesh(land,cone,0x302834,0,8,-12,12,18,10),'rock',8,4,0xa89698)
   for(let i=0;i<6;i++)beam(land,0xff5924,[0,17,-12],[i*2-5,0,-2],.33)
   mesh(land,sphere,0xffaa38,0,17,-12,1.3,.7,1.3)
  }
  if(id===8){
   for(const x of [-12,8])mesh(land,tube,0x234e62,x,.035,1,6,.07,4)
   for(let j=0;j<30;j++)mesh(land,tube,0x709e4e,(j%2?8:-12)+random()*6-3,.11,random()*4-1,.3,.03,.3)
  }
  if(id===8)for(let j=0;j<65;j++)mesh(land,sphere,0xf6ff80,random()*42-21,random()*4,-random()*9,.075,.075,.075)
  if(id===11){
   for(const x of [-3,3]){
    for(let i=0;i<9;i++)mesh(land,tube,i%2?0xfb3355:0xfff9f2,x,i+.5,-3,.55,1,.55)
   }
   for(let i=0;i<=14;i++){
    const a=i*Math.PI/14
    mesh(land,sphere,i%2?0xfb3355:0xfff9f2,3*Math.cos(a),9+3*Math.sin(a),-3,.64,.64,.64)
   }
  }
  if(id===12&&!detailed){
   for(let j=0;j<14;j++){
    const a=j*2.4
    const x=Math.sin(a)*(4+random()*5),z=Math.cos(a)*4-7
    beam(land,0x77dfff,[0,8,-7],[x,10+random()*4,z],.18)
   }
   mesh(land,tube,leaf,0,4,-7,2.4,8,2.4)
   mesh(land,tube,0xf8ffff,0,4,-7,2.46,2,2.46)
   mesh(land,tube,0x1247ae,0,13,-7,1.45,1.5,1.45).rotation.z=.4
   for(let j=0;j<45;j++)mesh(land,sphere,0x9aefff,random()*12-6,8+random()*6,-7+random()*4,.23,.48,.23)
  }
 }
 const water=new T.Mesh(new T.PlaneGeometry(190,190,96,96),new T.ShaderMaterial({
  transparent:true,uniforms:{time:{value:0}},
  vertexShader:`uniform float time; varying float crest; varying vec2 coords;
  void main(){vec3 p=position;coords=p.xy;crest=sin(p.x*1.6+time)*cos(p.y*2.+time*.7)+.4*sin(p.y*4.-time);
  p.z+=crest*.07;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float time; varying float crest; varying vec2 coords;
  void main(){
   float ripples=sin(coords.y*12.+time*2.+sin(coords.x*6.))+sin(coords.x*8.+coords.y*19.-time);
   float wave=smoothstep(.55,1.5,crest+.24*ripples);
   float shore=length(coords/vec2(34.,14.8));
   float foam=(1.-smoothstep(.0,.065,abs(shore-1.+.016*ripples)))*.75;
   vec3 sea=mix(vec3(.03,.64,.67),vec3(.015,.23,.39),smoothstep(1.,2.1,shore));
   gl_FragColor=vec4(mix(sea,vec3(.83,.98,1.),foam+.4*wave),.36+.32*wave+.3*foam);
  }`
 }))
 water.rotation.x=-Math.PI/2;water.position.y=-.23
 land.add(water)
 const tackle=makeTackle(T,camera)
 function paint(now,p,horizon,f,light){
  if(light){
   sun.intensity=.3+light.daylight*2
   ambient.intensity=1.1+.65*light.daylight
   sun.color.setRGB(1,1-.38*light.twilight,.94-.59*light.twilight)
   ambient.color.setRGB(.56+.28*light.daylight,.72+.2*light.daylight,1)
   const ridge=horizonArt.get(s.place)
   if(ridge)ridge.material.color.setRGB(.45+.55*light.daylight,.55+.45*light.daylight,.8+.2*light.daylight)
  }
  if(renderer.getContext().isContextLost())return false
  const scale=Math.min(Math.max(1.25,devicePixelRatio||1),2,Math.sqrt(5200000/(w*h)))
  const width=Math.round(w*scale),height=Math.round(h*scale)
  if(renderer.domElement.width!==width||renderer.domElement.height!==height)renderer.setSize(width,height,false)
  land.visible=!!p
  if(p&&active!==s.place){build(s.place);land.add(water)}
  const aboardWreck=p&&s.place===cursedShip
  scene.fog.density=aboardWreck ? .035:.006
  if(aboardWreck){
   sun.intensity=.46
   ambient.color.setHex(0x7bafce)
   for(const lamp of lanterns)lamp.intensity=22+4*Math.sin(now*.004+lamp.position.z)
  }
  water.material.uniforms.time.value=now*.002
  camera.position.set(p?p.x*90-45:0,p?1.68+(!aboardWreck&&Math.abs(p.x-.5)<.016?pierHeight(p.y*60):0)+.045*Math.sin(p.steps):3,p?p.y*60-28:0)
  camera.rotation.y=p?-p.angle:0
  camera.fov=2*Math.atan(h/(2*f))*180/Math.PI
  camera.setViewOffset(w,h,0,h/2-horizon,w,h)
  tackle.update(now,horizon,f,camera.position.y)
  renderer.render(scene,camera)
  ctx.drawImage(renderer.domElement,0,0,w,h)
  return true
 }
 return {palettes,paint,tip:tackle.tip,hasBackdrop:id=>!!horizonArt.get(id)}
})()
