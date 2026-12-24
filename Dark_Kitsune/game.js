'use strict'
const $=s=>document.querySelector(s), T=THREE, scene=new T.Scene()
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
renderer.setClearColor(0x0b142d)
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,150)
camera.position.set(0,44,39)
camera.lookAt(0,0,0)
function resize(){
  const h=Math.max(27,36*innerHeight/innerWidth),w=h*innerWidth/innerHeight
  Object.assign(camera,{left:-w/2,right:w/2,top:h*.56,bottom:-h*.44})
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.setSize(innerWidth,innerHeight)
}
onresize=resize
resize()
scene.add(new T.HemisphereLight(0xddeaff,0x988293,1.36))
const moon=new T.DirectionalLight(0xffebcd,2.28)
moon.position.set(-10,15,-6)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
moon.castShadow=true
moon.shadow.mapSize.set(1536,1536)
Object.assign(moon.shadow.camera,{left:-21,right:21,top:18,bottom:-18,near:.1,far:48})
moon.shadow.camera.updateProjectionMatrix()
moon.shadow.normalBias=.035
moon.shadow.autoUpdate=false
scene.add(new T.DirectionalLight(0xbddfff,.56).translateZ(5))
scene.add(moon)
const box=new T.BoxGeometry(),ball=new T.DodecahedronGeometry(.5),cone=new T.ConeGeometry(.5,1,6)
const ring=new T.TorusGeometry(1,.045,5,32)
const mats={}
function group(parent,x,y,z){
  const g=new T.Group()
  parent.add(g)
  g.position.set(x,y,z)
  return g
}
function mesh(parent,geo,color,x,y,z,w,h=w,d=w){
  const lit=color.startsWith('#')
  const mat=mats[color]??=new (lit?T.MeshLambertMaterial:T.MeshBasicMaterial)({color:lit?color:'#'+color})
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  m.scale.set(w,h,d)
  parent.add(m)
  return m
}
function flat(g,geo,c,x,y,z,r){
  const m=mesh(g,geo,c,x,y,z,r)
  m.rotation.x=-Math.PI/2
  return m
}
const rand=(a,b)=>a+Math.random()*(b-a)
// Paint surface detail once, outside the animation loop.
function texture(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  return map
}
const shade=texture(64,64,ctx=>{
  const fade=ctx.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'rgba(9,5,18,.84)')
  fade.addColorStop(.5,'rgba(10,8,24,.46)')
  fade.addColorStop(1,'rgba(10,8,24,0)')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,64,64)
})
const shadowMat=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
const plane=new T.PlaneGeometry()
function contact(parent,width,depth){
  const m=new T.Mesh(plane,shadowMat)
  m.rotation.x=-Math.PI/2
  m.scale.set(width,depth,1)
  m.position.set(.14,.024,.08)
  parent.add(m)
}
function grain(kind){
  return texture(1536,864,(ctx,w,h)=>{
    ctx.fillStyle='#c7c7c7'
    ctx.fillRect(0,0,w,h)
    for(let i=0;i<430;i++){
      const x=rand(0,w),y=rand(0,h),r=rand(20,185)
      const cloud=ctx.createRadialGradient(x,y,0,x,y,r)
      cloud.addColorStop(0,i%2?'#ffffff55':'#00000024')
      cloud.addColorStop(1,'#88888800')
      ctx.fillStyle=cloud
      ctx.fillRect(x-r,y-r,2*r,2*r)
    }
    if(kind==='stone'){
      for(let y=0;y<h;y+=48)for(let x=y%96?-48:0;x<w;x+=96){
        ctx.strokeStyle='#00000040'
        ctx.strokeRect(x,y,96,48)
        ctx.fillStyle='rgba(255,255,255,'+Math.random()*.25+')'
        ctx.fillRect(x+1,y+1,94,46)
      }
    }
    for(let i=0;i<45000;i++){
      const x=rand(0,w),y=rand(0,h)
      ctx.strokeStyle=i%2?'#ffffff68':'#00000038'
      ctx.beginPath()
      ctx.moveTo(x,y)
      if(kind==='water')ctx.lineTo(x+rand(2,29),y+rand(-1,1))
      else ctx.lineTo(x+rand(-2,2),y-(kind==='grass'?rand(2,9):1))
      ctx.stroke()
    }
    const edge=ctx.createRadialGradient(w/2,h/2,220,w/2,h/2,w*.58)
    edge.addColorStop(0,'#00000000')
    edge.addColorStop(1,'#00000077')
    ctx.fillStyle=edge
    ctx.fillRect(0,0,w,h)
  })
}
const terrain={}
const water=mesh(scene,plane,'182749',0,-1.25,0,84,52,1)
water.rotation.x=-Math.PI/2
water.material.map=grain('water')
water.material.map.wrapS=T.RepeatWrapping
water.receiveShadow=true
mesh(scene,box,'#212245',0,-1,0,30,1.8,17)
const ground=mesh(scene,box,'#255255',0,-.24,0,30,.48,17)
ground.receiveShadow=true
for(const r of [1.75,1.9]) flat(scene,ring,'#356769',0,.021,0,r)
const trunk=new T.CylinderGeometry(.13,.24,1,9)
const crown=new T.IcosahedronGeometry(.5,1)
// Batch the shoreline and blossom clusters to keep draw calls low.
function scatter(parent,geometry,material,count,place){
  const batch=new T.InstancedMesh(geometry,material,count)
  const point=new T.Object3D()
  for(let i=0;i<count;i++){
    place(point,i)
    point.updateMatrix()
    batch.setMatrixAt(i,point.matrix)
    batch.setColorAt(i,new T.Color().setScalar(rand(.59,1.32)))
  }
  batch.receiveShadow=true
  parent.add(batch)
}
const rock=new T.MeshLambertMaterial({color:0x655e70,flatShading:true})
scatter(scene,ball,rock,210,(point,i)=>{
  const sign=i%2?1:-1
  const edge=rand(0,47)
  const offset=rand(.08,.66)
  point.position.set(edge<30?edge-15:sign*(15+offset),rand(-.98,-.58),edge<30?sign*(8.5+offset):edge-38.5)
  point.rotation.y=rand(0,6)
  point.scale.set(rand(.8,2),rand(1.12,1.86),rand(.82,1.68))
})
const haloMaterial=new T.SpriteMaterial({color:0xffffff,blending:T.AdditiveBlending,depthWrite:false})
haloMaterial.map=texture(64,64,ctx=>{
  const fade=ctx.createRadialGradient(32,32,0,32,32,32)
  fade.addColorStop(0,'#ffffffcc')
  fade.addColorStop(.35,'#fff6da48')
  fade.addColorStop(1,'#ffcc7700')
  ctx.fillStyle=fade
  ctx.fillRect(0,0,64,64)
})
function tree(x,z){
  const g=group(scene,x,0,z)
  g.rotation.y=rand(-.75,.75)
  g.scale.setScalar(rand(.87,1.14))
  mesh(g,trunk,'#51313c',0,.48,0,1,3.3,1)
  for(const s of [-1,1])mesh(g,trunk,'#51313c',s*.46,1.5,0,.56,1.48,.56).rotation.z=-s*.82
  for(let j=0;j<12;j++){
    const a=j*2.4,r=Math.sqrt(j/12)*1.23
    mesh(g,crown,j<3?'#ff83ac':j>8?'#c74480':'#e55a91',r*Math.cos(a),3-r*.86,r*Math.sin(a),rand(1.3,2),1.28,1.65)
  }
  scatter(g,ball,mats['#ff83ac'],190,point=>{
    const a=rand(0,Math.PI*2),r=Math.sqrt(Math.random())*1.86
    point.position.set(r*Math.cos(a),3.61-.42*r*r+rand(-.22,.19),r*Math.sin(a))
    point.scale.setScalar(rand(.12,.48))
    point.rotation.y=a
  })
}
function lantern(x,z){
  const g=group(scene,x,0,z)
  mesh(g,box,'#342447',0,.4,0,.35,.8,.35)
  mesh(g,box,'ffca75',0,.95,0,.48,.55,.48)
  const glow=new T.Sprite(haloMaterial)
  glow.position.set(0,.99,.22)
  glow.scale.set(2.6,2.6,1)
  g.add(glow)
  mesh(g,cone,'#302342',0,1.42,0,1,.48,1)
}
const grove=group(scene,0,0,0)
const firstDecoration=scene.children.length
for(const s of [-1,1]){
  for(const z of [-8,-3,3,8]) tree(15.5*s,z)
  for(const x of [5,9,13]) tree(x*s,-9.4)
  for(const z of [-6,0,6]) lantern(14.7*s,z)
  for(const x of [4,11]) lantern(x*s,8.4)
  mesh(scene,box,'#df4353',s*1.9,1.55,-8.6,.38,3.1,.38)
  lantern(s*2.7,-8.2)
}
mesh(scene,box,'#ef5354',0,2.25,-8.6,5,.22,.22)
mesh(scene,box,'#ef5354',0,3,-8.6,5.8,.42,.55)
mesh(scene,box,'#291f39',0,3.35,-8.6,6.4,.3,.8)
grove.add(...scene.children.slice(firstDecoration))
const castle=group(scene,0,0,0), desert=group(scene,0,0,0), cavern=group(scene,0,0,0)
const landmarks={'Royal Castle':castle,'Sun Pyramids':desert,'Crystal Cave':cavern}
const pyramid=new T.ConeGeometry(.71,1,4)
const gem=new T.OctahedronGeometry(.5)
// Keep the landmarks beyond the race boundaries.
mesh(castle,box,'#535577',0,.25,-10,31,2.8,1)
for(let x=-15;x<=15;x++) mesh(castle,box,'#8284ad',x,1.9,-10,.6,.55,1)
mesh(castle,box,'#30223f',0,1,-9.4,3,2.5,.25)
for(let x=-1;x<=1;x+=.5) mesh(castle,box,'#be8846',x,1,-9.2,.09,2.4,.1)
function tower(x,z,h){
  const g=group(castle,x,0,z)
  mesh(g,box,'#8582a4',0,(h-2)/2,0,2,h+2,2)
  mesh(g,box,'#c5bcd2',0,h,0,2.4,.42,2.4)
  mesh(g,cone,'#5840a0',0,h+1.2,0,3.6,2.4,3.6)
  mesh(g,box,'ffd685',0,h+2.6,0,.08,1.2,.08)
  mesh(g,box,'#fb3868',.56,h+3,0,1.1,.55,.09)
  for(const dx of [-.45,.45]) mesh(g,box,'ffdf86',dx,h-.9,1.01,.25,.7,.08)
}
for(const sign of [-1,1]){
  tower(sign*2.5,-9.8,4)
  tower(sign*10,-10,3)
  mesh(castle,box,'#535577',sign*16,-.5,0,1,3,20)
  for(const z of [-9,-2,6]) tower(sign*16,z,2.6)
  for(const [x,z,size] of [[6,-12,7],[13,-11,5],[17,-2,4],[17,6,4]]){
    const g=group(desert,sign*x,0,z)
    mesh(g,pyramid,'#d78741',0,size*.28,0,size,size*.75,size).rotation.y=Math.PI/4
    mesh(g,pyramid,'ffdf73',0,size*.59,0,size*.21,size*.16,size*.21).rotation.y=Math.PI/4
  }
  for(const z of [-8,-4,1,5,8]){
    mesh(desert,box,'#ab5c35',sign*15.6,0,z,.85,3,.85)
    mesh(desert,box,'#ffcc69',sign*15.6,1.55,z,1.1,.3,1.1)
  }
}
for(const x of [-15,-10,-5,0,5,10,15]){
  const z=Math.abs(x)===15?[-10,-5,0,5,9]:[-10]
  for(const depth of z){
    const g=group(cavern,x===15?16:x===-15?-16:x,0,depth)
    mesh(g,ball,'#453576',0,-.5,0,4,3,2.8)
    for(const j of [-1,0,1]){
      mesh(g,gem,j===0?'#62faff':j<0?'#ae75ff':'#488dff',j,1.3,0,1.6,j?3.5:5,1.6).rotation.z=-j*.45
    }
  }
}
const harbor=group(scene,0,0,0),cove=group(scene,0,0,0)
const cupcakes=group(scene,0,0,0),meadow=group(scene,0,0,0)
Object.assign(landmarks,{'Neon Harbor':harbor,'Coral Cove':cove,'Cupcake Hills':cupcakes,'Daisy Meadow':meadow})
const rushArena=landmarks['Kitsune Rush']=group(scene,0,0,0)
const sceneryGroups=[grove,...Object.values(landmarks)]
const cylinder=new T.CylinderGeometry(.5,.5,1,16)
const signalLights=[]
// Roof bands and window strips keep the skyline readable from above.
for(let i=-9;i<=9;i++){
  const h=2.1+((i+9)*7%11)*.35
  const tower=group(harbor,i*2.05,-1.22,-11.3-Math.abs(i%2))
  const neon=['51edff','ff57c4','b595ff'][(i+9)%3]
  mesh(tower,box,'#5789bc',0,h/2,0,1.83,h,2.16)
  mesh(tower,box,neon,0,h,0,1.87,.095,2.2)
  mesh(tower,box,'#88bed9',0,h+.15,0,1.52,.24,1.8)
  for(let y=1;y<h-.3;y+=.62)mesh(tower,box,neon,0,y,1.09,1.33,.11,.03)
  if(i%3===0){
    mesh(tower,box,'#7765aa',0,h+.78,0,.065,1.13,.065)
    signalLights.push(mesh(tower,ball,'ff406e',0,h+1.36,0,.17))
  }
}
const beacon=group(cove,0,0,-10.4)
mesh(beacon,ball,'#9a716d',0,-.78,0,5.6,2.5,3.5)
for(let i=0;i<5;i++)mesh(beacon,cylinder,i%2?'#eb4634':'#ffefc9',0,.48+i*.67,0,1.85-i*.16,.68,1.85-i*.16)
mesh(beacon,cylinder,'#294257',0,3.62,0,1.93,.23,1.93)
mesh(beacon,cylinder,'fff099',0,4.09,0,1.1,.74,1.1)
mesh(beacon,cone,'#d33f34',0,4.88,0,2,.97,2)
const capGeo=new T.SphereGeometry(.5,16,8,0,Math.PI*2,0,Math.PI/2)
const wrapper=new T.CylinderGeometry(1.74,1.22,1.9,18)
for(const sign of [-1,1]){
  for(const z of [-7,-2,3,8]){
    const dock=group(harbor,sign*16,-.3,z)
    mesh(dock,box,'#1b2148',0,0,0,2.1,1.8,4.91)
    mesh(dock,box,sign<0?'40eaff':'fb54d2',0,.94,0,1.85,.1,4.55)
    mesh(dock,box,'#322e66',0,1.02,0,1.6,.1,4.31)
    for(const dz of [-1,0,1])mesh(dock,box,'a5faff',0,1.095,dz,.62,.06,.12).rotation.y=sign*.55
  }
  for(const [x,z] of [[5,-10],[11,-10],[16.7,-7],[16.8,0],[16.7,6]]){
    const palm=group(cove,sign*x,0,z)
    mesh(palm,ball,'#f6cd87',0,-.94,0,4.3,2.22,3.8)
    mesh(palm,trunk,'#a45635',.24*sign,1.2,0,.96,2.63,.96).rotation.z=-sign*.21
    for(let j=0;j<8;j++){
      const leaf=group(palm,.5*sign,2.45,0)
      leaf.rotation.y=j*Math.PI/4
      mesh(leaf,crown,j%2?'#1ba17b':'#65ce67',0,.04,.76,.62,.23,1.86).rotation.x=j%2?.31:-.18
    }
    for(let j=0;j<3;j++)mesh(palm,ball,'#854727',.5*sign+.23*(j-1),2.2,.19,.31)
    for(let j=0;j<4;j++)mesh(palm,gem,'#fa7668',-.86*sign,.33,.29*j,.32,1.04,.35).rotation.z=sign*(.2+j*.16)
  }
  for(const [x,z,h] of [[4,-12,4.8],[12,-12,3],[18,-5,3.5],[18,5,2.8]]){
    const cake=group(cupcakes,sign*x,-1.2,z)
    cake.scale.setScalar(.7+h*.13)
    mesh(cake,wrapper,'#eda85c',0,.95,0,1)
    mesh(cake,capGeo,x===12?'#ad89fa':z>0?'#6dddbf':'#ff90bc',0,1.88,0,3.8,2.8,3.8)
    mesh(cake,ball,'#ff3156',0,3.42,0,.76)
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6
      mesh(cake,box,j%2?'fff4bd':'95ffff',1.19*Math.cos(a),2.98,1.19*Math.sin(a),.14,.13,.34).rotation.y=a*2
    }
  }
  for(let i=0;i<14;i++){
    const x=i<6?1.4+i*2.65:16.5+(i%2)*.65
    const z=i<6?-10.4-i%2:-9+(i-6)*2.5
    const cap=group(meadow,sign*x,0,z),size=.75+(i*7%5)*.21
    cap.scale.setScalar(size)
    mesh(cap,ball,'#72be59',0,-.76,0,2.8,2.17,2.54)
    mesh(cap,trunk,'#539b45',0,.85,0,.65,1.47,.65)
    const flower=group(cap,0,1.6,0)
    flower.rotation.x=.48
    mesh(flower,ball,'#ffb72b',0,.08,0,.81,.48,.81)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      mesh(flower,crown,i%3?'#fffdf4':'#ffabd0',.66*Math.sin(a),0,.66*Math.cos(a),.52,.26,1.04).rotation.y=a
    }
  }
}
function driftingLights(parent,color,count){
  const positions=[]
  for(let i=0;i<count;i++){
    const side=i%2?1:-1
    positions.push(side*(i%3?rand(15.5,20):rand(0,15)),rand(0,4),i%3?rand(-9,9):rand(-13,-9))
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const lights=new T.Points(geometry,new T.PointsMaterial({color,size:8,map:haloMaterial.map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  parent.add(lights)
  return lights
}
// Face the mascot toward the elevated race camera.
const rushFox=group(rushArena,0,1.1,-10.55)
rushFox.rotation.x=-.8
const rushTails=[],rushTrails=[]
for(let i=-4;i<=4;i++){
  const tail=group(rushFox,0,-.28,-.52)
  tail.rotation.z=i*.4
  mesh(tail,crown,i%2?'#127bff':'#08e8ff',0,2,0,1.16,3.15,.85)
  mesh(tail,cone,'#fff0c2',0,3.59,0,.8,1.02,.64).rotation.z=-.15
  rushTails.push(tail)
}
mesh(rushFox,crown,'#00dfff',0,0,0,3.22,2.64,1.62)
for(const s of [-1,1]){
  mesh(rushFox,cone,'#00dfff',s*1.02,1.15,0,1.32,1.9,.87).rotation.z=-s*.27
  mesh(rushFox,cone,'90faff',s*1.05,1.23,.27,.8,1.19,.47).rotation.z=-s*.27
  mesh(rushFox,crown,'#fff2cf',s*.59,-.49,.5,1.84,1.27,.75).rotation.z=s*.33
  mesh(rushFox,ball,'351833',s*.62,.13,.814,.38,.55,.2)
  mesh(rushFox,ball,'ffffff',s*.62-.05,.23,.914,.12)
  mesh(rushFox,crown,'ff9279',s*.96,-.21,.877,.42,.17,.08)
}
mesh(rushFox,ball,'391932',0,-.32,.93,.31,.2,.17)
mesh(rushFox,gem,'fff0aa',0,.74,.67,.29,.57,.13)
const rushBanner=texture(1024,160,(ctx,w,h)=>{
  ctx.fillStyle='#273b77'
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#fff9df'
  for(let x=0;x<4;x++)for(let y=0;y<5;y++)if((x+y)%2===0){
    ctx.fillRect(x*32,y*32,32,32)
    ctx.fillRect(w-(x+1)*32,y*32,32,32)
  }
  ctx.textAlign='center'
  ctx.font='italic 900 80px Arial'
  ctx.fillText('KITSUNE RUSH',w/2,114)
})
const rushSign=new T.Mesh(plane,new T.MeshBasicMaterial({map:rushBanner}))
rushSign.scale.set(8,1.25,1)
rushSign.position.set(0,.39,-9.24)
rushSign.rotation.x=-.8
rushArena.add(rushSign)
mesh(rushArena,crown,'#fbd378',0,.033,.35,1.52,.024,1.16)
for(const s of [-1,1]){
  mesh(rushArena,crown,'#fbd378',s*.35,.033,-.76,.53,.024,.72)
  mesh(rushArena,crown,'#fbd378',s*.98,.033,-.23,.46,.024,.67).rotation.y=-s*.48
}
for(const s of [-1,1]){
  mesh(rushArena,box,'#364d87',s*16,-.42,0,1.95,1.86,18.3)
  for(const offset of [-.91,.91])mesh(rushArena,box,'ffe185',s*16+offset,.56,0,.13,.12,18.3)
  for(let i=0;i<10;i++){
    const arrow=group(rushArena,s*16,.61,0)
    for(const side of [-1,1])mesh(arrow,box,i%3?'76faff':'ffe185',side*.32,0,0,.88,.08,.24).rotation.y=-side*.65
    rushTrails.push(arrow)
  }
  for(let i=0;i<6;i++){
    const x=s*(5.3+i*1.86)
    mesh(rushArena,cylinder,'#f2c572',x,.38,-9.8,.12,3.35,.12)
    mesh(rushArena,ball,'fff2a1',x,2.09,-9.8,.23)
    mesh(rushArena,cone,['#ff645c','#ffbd2d','#29c8c9'][i%3],x+s*.68,1.49,-9.8,1.03,1.46,.14).rotation.z=-s*Math.PI/2
  }
}
const fireflies=driftingLights(meadow,0xfff596,96)
function animateScenery(t){
  if(rushArena.visible){
    rushTails.forEach((tail,i)=>tail.rotation.z=(i-4)*.4+.055*Math.sin(2.5*t+i*.65))
    rushTrails.forEach((arrow,i)=>arrow.position.z=8.75-(i%10*1.75+t*3.5)%17.5)
  }
  if(harbor.visible)signalLights.forEach((light,i)=>light.visible=Math.sin(t*3+i)>.1)
  if(meadow.visible){
    fireflies.position.set(.32*Math.cos(t),.24*Math.sin(t*1.7),.28*Math.sin(t))
    fireflies.material.opacity=.74+.25*Math.cos(t*2)
  }
}
// Only recolor scenery materials. Fruit and player colors stay consistent.
const themes={
  'Kitsune Rush':['82dbff','40bacc','c8fbff','354d81','53ae9e','5bc5af','439789','ffdf82','00dfff','ffe185','ff645c','ffefab'],
  'Neon Harbor':['78cdfc','438eca','80dfff','41669b','688ac2','48356b','211e40','36bfae','51edff','ff57c4','b595ff','82ddff'],
  'Coral Cove':['1d8299','259bac','54c8bd','ad7353','dfb679','ead697','ba9358','fcebc2','ff8164','189469','62bd62','ffdf89'],
  'Cupcake Hills':['ffcee2','fa9dcf','fff4c5','b77193','e59ca6','653938','421d21','fff7cf','ff8239','ce3824','ffba2c','ff912f'],
  'Daisy Meadow':['9ee6ff','55bec5','a8eeee','5d9944','84c461','32455c','122532','ffe68d','fffabc','23cfae','8157de','baff97'],
  'Royal Castle':['201638','3a285b','75467e','393456','515377','606388','484963','b69c78','c2b4dc','755bb8','9173bc','ffe497'],
  'Sun Pyramids':['522838','913e37','ce6c34','743f30','aa6941','b77948','965636','edbb6d','ffdf73','d78741','ab5c35','ffdf73'],
  'Crystal Cave':['100e30','271952','41317b','26194c','353462','433d76','292953','719fc9','62faff','ae75ff','488dff','62faff'],
  'Moonlit Grove':['0b142d','182749','293d67','212245','255255','30615c','23494f','356769','ff83ac','c74480','e55a91','ffca75'],
  'Frost Lake':['102745','214365','376385','234161','477792','50829c','406780','86c7d4','e0fbff','76b5e2','abdff7','81ffff'],
  'Ember Vale':['351426','612437','983c30','391e2a','6a3932','754335','562c32','b06936','ffca5a','f26431','ff9635','ff9345'],
  'Jade Forest':['082a29','12423a','1d5847','12342c','25523a','316445','214a35','529469','abed70','308463','65c976','d5ff79']
}
for(const decor of sceneryGroups)decor.traverse(m=>{
  if(m.isMesh&&!m.isInstancedMesh)m.castShadow=m.receiveShadow=true
})
const surfaces=['182749','293d67','#212245','#255255','#30615c','#23494f','#356769','#ff83ac','#c74480','#e55a91','ffca75']
function setScenery(name){
  const active=landmarks[name]||grove
  for(const decor of sceneryGroups) decor.visible=decor===active
  const palette=themes[name]
  renderer.setClearColor('#'+palette[0])
  surfaces.forEach((key,i)=>mats[key]?.color.set('#'+palette[i+1]))
  const surface=name==='Frost Lake'?'water':[castle,harbor,cupcakes].includes(active)?'stone':[grove,meadow,rushArena].includes(active)?'grass':'sand'
  ground.material.map=terrain[surface]??=grain(surface)
  moon.color.set(active===desert?0xffd394:active===cavern||name==='Frost Lake'?0xc1ddff:0xffebcd)
  if(active===meadow||active===harbor)moon.color.set(0xfff9ea)
  moon.shadow.needsUpdate=true
  haloMaterial.color.set('#'+palette[11])
  rock.color.set(active===desert?'#a75b39':active===cavern?'#544580':name==='Frost Lake'?'#97b3c7':'#655e70')
  if(active===cove)rock.color.set('#cb966a')
  if(active===cupcakes)rock.color.set('#ffceaa')
  if(active===meadow)rock.color.set('#89ba50')
  if(active===rushArena)rock.color.set('#ffb751')
  for(const button of $('#scenery').children)button.setAttribute('aria-pressed',button.textContent===name)
  try{sessionStorage.setItem('kitsune-background',name)}catch{}
}
for(const [name,palette] of Object.entries(themes)){
  const button=document.createElement('button')
  button.textContent=name
  if(landmarks[name]) button.dataset.landmark=name
  button.style.cssText='--sky:#'+palette[0]+';--field:#'+palette[4]+';--leaf:#'+palette[8]
  button.onclick=()=>setScenery(name)
  $('#scenery').append(button)
}
let savedTheme
try{savedTheme=sessionStorage.getItem('kitsune-background')}catch{}
if(savedTheme==='Lava Crater')savedTheme='Cupcake Hills'
if(savedTheme==='Glowcap Woods')savedTheme='Daisy Meadow'
setScenery(Object.hasOwn(themes,savedTheme)?savedTheme:'Daisy Meadow')
$('#preview').onclick=()=>{
  const preview=$('#choices').classList.toggle('preview')
  $('#preview').textContent=preview?'Back to menu':'Preview arena'
}
const names=[...race.defaultNames],colors=['ff9251','64e4ff']
const coats={
  'Starfire Kitsune':['#18084a','00bfd3','#780719'],
  'Sovereign Kitsune':['#fff2bd','#b95816','ffce42'],
  'Comet Kitsune':['#063559','#1594c8','76ffff'],
  'Nebula Kitsune':['#271049','#923dce','ff8fda'],
  Fox:['#e46a27','#fff1cd','#39212a'],
  Kitsune:['#fff6ef','#ffa4b1','#af2545'],
  'Azure Kitsune':['#1761cf','#b6faff','4ffaff'],
  'Dark Kitsune':['#221939','#8748c9','f784ff'],
  'Rainbow Kitsune':['#fff3eb','#97dfff','ff509a'],
  Mare:['#985335','#f4d4a5','#301e26'],
  Wolf:['#6d8198','#dce7ed','#283444'],
  Panther:['#292941','#595275','#171427'],
  Tiger:['#f59532','#fff2d4','#30202a'],
  Rabbit:['#efe6d9','#ffafbe','#ae887b'],
  Panda:['#faf6ee','#f5eee0','#242639'],
  'VEX IQ Robot':['#238de4','#e7edf4','#283343'],
  Human:['#ba714d','#12bba7','#212b48'],
  Cheetah:['#e5a23d','#fff2d0','#241a1a'],
  Glitch:['#372068','ff38b4','32f4ff'],
  ChatGPT:['#e9f6fa','#0da982','#102936'],
  Computer:['#ece1bc','#162a35','70ffad'],
  AI:['#6946de','6effff','eb86ff'],
  Fruit:['#f02e49','#85d837','#633021'],
  Fire:['#fa3813','ff9426','fff091'],
  'Mint Fox':['#24c59a','#eaffd8','#184c53'],
  'Storm Wolf':['#4650a7','#bbe6ff','#162042'],
  'Solar Kitsune':['#f68024','#ffd66c','fff7bd'],
  'Royal Kitsune':['#712bb2','#efe1ff','ffd653'],
  'Mutated Kitsune':['#322047','#29be84','baff25']
}
for(const [name,{theme}] of Object.entries(race.collectionSkins))coats[name]=race.collections[theme]
const variants={
  Fox:['Arctic Fox','#eafaff','#9adfff','#294774'],
  Kitsune:['Sakura Kitsune','#ff98bd','#fff3eb','#81315c'],
  'Azure Kitsune':['Aurora Kitsune','#164550','#50e6ab','bafffa'],
  'Dark Kitsune':['Blood Moon Kitsune','#290f21','#b41b39','ff7733'],
  'Rainbow Kitsune':['Pastel Prism Kitsune','#a794f7','#fff2fc','ffeca3'],
  Mare:['Moon Unicorn','#eff6ff','#b9e8ff','#714fc7'],
  Wolf:['Ember Wolf','#912b21','#ffb455','#341927'],
  Panther:['Jade Panther','#127568','#81ffbc','#092941'],
  Tiger:['White Tiger','#e2f5ff','#ffffff','#202744'],
  Rabbit:['Cocoa Rabbit','#693828','#ffcd95','#331a22'],
  Panda:['Red Panda','#c74d22','#fff1d4','#3a2127'],
  Cheetah:['Silver Cheetah','#bbcce1','#ffffff','#1c2539'],
  Glitch:['Matrix Fox','#07382e','65ff56','ffe561'],
  'Mint Fox':['Berry Fox','#cc2867','#ffdcc8','#562353'],
  'Storm Wolf':['Thunder Wolf','#383037','#ffce46','#191423'],
  'Solar Kitsune':['Eclipse Kitsune','#222144','#985bd4','c1efff'],
  'Royal Kitsune':['Imperial Kitsune','#991635','#ffe6ae','ffb431'],
  'Mutated Kitsune':['Volcanic Kitsune','#421b24','#e44419','ffdb46']
}
const pastel=['ff9393','ffbf89','ffed90','b8ff91','89ffcc','91efff','98baff','d3a3ff','ffa6e2']
const skinDetails={
  Fox:'Orange coat and a white-tipped tail',
  Kitsune:'Nine pink-tipped tails and red face markings',
  'Azure Kitsune':'Nine blue tails with glowing cyan tips',
  'Dark Kitsune':'Nine violet tails and bright pink eyes',
  'Rainbow Kitsune':'Nine tails, each a different color',
  Mare:'Chestnut coat, dark mane and long legs',
  Wolf:'Silver-gray coat and a long muzzle',
  Panther:'Midnight coat and green eyes',
  Tiger:'Orange coat with dark stripes',
  Rabbit:'Long ears and a hopping stride',
  Panda:'Round ears, black paws and eye patches',
  'VEX IQ Robot':'Four-wheel drive, blue beams and twin front sensors',
  Human:'Runner with a teal jacket, orange cap and trainers',
  Cheetah:'Golden spotted coat, black tear marks and a ringed tail',
  Glitch:'A pixel fox with a split neon tail and drifting pixels',
  ChatGPT:'A hovering white and teal robot with a spinning halo',
  Computer:'A walking retro computer with a blinking green display',
  AI:'A floating violet core surrounded by orbiting lights',
  Fruit:'A red apple runner with a leafy crown',
  Fire:'A little flame with a trail of rising sparks',
  'Mint Fox':'Green fox with a leafy crest',
  'Storm Wolf':'Indigo wolf with lightning markings',
  'Solar Kitsune':'Nine golden tails and a sun halo',
  'Royal Kitsune':'Purple kitsune with a jeweled crown',
  'Mutated Kitsune':'Dark violet fur, glowing green crystal spines and nine split tails'
}
const rainbow=['ff354f','ff8529','ffe339','99ed35','12e495','25dfff','478aff','9e57ff','ff50cb']
const oval=new T.SphereGeometry(.5,14,10)
const axle=new T.CylinderGeometry(.5,.5,1,24)
const tire=new T.TorusGeometry(.255,.093,10,32)
const beamHoles=texture(512,64,ctx=>{
  ctx.fillStyle='#ffffff'
  ctx.fillRect(0,0,512,64)
  for(let x=32;x<512;x+=64){
    ctx.beginPath()
    ctx.arc(x,32,16,0,Math.PI*2)
    ctx.fillStyle='#242d43'
    ctx.fill()
    ctx.strokeStyle='#b2becd'
    ctx.lineWidth=4
    ctx.stroke()
  }
})
const beamMaterial=new T.MeshLambertMaterial({map:beamHoles,color:0x319eff})
function robot(parent){
  const root=group(parent,0,0,0),wheels=[]
  const [blue,white,steel]=coats['VEX IQ Robot']
  mesh(root,box,steel,0,.44,0,1.03,.31,1.34)
  mesh(root,box,white,0,.63,0,1.12,.13,1.33)
  for(const s of [-1,1]){
    const beam=group(root,s*.49,.76,0)
    beam.rotation.y=Math.PI/2
    mesh(beam,box,blue,0,0,0,1.64,.16,.19).material=beamMaterial
    mesh(root,box,steel,s*.37,.9,-.21,.14,.31,.42)
    for(const z of [-.48,.48]){
      const wheel=group(root,s*.65,.35,z)
      wheels.push(wheel)
      mesh(wheel,tire,'#151c28',0,0,0,1,1,1.3).rotation.y=Math.PI/2
      mesh(wheel,axle,white,0,0,0,.43,.21,.43).rotation.z=Math.PI/2
      mesh(wheel,axle,blue,s*.11,0,0,.29,.045,.29).rotation.z=Math.PI/2
      mesh(wheel,box,steel,s*.142,0,0,.04,.1,.1)
      for(let j=0;j<3;j++)
        mesh(wheel,box,white,s*.13,0,0,.022,.36,.032).rotation.x=j*Math.PI/3
    }
  }
  // Controller, upward-facing display and buttons.
  mesh(root,box,white,0,.96,-.22,.78,.32,.77)
  mesh(root,box,steel,0,1.126,-.31,.62,.04,.42)
  mesh(root,box,'46cdff',0,1.15,-.31,.52,.018,.32)
  for(let i=-1;i<=1;i++)mesh(root,axle,i?steel:'#30bf78',i*.17,1.14,.01,.105,.05,.105)
  const scanner=group(root,0,1,.58)
  mesh(scanner,box,steel,0,0,0,.71,.39,.32)
  for(const s of [-1,1]){
    mesh(scanner,axle,white,s*.17,0,.17,.29,.09,.29).rotation.x=Math.PI/2
    mesh(scanner,axle,'#182137',s*.17,0,.23,.22,.06,.22).rotation.x=Math.PI/2
    mesh(scanner,oval,'57faff',s*.17,0,.26,.135,.135,.055)
    mesh(root,box,'fff4bd',s*.37,.53,.7,.18,.085,.055)
  }
  const previous=new T.Vector3(),position=new T.Vector3()
  let ready=false
  return {root,robot:true,animate(t,moving){
    root.getWorldPosition(position)
    if(ready&&moving){
      const spin=position.distanceTo(previous)/.35
      for(const wheel of wheels)wheel.rotation.x+=spin
    }
    previous.copy(position)
    ready=true
    scanner.rotation.y=moving?0:.21*Math.sin(t*2)
  }}
}
function runner(parent){
  const root=group(parent,0,0,0),legs=[]
  const [skin,jacket,pants]=coats.Human
  const cap='#ff633c',hair='#32212a',white='#fff6db'
  const torso=group(root,0,.89,0)
  mesh(torso,oval,jacket,0,.31,0,.66,.82,.45)
  mesh(torso,box,white,0,.35,.218,.035,.52,.026)
  mesh(torso,oval,pants,0,.025,0,.56,.36,.41)
  mesh(torso,oval,skin,0,.69,0,.25,.29,.25)
  const head=group(torso,0,.98,.04)
  mesh(head,oval,skin,0,0,0,.62,.68,.59)
  mesh(head,oval,hair,0,.075,-.09,.67,.65,.54)
  mesh(head,oval,cap,0,.24,-.01,.71,.42,.69)
  mesh(head,oval,cap,0,.175,.30,.68,.072,.46)
  mesh(head,oval,skin,0,-.05,.285,.09,.105,.08)
  mesh(head,oval,hair,0,-.145,.261,.12,.022,.021)
  for(const side of [-1,1]){
    mesh(head,oval,skin,side*.304,-.025,0,.10,.18,.11)
    mesh(head,oval,hair,side*.125,.016,.273,.066,.106,.048)
    mesh(head,oval,'ffffff',side*.125,.04,.295,.021,.021,.014)
    const arm=group(torso,side*.33,.55,0)
    mesh(arm,oval,jacket,0,-.155,0,.195,.49,.21)
    const elbow=group(arm,0,-.33,0)
    mesh(elbow,oval,jacket,0,-.135,0,.17,.41,.17)
    mesh(elbow,oval,skin,0,-.34,0,.155,.19,.16)
    const leg=group(root,side*.153,.88,0)
    mesh(leg,oval,pants,0,-.18,0,.257,.56,.28)
    const knee=group(leg,0,-.39,0)
    mesh(knee,oval,pants,0,-.17,0,.20,.49,.22)
    mesh(knee,oval,cap,0,-.36,.07,.235,.20,.39)
    mesh(knee,oval,white,0,-.435,.07,.242,.11,.404).name='paw'
    legs.push({leg,knee,arm,elbow,side})
  }
  return {root,head,legs,human:true,animate(t,moving){
    const stride=moving?Math.sin(t*14):0
    torso.rotation.x=moving?.17:.025*Math.sin(t*3)
    torso.rotation.y=.17*stride
    head.rotation.y=-torso.rotation.y*.8
    head.rotation.x=-torso.rotation.x*.7
    for(const {leg,knee,arm,elbow,side} of legs){
      leg.rotation.x=moving?side*stride*.78-.22:0
      knee.rotation.x=moving?.26+1.1*Math.max(0,-side*Math.cos(t*14)):0
      arm.rotation.x=-side*stride*.84+.15
      elbow.rotation.x=moving?-1.25:-.27
    }
  }}
}
const spotMap=texture(512,256,ctx=>{
  ctx.fillStyle='#fff'
  ctx.fillRect(0,0,512,256)
  ctx.fillStyle='#221b1a'
  for(let row=0;row<10;row++)for(let col=0;col<16;col++){
    ctx.beginPath()
    ctx.ellipse(16+32*col+rand(-6,6),13+25*row+rand(-5,5),rand(6,10),rand(4,7),rand(0,3),0,Math.PI*2)
    ctx.fill()
  }
})
const spottedCoat=new T.MeshLambertMaterial({color:coats.Cheetah[0],map:spotMap})
const silverCoat=new T.MeshLambertMaterial({color:variants.Cheetah[1],map:spotMap})
function glitchFox(parent,alternate){
  const [violet,pink,cyan]=alternate?variants.Glitch.slice(1):coats.Glitch
  const root=group(parent,0,0,0),head=group(root,0,1.04,.53)
  const legs=[],tails=[],pixels=[]
  mesh(root,box,violet,0,.65,-.12,.78,.62,1.32)
  mesh(head,box,alternate?violet:'#251d4c',0,0,0,1.05,.78,.84)
  mesh(head,box,'#bfbafe',0,-.18,.47,.52,.26,.26)
  mesh(head,box,'#140d28',0,-.09,.61,.18,.12,.09)
  for(const s of [-1,1]){
    const accent=s<0?pink:cyan
    mesh(head,box,violet,s*.35,.5,0,.29,.4,.32)
    mesh(head,box,accent,s*.35,.53,.16,.14,.22,.03)
    mesh(head,box,accent,s*.29,.085,.432,.26,.095,.04).rotation.z=s*.19
    mesh(root,box,accent,s*.4,.72,-.15,.04,.085,1.08)
    const tail=group(root,s*.16,.72,-.67)
    tail.rotation.y=s*.38
    mesh(tail,box,violet,0,0,-.4,.32,.32,.88)
    mesh(tail,box,accent,0,0,-.94,.3,.3,.27)
    tails.push(tail)
    for(const z of [-.47,.34]){
      const leg=group(root,s*.265,.48,z)
      mesh(leg,box,'#201a41',0,-.2,0,.22,.45,.24)
      mesh(leg,box,accent,0,-.41,.02,.24,.12,.27)
      legs.push({leg,phase:s*Math.sign(z)})
    }
    for(let i=0;i<6;i++)pixels.push({s,i,m:mesh(root,box,accent,s*.63,.5+i*.15,-i*.26,.09)})
  }
  function animate(t,moving){
    head.position.x=Math.sin(t*5)>.92?.06:0
    for(const {leg,phase} of legs)leg.rotation.x=moving?phase*.62*Math.sin(t*16):0
    tails.forEach((tail,i)=>tail.rotation.x=.54+.16*Math.sin(t*5+i))
    for(const {s,i,m} of pixels){
      const phase=(i/6+t*(moving?1.55:.45))%1
      m.position.set(s*(.57+phase*.36),.48+i*.15,.25-phase*1.95)
      m.scale.set(.05+.19*phase,.065,.075)
    }
  }
  animate(0,false)
  return {root,animate}
}
function chatBot(parent){
  const [white,teal,black]=coats.ChatGPT
  const root=group(parent,0,0,0),shell=group(root,0,.93,0)
  mesh(shell,oval,white,0,-.24,0,.83,.89,.74)
  mesh(shell,oval,teal,0,-.58,0,.54,.22,.54)
  mesh(shell,oval,white,0,.36,0,1.24,.98,1.05)
  mesh(shell,oval,black,0,.34,.29,1.11,.76,.62)
  const eyes=[],arms=[]
  for(const s of [-1,1]){
    eyes.push(mesh(shell,oval,'51ffe0',s*.19,.36,.58,.106,.215,.065))
    mesh(shell,oval,teal,s*.58,.36,0,.22,.43,.43)
    arms.push(mesh(shell,oval,white,s*.53,-.26,0,.26,.51,.33))
  }
  const emblem=group(shell,0,-.29,.36)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    mesh(emblem,ring,'#078462',.073*Math.cos(a),.073*Math.sin(a),0,.085).scale.z=.12
  }
  const halo=group(shell,0,1,0)
  flat(halo,ring,'65ffdb',0,0,0,.49)
  mesh(halo,gem,'ffffff',.49,0,0,.11,.18,.11)
  function animate(t,moving){
    shell.position.y=.93+.065*Math.sin(t*3)
    shell.rotation.x=moving?.24:.03*Math.sin(t*2)
    halo.rotation.y=t*2.6
    for(const eye of eyes)eye.scale.y=t%3.8>3.65?.035:.215
    arms.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*(.43+.16*Math.sin(4*t)))
  }
  animate(0,false)
  return {root,robot:true,animate}
}
function mascot(parent,kind){
  const root=group(parent,0,0,0),body=group(root,0,.94,0)
  const [base,accent,bright]=coats[kind]
  const feet=[],eyes=[],effects=[]
  const walking=kind==='Computer'||kind==='Fruit'
  const dark='#231c32'
  if(walking){
    for(const side of [-1,1]){
      const leg=group(root,side*.29,.48,0)
      mesh(leg,oval,dark,0,-.16,0,.17,.45,.17)
      mesh(leg,oval,kind==='Fruit'?bright:accent,0,-.35,.07,.34,.26,.5)
      feet.push(leg)
    }
  }
  if(kind==='Computer'){
    mesh(body,box,base,0,.1,0,1.2,1.05,.88)
    mesh(body,box,accent,0,.16,.45,1.02,.68,.07)
    mesh(body,box,accent,-.18,-.3,.45,.48,.05,.04)
    mesh(body,box,bright,.41,-.3,.46,.09,.09,.04)
    for(let i=0;i<5;i++)mesh(body,box,accent,0,.63,i*.092-.23,.59,.012,.036)
    for(const side of [-1,1])eyes.push(mesh(body,box,bright,side*.22,.21,.5,.105,.21,.032))
    mesh(body,box,bright,0,-.005,.5,.25,.04,.03)
    const keyboard=group(body,0,-.4,.63)
    keyboard.rotation.x=.28
    mesh(keyboard,box,base,0,0,0,1.14,.09,.45)
    for(const z of [-.1,.03,.15])mesh(keyboard,box,accent,0,.055,z,z===.15?.52:.94,.04,.075)
  }else if(kind==='Fruit'){
    for(const side of [-1,1]){
      mesh(body,oval,base,side*.22,0,0,.96,1.18,1.23)
      eyes.push(mesh(body,oval,dark,side*.22,.04,.607,.103,.22,.063))
      mesh(body,oval,'ff9986',side*.38,-.078,.58,.15,.066,.06)
      mesh(body,oval,bright,side*.68,-.12,.02,.19,.33,.24)
    }
    mesh(body,oval,dark,0,-.125,.555,.15,.066,.06)
    mesh(body,oval,'fff9dd',-.34,.33,.48,.095,.21,.06).rotation.z=-.44
    mesh(body,box,bright,0,.67,0,.105,.52,.1).rotation.z=-.25
    effects.push(mesh(body,oval,accent,.34,.82,0,.77,.2,.35))
    mesh(body,oval,'#429732',-.2,.7,0,.57,.18,.31).rotation.z=-.45
  }else if(kind==='AI'){
    mesh(body,ball,base,0,0,0,1.04)
    mesh(body,oval,dark,0,0,.34,.82,.69,.47)
    mesh(body,oval,accent,0,0,.55,.39,.39,.13)
    mesh(body,oval,'ffffff',0,0,.61,.16,.16,.05)
    for(let i=0;i<3;i++){
      const orbit=group(body,0,0,0)
      orbit.rotation.z=i*Math.PI/3
      const hoop=mesh(orbit,ring,i===1?bright:accent,0,0,0,.85)
      hoop.rotation.x=1.12
      const spinner=group(hoop,0,0,0)
      mesh(spinner,gem,'ffffff',1,0,0,.21,.29,.21)
      effects.push(spinner)
    }
  }else{
    mesh(body,oval,base,0,-.17,0,1.12,1.19,1.05)
    mesh(body,oval,accent,0,-.24,.21,.98,1.02,.8)
    mesh(body,oval,bright,0,-.4,.42,.65,.65,.44)
    for(const side of [-1,1]){
      eyes.push(mesh(body,oval,dark,side*.19,-.16,.56,.11,.215,.09))
      mesh(body,cone,base,side*.39,.2,0,.45,1,.53).rotation.z=-side*.38
    }
    mesh(body,cone,base,0,.5,0,.95,1.48,.87)
    mesh(body,cone,accent,0,.27,.24,.76,1.19,.61).rotation.z=-.17
    for(let i=0;i<10;i++)effects.push(mesh(body,gem,i%2?accent:bright,0,0,0,.09))
  }
  function animate(t,moving){
    feet.forEach((leg,i)=>leg.rotation.x=moving?(i?1:-1)*.75*Math.sin(16*t):0)
    for(const eye of eyes)eye.scale.y=t%3.5>3.36?.04:.21
    body.rotation.z=walking&&moving?.08*Math.sin(16*t):0
    if(!walking)body.position.y=.94+.075*Math.sin(4*t)
    if(kind==='Fruit')effects[0].rotation.z=.43+.19*Math.sin(5*t)
    if(kind==='AI')effects.forEach((orb,i)=>orb.rotation.z=t*(2+i*.45)+i*2)
    if(kind==='Fire'){
      body.rotation.x=moving?-.28:0
      body.scale.y=1+.065*Math.sin(12*t)
      effects.forEach((spark,i)=>{
        const u=(t*1.45+i*.1)%1
        spark.position.set(Math.sin(i*4+u)*.53,u*1.45-.16,Math.cos(i*4)*.4-(moving?u*1.2:0))
        spark.scale.setScalar(.15*(1-u))
      })
    }
  }
  animate(0,false)
  return {root,robot:!walking,animate}
}
function decorateCollection(root,head,hip,{theme,species}){
  const [,light,dark,shine]=race.collections[theme]
  for(const s of [-1,1]){
    if(species==='Lynx'){
      mesh(head,cone,dark,s*.36,.79,0,.16,.48,.15).rotation.z=-s*.26
      for(let i=0;i<3;i++)mesh(head,gem,light,s*.44,-.03-i*.1,.14,.36,.16,.19).rotation.z=-s*.45
    }
    if(species==='Stag'){
      mesh(head,box,dark,s*.39,.68,-.17,.085,.93,.09).rotation.z=-s*.43
      for(let i=0;i<2;i++)mesh(head,cone,shine,s*(.34+i*.17),.94+i*.18,-.17,.11,.46,.1).rotation.z=s*.23
    }
    for(let i=0;i<3;i++){
      const z=.14-i*.26
      if(theme==='Inferno')mesh(root,cone,i===1?shine:light,s*.19,hip+.46,z,.23,.75-i*.13,.25).rotation.x=-.6
      if(theme==='Glacier')mesh(root,gem,shine,s*(.4+i*.14),hip+.35-i*.08,z,.21,.95-i*.17,.26).rotation.z=-s*.65
      if(theme==='Lagoon')mesh(root,oval,i===1?shine:light,s*.39,hip+.16-i*.12,z,.16,.31,.83).rotation.y=-s*.55
      if(theme==='Orchard')mesh(root,oval,i===1?shine:light,s*.32,hip+.4,z,.34,.69,.1).rotation.z=-s*.93
      if(theme==='Amethyst')mesh(root,gem,i===1?shine:light,s*.32,hip+.35,z,.32,.94-i*.21,.32).rotation.z=-s*.32
      if(theme==='Honeycomb')mesh(root,box,dark,s*.36,hip+.12,z,.16,.43,.115).rotation.z=s*.29
      if(theme==='Circuit')mesh(root,box,shine,s*.4,hip+.07,z,.07,.34,.09).rotation.x=.48
    }
    if(theme==='Blossom'){
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5
        mesh(head,oval,light,s*.36+.13*Math.sin(a),.39+.13*Math.cos(a),.25,.15,.22,.1).rotation.z=-a
      }
      mesh(head,ball,'ffbe45',s*.36,.39,.31,.14)
    }
    if(theme==='Honeycomb')mesh(root,oval,light,s*.48,hip+.54,-.26,.42,.83,.09).rotation.z=-s*.81
    if(theme==='Stardust')mesh(head,gem,shine,s*.56,.39,.19,.13,.36,.13)
  }
  if(theme==='Eclipse'){
    mesh(root,ring,shine,0,hip+.77,.06,.79)
    mesh(root,ring,dark,0,hip+.77,.055,.88)
  }
  if(theme==='Circuit')mesh(head,box,shine,0,.1,.46,species==='Mare'||species==='Stag'?.64:.91,.08,.07)
  if(theme==='Stardust'){
    mesh(root,ring,light,0,hip+.28,-.22,.94).rotation.x=1.08
    mesh(root,gem,shine,0,hip+.74,.6,.21,.43,.21)
  }
}
const plumeShapes=[],plumeMaterial=new T.MeshLambertMaterial({vertexColors:true})
const plumeFur=[],plumeFurMaterial=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const foxMuzzle=new T.CylinderGeometry(.065,.26,.55,18)
const foxEar=new T.ConeGeometry(.5,1,16)
const guardHair=coatGeometry(950)
const indigoHair=new T.MeshLambertMaterial({color:'#351969',vertexColors:true,side:T.DoubleSide})
function tuft(part){
  const hair=new T.Mesh(guardHair,indigoHair)
  hair.name='coat'
  part.add(hair)
  return part
}
function plumeShape(high){
  if(plumeShapes[high])return plumeShapes[high]
  const curve=new T.CatmullRomCurve3([
    new T.Vector3(),new T.Vector3(0,.31,-.38),
    new T.Vector3(0,high?.73:.62,-.88),
    new T.Vector3(.08,high?.42:.16,-1.43),
    new T.Vector3(.12,high?.97:-.32,-1.92)
  ])
  const geo=new T.TubeGeometry(curve,32,1,16,false)
  const pos=geo.attributes.position,colors=[]
  const blue=new T.Color('#190741'),cyan=new T.Color('#02cde8'),white=new T.Color('#f4ffff')
  for(let i=0;i<=32;i++){
    const u=i/32,center=curve.getPointAt(u)
    const radius=.008+.22*Math.sin(Math.PI*u)**.72+.095*Math.exp(-((u-.76)**2)/.014)
    for(let j=0;j<=16;j++){
      const n=i*17+j
      const v=new T.Vector3().fromBufferAttribute(pos,n).lerp(center,1-radius)
      pos.setXYZ(n,v.x,v.y,v.z)
      // Stagger the color boundary into pointed tufts.
      const edge=.53+(j%2?.055:-.045)+.025*Math.sin(j*Math.PI/4)
      const color=blue.clone().lerp(cyan,T.MathUtils.smoothstep(u,edge-.02,edge+.02))
      color.lerp(white,T.MathUtils.smoothstep(u,.77,1))
      colors.push(color.r,color.g,color.b)
    }
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  // Lay tapered guard hairs along the curve, sharing geometry across all nine tails.
  const vertices=[],shades=[],normals=[]
  for(let i=13;i<20;i++)for(let j=0;j<16;j++){
    const k=i*17+j
    const a=new T.Vector3().fromBufferAttribute(pos,k)
    const b=new T.Vector3().fromBufferAttribute(pos,k+1)
    const normal=new T.Vector3().fromBufferAttribute(geo.attributes.normal,k)
    const tangent=curve.getTangentAt(i/32)
    const shade=new T.Color().fromBufferAttribute(geo.attributes.color,k)
    for(let h=0;h<3;h++){
      const base=a.clone().lerp(b,(h+.5)/3)
      const length=(.042+.027*Math.sin(k*17+h*5))*Math.sin(Math.PI*i/32)
      const tip=base.clone().addScaledVector(tangent,length).addScaledVector(normal,length*.44)
      const edge=b.clone().sub(a).multiplyScalar(.06)
      vertices.push(...base.clone().sub(edge).toArray(),...base.add(edge).toArray(),...tip.toArray())
      for(const factor of [.86,.92,1.08]){
        normals.push(...normal.toArray())
        shades.push(...shade.clone().multiplyScalar(factor).toArray())
      }
    }
  }
  const hairs=new T.BufferGeometry()
  hairs.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  hairs.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  hairs.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  plumeFur[high]=hairs
  return plumeShapes[high]=geo
}
const starfireLines=new Map()
function starfireLine(parent,color,radius,points){
  const key=JSON.stringify([radius,points])
  if(!starfireLines.has(key)){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    starfireLines.set(key,new T.TubeGeometry(curve,points.length*4,radius,7,false))
  }
  return mesh(parent,starfireLines.get(key),color,0,0,0,1)
}
function starfireModel(parent){
  const root=group(parent,0,0,0),head=group(root,0,1.48,.84),legs=[],tails=[]
  const [fur,cyan,red]=coats['Starfire Kitsune'],shadow='#0c0630'
  const eyes=[],ears=[]
  tuft(mesh(root,oval,shadow,0,.99,-.11,.73,.72,1.81))
  tuft(mesh(root,oval,fur,0,1,-.58,.86,.79,.87))
  const chest=tuft(mesh(root,oval,fur,0,1.08,.39,.92,1.04,1.13))
  tuft(mesh(root,oval,fur,0,1.29,.6,.74,.84,.85)).rotation.x=.43
  tuft(mesh(head,oval,fur,0,0,0,.8,.73,.89))
  mesh(head,foxMuzzle,fur,0,-.128,.571,.98,1,.82).rotation.x=1.81
  mesh(head,oval,shadow,0,-.236,.573,.265,.125,.49).rotation.x=.12
  mesh(head,oval,'#089db3',0,-.18,.84,.163,.119,.113)
  mesh(head,oval,'b4ffff',0,-.148,.881,.072,.02,.018)
  mesh(head,gem,cyan,0,.19,.379,.105,.29,.095)
  mesh(head,gem,cyan,0,.008,.439,.1,.11,.06)
  mesh(root,oval,red,0,1.46,-.25,.82,.36,.91)
  mesh(root,oval,'#ae081a',0,1.55,-.29,.61,.26,.66)
  mesh(root,gem,red,0,.72,.94,.35,.28,.17)
  for(const s of [-1,1]){
    const cord=points=>starfireLine(root,red,.035,points.map(([x,y,z])=>[x*s,y,z]))
    cord([[.39,.96,-.6],[.29,1.91,-.59],[.115,2.11,-.09],[.17,1.95,.48],[.29,1.47,.69]])
    cord([[.02,.7,.94],[.53,.69,.78],[.64,1.14,.31],[.57,1.26,-.17],[.43,1.1,-.73],[.51,1.45,-1.03]])
    cord([[.55,.91,.55],[.64,1.37,.39],[.56,1.59,.16]])
    mesh(root,oval,red,s*.51,.86,-.11,.17,.22,.21)
    mesh(root,cone,red,s*.53,.57,-.19,.15,.55,.13).rotation.x=2.77
    const ear=group(head,s*.253,.241,-.056)
    ears.push(ear)
    mesh(ear,foxEar,'#191146',0,.18,0,.396,.64,.266)
    mesh(ear,foxEar,cyan,0,.194,.064,.375,.59,.24)
    mesh(ear,foxEar,shadow,0,.16,.092,.25,.425,.162)
    mesh(head,oval,shadow,s*.042,-.182,.888,.04,.033,.02)
    mesh(head,oval,'#251455',s*.092,-.194,.668,.15,.149,.245)
    for(let i=0;i<3;i++){
      tuft(mesh(root,oval,i===1?'#29145c':fur,s*(.31+i*.052),1.31-i*.112,.38,.25,.36,.74)).rotation.set(.34,0,-s*.41)
      mesh(head,cone,i===1?cyan:fur,s*.35,.04-i*.105,-.08,.31,.58,.35).rotation.set(-1.64,0,-s*.52)
      mesh(root,gem,cyan,s*.42,1.35-i*.14,.63-i*.085,.12,.07,.35).rotation.y=-s*.65
    }
    const stripe=points=>starfireLine(head,cyan,.018,points.map(([x,y,z])=>[s*x,y,z]))
    stripe([[.04,.015,.462],[.13,-.044,.443],[.25,-.065,.397],[.354,.015,.269],[.395,.13,.12]])
    stripe([[.023,.064,.438],[.144,.132,.41],[.251,.188,.279],[.33,.214,.154]])
    stripe([[.051,-.067,.477],[.084,-.009,.468],[.177,.089,.418],[.32,.151,.301]])
    stripe([[.1,-.106,.465],[.205,-.113,.402],[.33,-.04,.31]])
    mesh(head,gem,cyan,s*.195,.015,.386,.39,.25,.11).rotation.z=s*.41
    mesh(head,gem,cyan,s*.123,.25,.301,.084,.308,.105).rotation.z=s*.57
    for(let i=0;i<3;i++){
      mesh(root,gem,cyan,s*.524,1.27-i*.09,.56-i*.04,.06,.18,.044).rotation.x=.97
    }
    mesh(head,oval,shadow,s*.2,.022,.421,.238,.121,.043).rotation.z=s*.41
    const eye=group(head,s*.2,.023,.444)
    eye.rotation.z=s*.41
    eyes.push(eye)
    mesh(eye,oval,'ed1235',0,0,0,.174,.081,.038)
    mesh(eye,oval,'240828',0,0,.02,.025,.074,.015)
    mesh(eye,ball,'fff6cc',-.024,.018,.02,.019)
    mesh(head,gem,cyan,s*.16,.212,.318,.075,.293,.09).rotation.z=s*.61
    for(const z of [-.59,.52]){
      const back=z<0,leg=group(root,s*(back?.33:.39),.95,z)
      tuft(mesh(leg,oval,fur,0,-.16,0,back?.43:.37,.79,back?.56:.44))
      mesh(leg,cone,shadow,0,-.31,-.19,.28,.6,.3).rotation.x=.99
      const knee=group(leg,0,-.5,0),ankle=group(knee,0,-.5,0)
      mesh(knee,oval,'#05bace',0,-.26,0,.156,.55,.184)
      mesh(knee,oval,fur,0,-.039,0,.225,.38,.257)
      mesh(ankle,oval,'#10bace',0,0,.06,.236,.16,.263).name='paw'
      for(let i=-1;i<=1;i++){
        mesh(ankle,oval,'#19cddd',i*.076,-.019,.166,.093,.117,.151)
        mesh(ankle,foxEar,'96faff',i*.076,-.04,.253,.044,.105,.045).rotation.x=1.83
      }
      legs.push({leg,knee,ankle,back,side:s,phase:s*Math.sign(z)})
    }
  }
  for(let i=-4;i<=4;i++){
    const tail=new T.Mesh(plumeShape(1-Math.abs(i)%2),plumeMaterial)
    const fringe=new T.Mesh(plumeFur[1-Math.abs(i)%2],plumeFurMaterial)
    fringe.name='coat'
    tail.add(fringe)
    tail.rotation.y=i*.29
    tail.scale.setScalar(1-Math.abs(i)*.012)
    tail.position.set(-i*.045,1,-.7)
    root.add(tail)
    tails.push(tail)
  }
  return {root,head,legs,grounded:true,animate(t,moving){
    const breath=Math.sin(t*2.6),stride=t*17
    chest.scale.y=1.04+.026*breath
    head.position.y=1.48+(moving?.035*Math.cos(stride*2):.019*breath)
    head.rotation.x=.035*breath+(moving?.12:0)
    for(const eye of eyes)eye.scale.y=1-.97*Math.max(0,Math.cos(t*1.73+2))**450
    ears.forEach((ear,i)=>ear.rotation.z=(i?-1:1)*(.39+.18*Math.max(0,Math.sin(t*3+i))**16))
    legs.forEach(({leg,knee,ankle,back,side,phase})=>{
      // Solve two equal-length bones to keep the paw level through the stride.
      const swing=moving?phase*Math.sin(stride):0
      const lift=moving?.22*Math.max(0,phase*Math.cos(stride)):0
      const forward=moving?.36*swing+(back?-.045:.045):back?-.23:.35
      const spread=moving?0:back?.09:.27
      const down=Math.hypot(.87-lift,spread)
      leg.rotation.order='ZXY'
      leg.rotation.z=side*Math.atan2(spread,.87-lift)
      const bend=Math.acos(Math.min(1,Math.hypot(forward,down)))*(back?-1:1)
      leg.rotation.x=-Math.atan2(forward,down)+bend
      knee.rotation.x=-2*bend
      ankle.rotation.x=-leg.rotation.x-knee.rotation.x
      ankle.rotation.z=-leg.rotation.z
    })
    tails.forEach((tail,i)=>{
      tail.rotation.y=(i-4)*.29+.044*Math.sin(3*t+i)
      const tilt=[-.09,.12,-.11,.16,.03,.15,-.19,-.15,-.43][i]
      tail.rotation.x=tilt+.08*Math.sin((moving?6:2)*t+i*.72)-(moving?.13:0)
    })
  }}
}
function animal(parent,kind,alternate=false){
  if(kind==='Starfire Kitsune')return starfireModel(parent)
  alternate=alternate&&!!variants[kind]
  if(['Computer','AI','Fruit','Fire'].includes(kind))return mascot(parent,kind)
  if(kind==='Glitch')return glitchFox(parent,alternate)
  if(kind==='ChatGPT')return chatBot(parent)
  if(kind==='Human')return runner(parent)
  if(kind==='VEX IQ Robot')return robot(parent)
  const kitsune=kind.endsWith('Kitsune')
  const glowing=kitsune&&kind!=='Kitsune'
  const [fur,light,dark]=kind==='Thief'?['#412149','#311933','#201326']:alternate?variants[kind].slice(1):coats[kind]
  const collection=race.collectionSkins[kind]
  if(collection){
    const species=collection.species
    kind=species==='Lynx'?'Panther':species==='Stag'?'Mare':species
  }
  const root=group(parent,0,0,0), legs=[],tails=[]
  const mare=kind==='Mare', bunny=kind==='Rabbit', panda=kind==='Panda'
  const cheetah=kind==='Cheetah'
  const cat=kind==='Tiger'||kind==='Panther'||cheetah
  const hip=mare?.91:cheetah?.79:.63, height=mare?1.55:cheetah?1.18:1.06
  const part=(color,x,y,z,w,h,d)=>mesh(root,oval,color,x,y,z,w,h,d)
  const slim=cat||kind.endsWith('Wolf')||kind.endsWith('Fox')
  const body=part(fur,0,hip,-.1,panda?1.1:slim?.72:.88,slim?.72:.84,bunny?1.22:1.54)
  const rump=part(fur,0,hip+.035,-.49,bunny?.94:.81,.79,.8)
  if(cheetah)body.material=rump.material=alternate?silverCoat:spottedCoat
  part(light,0,hip,.42,.7,.73,.56)
  if(mare){
    part(fur,0,1.25,.47,.62,1.12,.64).rotation.x=.38
    part(dark,0,1.42,.24,.35,1.08,.42).rotation.x=.38
    for(let j=0;j<6;j++)part(dark,0,1.07+j*.14,.02+j*.065,.25,.44,.22).rotation.x=.74
  }
  const head=group(root,0,height,.63)
  if(collection)decorateCollection(root,head,hip,collection)
  if(slim)head.scale.set(.84,.86,1.08)
  if(bunny)head.scale.setScalar(.89)
  const face=(color,x,y,z,w,h,d)=>mesh(head,oval,color,x,y,z,w,h,d)
  if(alternate){
    if(mare)mesh(head,gem,'ffe797',0,.55,.23,.18,.83,.18).rotation.x=.23
    else if(kitsune)mesh(head,gem,dark,0,.27,.39,.15,.25,.09)
    else {
      face('#253356',0,-.32,-.06,.93,.23,.84)
      mesh(head,gem,'ffd55e',0,-.44,.36,.19,.25,.12)
    }
  }
  if(kind==='Mint Fox')for(const s of [-1,1])
    face('#abff72',s*.1,.51,0,.16,.4,.2).rotation.z=-s*.64
  if(kind==='Storm Wolf')for(const s of [-1,1]){
    mesh(head,box,'7bfaff',s*.21,.19,.39,.065,.22,.055).rotation.z=-s*.58
    mesh(head,box,'7bfaff',s*.2,.32,.28,.064,.21,.08).rotation.z=s*.5
  }
  if(kind==='Solar Kitsune'){
    flat(head,ring,'ffed83',0,.91,0,.54)
    for(let i=0;i<8;i++)mesh(head,gem,'ffab38',.54*Math.cos(i*Math.PI/4),.91,.54*Math.sin(i*Math.PI/4),.09,.2,.09)
  }
  if(kind==='Mutated Kitsune'){
    for(const s of [-1,1]){
      mesh(head,gem,dark,s*.23,.59,.15,.19,.72,.22).rotation.z=-s*.43
      for(let i=0;i<4;i++){
        const spike=mesh(root,gem,i%2?dark:'45ffac',s*.21,hip+.45,.19-i*.24,.16,.6-i*.06,.23)
        spike.rotation.set(-.56,0,-s*.36)
      }
    }
  }
  if(kind==='Sovereign Kitsune'){
    flat(head,ring,'ffdf69',0,1.04,0,.52)
    for(const side of [-1,1])mesh(head,gem,'df2158',side*.19,.54,.27,.11,.16,.1)
  }
  if(kind==='Comet Kitsune'){
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const fin=mesh(root,gem,i===1?'2689fa':dark,side*(.46+i*.16),1.12-i*.13,-.12,.19,.88,.23)
      fin.rotation.set(-.65,0,-side*.83)
    }
  }
  if(kind==='Nebula Kitsune'){
    mesh(head,ring,'e8baff',0,.85,0,.59).rotation.x=.49
    mesh(head,gem,dark,0,1.4,.28,.2,.38,.2)
  }
  if(kind==='Royal Kitsune'||kind==='Sovereign Kitsune'){
    mesh(head,axle,'#ffc134',0,.49,0,.6,.18,.6)
    for(let i=0;i<6;i++)mesh(head,cone,'#ffda52',.23*Math.cos(i*Math.PI/3),.68,.23*Math.sin(i*Math.PI/3),.21,.34,.21)
    mesh(head,gem,'ff458e',0,.53,.31,.14,.19,.08)
  }
  face(fur,0,0,0,mare?.64:1.02,.9,.89)
  const muzzle=mare?.86:slim&&!cat?.64:.46
  face(light,0,-.15,.38,cat?.58:.5,.38,muzzle)
  face(dark,0,-.09,.35+muzzle/2,.2,.14,.12)
  if(mare)face(light,0,.105,.41,.11,.56,.08)
  for(const s of [-1,1]){
    const x=s*(mare?.21:.32)
    const ear=bunny?1.07:mare?.42:.58
    const shape=bunny||panda||cat?oval:cone
    for(const inner of [false,true]){
      mesh(head,shape,inner?light:panda?dark:fur,x,.31+ear*.31,inner?.095:0,
        inner?.17:.33,ear*(inner?.69:1),inner?.11:.29).rotation.z=-s*.24
    }
    if(panda)face(dark,x*.78,.07,.355,.37,.4,.14).rotation.z=s*.5
    if(cheetah){
      face(dark,s*.264,-.07,.394,.062,.32,.09).rotation.z=s*.23
      for(let i=0;i<3;i++)face(dark,s*(.09+i*.105),.29-i*.04,.333,.053,.062,.06)
    }
    face(glowing?dark:kind==='Thief'?'ff325e':cat?'#99c95a':'#874726',x*.8,.075,.405,.16,.17,.1)
    face('#161427',x*.8,.075,.438,cat?.05:.105,.14,.06)
    face('ffffff',x*.8-.02,.11,.468,.04,.04,.03)
    if(slim&&!cat)face(light,s*.29,-.12,.28,.38,.32,.23).rotation.z=s*.41
    if(kitsune||kind==='Tiger'){
      face(dark,x,.005,.36,.28,.065,.12).rotation.z=s*.45
      face(dark,x*.47,.31,.29,.065,.28,.14).rotation.z=s*.32
    }
    if(kind==='Tiger')for(const z of [-.48,-.16,.16])
      part(dark,s*.28,.88,z,.37,.2,.095).rotation.z=-s*.7
    for(const z of [-.49,.34]){
      const leg=group(root,s*.28,hip,z)
      const back=z<0, knee=group(leg,0,-hip*.5,back?.065:-.045)
      legs.push({leg,knee,phase:bunny?Math.sign(z):s*Math.sign(z),back})
      const thigh=mesh(leg,oval,panda?dark:fur,0,-hip*.22,0,mare?.24:back?.38:.31,hip*.84,back?.48:.33)
      if(cheetah)thigh.material=alternate?silverCoat:spottedCoat
      mesh(knee,oval,mare||panda?dark:fur,0,-hip*.18,0,.19,hip*.54,.21)
      const paw=mesh(knee,oval,mare||panda?dark:light,0,.105-hip*.5,.055,.24,.21,bunny&&back?.5:.32)
      paw.name='paw'
    }
  }
  if(glowing){
    mesh(head,gem,dark,0,.3,.34,.17,.33,.12).rotation.x=-.55
    for(const s of [-1,1])part(light,s*.19,hip+.39,-.22,.13,.09,.59).rotation.y=-s*.45
  }
  const count=kitsune?9:1
  for(let i=0;i<count;i++){
    const tail=group(root,0,hip,-.62)
    tail.rotation.y=(i-(count-1)/2)*.3
    const rise=mare?-.63:bunny?.48:count>1?.27+i%2*.49:.42
    const width=cat?.17:count>1?.34:.49
    const length=bunny||panda?.5:1.23
    const hue=kind==='Rainbow Kitsune'?(alternate?pastel:rainbow)[i]:null
    mesh(tail,oval,hue?'#'+hue:mare?dark:fur,0,0,-length*.44,width,width,length)
    if(glowing)mesh(tail,oval,hue||light,0,0,-length*.78,width*.94,width*.94,.42)
    const tip=hue||(mare||cat||glowing?dark:light)
    if(kind==='Sovereign Kitsune')mesh(tail,gem,'ff335e',0,0,-1.5,.19,.19,.42)
    if(kind==='Comet Kitsune')mesh(tail,gem,'b4ffff',0,0,-1.49,.15,.15,.78)
    if(kind==='Nebula Kitsune')mesh(tail,ball,i%2?'82cfff':'ffd0fb',0,0,-1.62,.17)
    if(cheetah)for(const z of [-.62,-.81,-.99])mesh(tail,oval,dark,0,0,z,.18,.18,.105)
    if(kind==='Mutated Kitsune')for(const s of [-1,1])
      mesh(tail,gem,i%2?'45ffac':dark,s*.095,0,-1.41,.13,.15,.54).rotation.y=-s*.44
    if(!bunny&&!panda)mesh(tail,oval,tip,0,0,-length*(glowing?1:.9),width*.8,width*.8,.43)
    tails.push({tail,rise,spread:tail.rotation.y})
  }
  return {root,head,legs,animate(t,moving){
    const stride=t*(cheetah?21:16)
    head.rotation.x=moving?.12+.055*Math.sin(stride*2):.035*Math.sin(t*2.6)
    root.scale.y=moving?1:1+.014*Math.sin(t*2.6)
    for(const {leg,knee,phase,back} of legs){
      leg.rotation.x=moving?phase*.69*Math.sin(stride):0
      knee.rotation.x=moving?(back?-1:1)*.78*Math.max(0,-phase*Math.cos(stride)):0
    }
    tails.forEach(({tail,rise,spread},i)=>{
      tail.rotation.x=rise+.09*Math.sin(t*(moving?8:3)+i*.55)
      tail.rotation.y=spread+.13*Math.sin(t*3+i*.21)
    })
  }}
}
function dress(p,skin,alternate=false){
  if(p.skin===skin&&p.alternate===alternate)return
  p.alternate=alternate
  p.skin=skin
  p.body.clear()
  p.model=animal(p.body,skin,alternate)
}
function animatePlayer(p,t,moving){
  p.model.animate(t,moving)
  p.body.position.y=moving&&!p.model.robot&&!p.model.grounded?.085*Math.cos(t*16)**2:0
  const turn=p.heading-p.body.rotation.y
  const delta=Math.atan2(Math.sin(turn),Math.cos(turn))
  p.body.rotation.y+=delta*(1-Math.exp(-22*frameSeconds))
  p.body.rotation.z=moving&&!p.model.robot?-.1*Math.sin(delta):0
}
function fox(id){
  const g=group(scene,0,0,0),body=group(g,0,0,0)
  contact(g,2.25,2)
  flat(g,ring,colors[id],0,.04,0,.87)
  return {g,body,id,card:document.querySelectorAll('.card')[id],get x(){return g.position.x},get z(){return g.position.z}}
}
const [mode,requested]=location.hash.slice(1).replaceAll('%20',' ').split('/')
const bonus=mode==='solo'&&Object.hasOwn(race.bonusLevels,requested)?race.bonusLevels[requested]:null
for(const [key,level] of Object.entries(race.bonusLevels)){
  const link=document.createElement('a'),title=document.createElement('b'),info=document.createElement('small')
  link.href='#solo/'+key
  title.textContent=level.name
  info.textContent=level.seconds+'s · '+level.reward+' tokens'
  link.title=level.rule
  link.append(title,info)
  $('#bonusLevels').append(link)
}
const difficulty=race.difficulty(requested)
const choices=document.querySelectorAll('#difficulty button')
const modes=document.querySelectorAll('.modes a')
const difficulties=Object.keys(race.durations)
function loadRun(group,id){
  const key='kitsune-run-'+group+'-'+id
  let done=new Set()
  let health=race.maxHealth
  try{
    const saved=JSON.parse(sessionStorage.getItem(key)||'[]')
    const completed=Array.isArray(saved)?saved:saved.done
    done=new Set(difficulties.filter(name=>completed.includes(name)))
    health=race.runHealth(saved.health)
  }catch{}
  return {done,health,save(){
    try{sessionStorage.setItem(key,JSON.stringify({done:[...done],health:this.health}))}catch{}
  },forget(){
    try{sessionStorage.removeItem(key)}catch{}
  },clear(){
    done.clear()
    this.health=race.maxHealth
    this.forget()
  }}
}
const runs=[loadRun(mode||'solo',0),loadRun(mode||'solo',1)]
const nextRound=run=>difficulties.find(name=>!run.done.has(name))
function finishRound(run,name){
  run.done.add(name)
  run.save()
}
function checklist(run){
  const list=document.createElement('div')
  list.className='checks'
  for(const name of difficulties){
    const badge=document.createElement('span')
    const done=run.done.has(name)
    badge.className=done?'done':''
    badge.textContent=name+(done?' ✓ Done':'')
    list.append(badge)
  }
  return list
}
function selectDifficulty(level){
  choices.forEach(button=>button.setAttribute('aria-pressed',button.value===level))
  modes.forEach(link=>link.hash=link.hash.split('/')[0]+'/'+level)
}
choices.forEach((button,i)=>{
  button.value=difficulties[i]
  if(runs[0].done.has(button.value)){
    const badge=document.createElement('span')
    badge.className='done'
    badge.textContent='✓ Done'
    button.append(badge)
  }
  button.onclick=()=>selectDifficulty(button.value)
})
selectDifficulty(!mode?nextRound(runs[0])||'Easy':difficulty)
if(!mode&&runs[0].done.size)$('#runTip').textContent='Solo · '+runs[0].done.size+' / '+difficulties.length+' rounds done · Clear all six to win.'
const lan=window.kitsuneRoom===true&&mode==='multi'
const picking=!lan&&!['solo','duo'].includes(mode)
document.body.classList.toggle('picking',picking)
$('#choices').hidden=!picking
if(mode==='multi'&&!lan){
  $('#hostHelp').textContent='Run Host.cmd, open the address it prints, then choose Multiplayer.'
}
onhashchange=()=>location.reload()
$('#modes').onclick=()=>location.hash=''
colors.push('36e698','ff78cd','ffdc48','ba87ff','ffffff','ff4141','507afa','b0e647')
const players=Array.from({length:lan?10:2},(_,id)=>fox(id))
const outfits=[{skin:'Fox'},{skin:'Kitsune'}]
const shopKey=(name,alt)=>alt?'alt:'+name:name
function readWallet(id){
  try{
    const saved=JSON.parse(localStorage.getItem('kitsune-wallet-'+id))
    if(saved&&Array.isArray(saved.owned)&&((Number.isSafeInteger(saved.coins)&&saved.coins>=0)||
      (typeof saved.coins==='string'&&/^\d+$/.test(saved.coins)))){
      // Earlier purchases included both looks.
      if(!saved.separateLooks){
        for(const skin of saved.owned.slice())if(Object.hasOwn(variants,skin))saved.owned.push(shopKey(skin,true))
        saved.separateLooks=true
      }
      return saved
    }
  }catch{}
  return {coins:0,owned:[],separateLooks:true}
}
const wallets=[readWallet(0),readWallet(1)]
const titleBooks=wallets.map((_,id)=>{
  let saved
  try{saved=JSON.parse(localStorage.getItem('kitsune-titles-'+id))}catch{}
  const earned=Object.keys(race.titles).filter(name=>Array.isArray(saved?.earned)&&saved.earned.includes(name))
  return {earned,selected:earned.includes(saved?.selected)?saved.selected:''}
})
function saveTitles(id){
  try{
    localStorage.setItem('kitsune-titles-'+id,JSON.stringify(titleBooks[id]))
    return true
  }catch{return false}
}
function awardTitles(id,level,complete=false,beatAdmin=false){
  const book=titleBooks[id]
  const added=race.winTitles(mode,level,complete,beatAdmin).filter(title=>!book.earned.includes(title))
  if(!added.length)return ''
  if(!book.earned.length)book.selected=added.at(-1)
  book.earned.push(...added)
  return 'Titles unlocked · '+added.join(' · ')+(saveTitles(id)?'':' (could not save)')
}
let ownerUnlocked=false
function tokenAmount(n,more=false){
  return BigInt(n).toLocaleString()+(more?' more':'')+' Kitsune Token'+(BigInt(n)===1n?'':'s')
}
function giftSkinName(key){
  return key.startsWith('alt:')?variants[key.slice(4)][0]:key
}
function showCoins(id){
  for(const badge of document.querySelectorAll('[data-wallet="'+id+'"]')){
    const n=wallets[id].coins
    const unlimited=id===0&&ownerUnlocked
    badge.textContent=tokenAmount(n)+(!unlimited&&n>=race.tokenLimit?' · MAX':'')
    badge.title=unlimited?'Unlimited admin balance':'Balance limit · '+tokenAmount(race.tokenLimit)
  }
}
wallets.forEach((_,id)=>showCoins(id))
function saveWallet(id){
  try{
    localStorage.setItem('kitsune-wallet-'+id,JSON.stringify(wallets[id]))
    return true
  }catch{return false}
}
function earnCoins(id,amount,vaultReward=false){
  if(!amount)return
  if(!race.creditTokens(wallets[id],amount,vaultReward||(id===0&&ownerUnlocked)))return
  saveWallet(id)
  showCoins(id)
}
const savedOwnerSkin=Object.hasOwn(race.ownerSkins,window.savedOwnerSkin)?window.savedOwnerSkin:''
function chooseOwnerSkin(name){
  outfits[0].ownerSkin=name
  try{localStorage.setItem('kitsune-regular-only',name?'false':'true')}catch{}
}
for(const [id,outfit] of outfits.entries()){
  if(id===0)outfit.ownerSkin=savedOwnerSkin
  try{
    if(id===0&&localStorage.getItem('kitsune-regular-only')==='true')outfit.ownerSkin=''
    outfit.name=race.nickname(localStorage.getItem('kitsune-'+id+'-name'))
    const saved=localStorage.getItem('kitsune-'+id+'-skin')
    const alt=Object.hasOwn(variants,saved)&&localStorage.getItem('kitsune-'+id+'-alternate')==='true'
    if(Object.hasOwn(coats,saved)&&race.owns(wallets[id],shopKey(saved,alt))){
      outfit.skin=saved
      outfit.alternate=alt
    }
  }catch{}
  if(!lan&&outfit.name)names[id]=outfit.name
  dress(players[id],outfit.ownerSkin||outfit.skin,!outfit.ownerSkin&&outfit.alternate)
}
if(picking)setupSkinScreen()
function setupSkinScreen(){
  const screen=$('#skins'), grid=$('#wardrobe'), tabs=document.querySelectorAll('#skinPlayers button')
  let destination, current=0, variantView=false
  const titlePicker=$('#playerTitle')
  titlePicker.onchange=()=>{
    titleBooks[current].selected=titlePicker.value
    message.textContent=saveTitles(current)?'':'Could not save title.'
  }
  function showTitles(id){
    const {earned,selected}=titleBooks[id]
    titlePicker.replaceChildren(new Option('No title',''),...earned.map(name=>new Option(name,name)))
    titlePicker.value=selected
    $('#titleCount').textContent='How to earn titles · '+earned.length+' / '+Object.keys(race.titles).length+' unlocked'
    $('#titleList').replaceChildren(...Object.entries(race.titles).map(([name,rule])=>{
      const row=document.createElement('div')
      const unlocked=earned.includes(name)
      row.classList.toggle('earned',unlocked)
      row.textContent=(unlocked?'✓ ':'🔒 ')+name+' — '+rule
      return row
    }))
  }
  const toggle=$('#variantToggle')
  const collection=$('#collection')
  for(const theme of Object.keys(race.collections)){
    collection.querySelector('optgroup').append(new Option(theme+' · 10',theme))
  }
  collection.onchange=()=>selectPlayer(current,false,collection.value)
  toggle.onclick=()=>selectPlayer(current,!variantView,'')
  const label=(name,alt)=>alt?variants[name][0]:name
  const shop=$('#shopToggle'),balance=$('#balance'),message=$('#shopMessage'),buy=$('#buySkin')
  let pending=null
  $('#rewardList').textContent='Kitsune Tokens per fruit · '+fruitRules.tiers.map((name,i)=>name+' '+fruitRules.coins[i]).join('  |  ')
  function equip(name){
    if(current===0){
      chooseOwnerSkin(name===savedOwnerSkin?name:'')
      if(outfits[0].ownerSkin){
        dress(players[0],name)
        selectPlayer(0)
        return
      }
    }
    outfits[current].skin=name
    outfits[current].alternate=variantView
    dress(players[current],name,variantView)
    try{
      localStorage.setItem('kitsune-'+current+'-skin',name)
      localStorage.setItem('kitsune-'+current+'-alternate',String(variantView))
    }catch{}
    selectPlayer(current)
  }
  buy.onclick=()=>{
    const name=pending,wallet=wallets[current]
    const key=shopKey(name,variantView)
    const previousBalance=wallet.coins
    if(!name||!race.buy(wallet,key))return
    if(!saveWallet(current)){
      wallet.coins=previousBalance
      wallet.owned.pop()
      message.textContent='Could not save this purchase. Your Kitsune Tokens were returned.'
      return
    }
    equip(name)
    message.textContent=label(name,variantView)+' unlocked and equipped!'
  }
  shop.onclick=()=>{
    const onlyShop=shop.getAttribute('aria-pressed')!=='true'
    shop.setAttribute('aria-pressed',onlyShop)
    shop.textContent=onlyShop?'All skins':'Skin shop'
    selectPlayer(current,variantView,collection.value)
  }
  const fields=document.querySelectorAll('#nameFields input')
  fields.forEach((input,id)=>{
    input.value=outfits[id].name||''
    input.onfocus=()=>selectPlayer(id)
    input.oninput=()=>{
      outfits[id].name=race.nickname(input.value)
      try{localStorage.setItem('kitsune-'+id+'-name',outfits[id].name)}catch{}
    }
  })
  function selectPlayer(id,alt=!outfits[id].ownerSkin&&!!outfits[id].alternate,theme=race.collectionSkins[outfits[id].ownerSkin||outfits[id].skin]?.theme||''){
    collection.value=theme
    variantView=alt
    toggle.setAttribute('aria-pressed',alt)
    const page=alt?'variants':theme
    if(grid.dataset.page!==page){
      grid.replaceChildren()
      buildGallery(alt,theme)
      grid.dataset.page=page
    }
    current=id
    showTitles(id)
    pending=null
    buy.hidden=true
    message.textContent=''
    balance.dataset.wallet=id
    showCoins(id)
    screen.style.setProperty('--player','#'+colors[id])
    tabs.forEach((tab,i)=>{
      tab.textContent='P'+(i+1)+' · '+(outfits[i].ownerSkin||label(outfits[i].skin,outfits[i].alternate))
      tab.setAttribute('aria-pressed',i===id)
    })
    for(const button of grid.children){
      const name=button.value,key=shopKey(name,button.dataset.alt==='true'),price=race.prices[key]
      button.hidden=button.dataset.alt!==String(alt)||shop.getAttribute('aria-pressed')==='true'&&!price
      if(name===savedOwnerSkin&&id!==0)button.hidden=true
      const equipped=outfits[id].ownerSkin||shopKey(outfits[id].skin,outfits[id].alternate)
      button.setAttribute('aria-pressed',key===equipped)
      if(price){
        const cost=button.querySelector('b'),owned=race.owns(wallets[id],key)
        cost.classList.toggle('tokenPrice',!owned)
        cost.textContent=owned?'✓ Owned':tokenAmount(price)
      }
    }
  }
  function buildGallery(alt,theme){
    const stage=new T.Scene(), lens=new T.OrthographicCamera(-1.97,1.97,1.6,-1.6,.1,30)
    stage.background=new T.Color(0x10182e)
    const keyLight=new T.DirectionalLight(0xffebcd,2.28)
    keyLight.position.set(4,8,5)
    stage.add(new T.HemisphereLight(0xffeeff,0x968ccc,1.65),keyLight)
    const size=renderer.getDrawingBufferSize(new T.Vector2())
    renderer.setViewport(0,0,320/renderer.getPixelRatio(),260/renderer.getPixelRatio())
    for(const name of Object.keys(alt?variants:coats)){
      if(Object.hasOwn(race.ownerSkins,name)&&name!==savedOwnerSkin)continue
      if((race.collectionSkins[name]?.theme||'')!==theme)continue
      const title=label(name,alt)
      const button=document.createElement('button'),canvas=document.createElement('canvas')
      canvas.width=320
      canvas.height=260
      const starfire=name==='Starfire Kitsune'
      lens.zoom=starfire?1/1.24:1
      lens.updateProjectionMatrix()
      lens.position.set(starfire?-5:5,starfire?4.6:name.endsWith('Kitsune')?8:3.2,6)
      lens.lookAt(0,.85,0)
      if(starfire)lens.translateX(-.57).translateY(.37)
      const model=animal(stage,name,alt)
      if(starfire)model.animate(0,false)
      renderer.render(stage,lens)
      canvas.getContext('2d').drawImage(renderer.domElement,0,size.y-260,320,260,0,0,320,260)
      stage.remove(model.root)
      button.value=name
      button.dataset.alt=String(alt)
      const detail=document.createElement('span')
      const skin=race.collectionSkins[name]
      if(skin){
        const animal=document.createElement('strong')
        const species={Kitsune:'Nine-tailed fox',Stag:'Male deer',Mare:'Female horse',Lynx:'Lynx (wild cat)'}
        animal.textContent=species[skin.species]||skin.species
        detail.append(animal,document.createElement('br'),
          skin.ability+' ability · '+race.abilities[skin.ability],document.createElement('br'),
          skin.theme+' bonus · '+race.themeAbilities[skin.theme])
      }else detail.textContent=(alt?name+' / ':'')+(race.ownerSkins[name]||race.abilities[name])
      button.title=alt?title+' / '+name:skinDetails[name]||title+' · '+detail.textContent
      button.append(canvas,alt?title:name==='Kitsune'?'Nine-tail Kitsune':name,detail)
      const cost=document.createElement('b')
      const key=shopKey(name,alt),price=race.prices[key]
      if(!price)cost.textContent=name===savedOwnerSkin?'Admin':'Free'
      button.append(cost)
      button.onclick=()=>{
        const wallet=wallets[current]
        if(current===0&&name===savedOwnerSkin||race.owns(wallet,key))return equip(name)
        const missing=price-wallet.coins
        pending=name
        message.textContent=missing>0?title+' · Need '+tokenAmount(missing,true):'Unlock this look'
        buy.textContent='Buy '+title+' · '+tokenAmount(price)
        buy.hidden=missing>0
      }
      grid.append(button)
    }
    renderer.setViewport(0,0,innerWidth,innerHeight)
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>selectPlayer(i))
  for(const link of [...modes,...$('#bonusLevels').children])link.onclick=event=>{
    event.preventDefault()
    destination=link
    const [target,level]=link.hash.replaceAll('%20',' ').split('/')
    tabs[1].hidden=target!=='#duo'
    fields[1].parentElement.hidden=tabs[1].hidden
    $('#nameFields span').textContent=target==='#duo'?'P1 name':target==='#multi'?'LAN nickname':'Your name'
    fields[0].placeholder=target==='#multi'?'Auto-assign':'Ember'
    $('#skinMode').textContent=link.querySelector('b').textContent+' · '+level
    const run=loadRun(target.slice(1),0)
    $('#skinMode').textContent+=' · '+run.health+' HP · No healing'
    if(race.aiSpeed[level])$('#skinMode').textContent+=' · −'+race.touchDamage+' HP per AI touch unless immune'
    if(race.bonusLevels[level])$('#skinMode').textContent=race.bonusLevels[level].name+' · '+race.bonusLevels[level].rule+' in '+race.bonusLevels[level].seconds+'s'
    $('#playSkin').textContent=target==='#multi'?'Join lobby →':'Start race →'
    shop.setAttribute('aria-pressed','false')
    shop.textContent='Skin shop'
    selectPlayer(0)
    $('#choices').hidden=true
    screen.hidden=false
    screen.scrollTop=0
    tabs[0].focus({preventScroll:true})
  }
  $('#skinBack').onclick=()=>{
    screen.hidden=true
    $('#choices').hidden=false
    destination.focus()
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!screen.hidden)$('#skinBack').click()
  })
  $('#playSkin').onclick=()=>location.hash=destination.hash
}
let bots=[]
let aiPaused=false
function setAIPaused(paused){
  if(aiPaused===paused)return
  aiPaused=paused
  const button=$('#pauseAI')
  button.textContent=paused?'Resume AI':'Pause AI'
  button.setAttribute('aria-pressed',String(paused))
}
colors.push('47184e','47184e')
const thieves=[10,11].map(id=>{
  const model=fox(id)
  model.g.visible=false
  flat(model.g,ring,'ff325e',0,.06,0,1)
  dress(model,'Thief')
  return model
})
function drawThieves(states,t){
  thieves.forEach(({g,body},i)=>{
    const bot=states[i]
    g.visible=!!bot
    if(!bot)return
    g.position.set(bot.x,0,bot.z)
    thieves[i].model.animate(t,!aiPaused&&!bot.wait)
    body.rotation.y=bot.angle
    body.position.y=aiPaused||bot.wait?0:.14*Math.abs(Math.sin(t*14))
  })
}
function stolenText(states){
  return (aiPaused?'AI paused':'AI level '+states[0].level)+' · Stolen fruit: '+states.reduce((sum,b)=>sum+b.stolen,0)
}
const {tiers,points,tints}=fruitRules
const best=points.indexOf(Math.max(...points.slice(0,fruitRules.tydzy)))
$('#raceTip').innerHTML='Each skin has an automatic ability. Base speed is '+race.playerSpeed+' units per second.<br>'+
  'Look for <strong style="color:#'+tints[best]+'">'+tiers[best]+' fruit</strong> for '+points[best]+' points.'
function fruitReward(i){
  return tokenAmount(fruitRules.coins[i])
}
let rareBoost=false
function showFruitGuide(level,boost=false){
  const guide=$('footer')
  if(bonus){
    guide.style.display='flex'
    guide.style.justifyContent='center'
    guide.textContent=bonus.rule+' · Finish for '+bonus.reward+' tokens'
    return
  }
  if(guide.dataset.difficulty===level&&rareBoost===boost)return
  rareBoost=boost
  const rarity=$('#rareBoost')
  rarity.value=String(fruitRules.multiplier(boost))
  $('#activeRarity').textContent=rarity.selectedOptions[0].textContent
  guide.dataset.difficulty=level
  const odds=fruitRules.odds(level,boost)
  guide.innerHTML=tiers.slice(0,odds.length).map((name,i)=>{
    const effect=i===fruitRules.tydzy?'Skip round':points[i]+' pts'
    return '<span><i style="color:#'+tints[i]+'"></i>'+name+
      ' <b title="'+fruitReward(i)+'" aria-label="'+fruitReward(i)+'">'+fruitRules.coins[i]+'</b>'+
      '<small>'+effect+' · '+odds[i]+'%</small></span>'
  }).join('')
}
showFruitGuide(difficulty)
const fruits=[]
const apple=new T.LatheGeometry([[0,-.32],[.14,-.37],[.27,-.33],[.38,-.17],[.43,.05],[.41,.21],[.34,.32],[.21,.36],[.09,.31],[0,.24]].map(([r,y])=>new T.Vector2(r,y)),24)
const pear=new T.LatheGeometry([[0,-.41],[.17,-.41],[.32,-.32],[.4,-.14],[.38,.02],[.24,.22],[.16,.42],[0,.46]].map(([r,y])=>new T.Vector2(r,y)),24)
const skins=tints.map(color=>new T.MeshPhongMaterial({color:'#'+color,specular:0x645146,shininess:32}))
skins[fruitRules.tydzy].emissive.setHex(0x2189a0)
const stem=new T.CylinderGeometry(.026,.044,.31,7)
function animateFruit(item,t){
  if(bonus){
    const target=race.bonusTarget(requested,active[0].bonusCount)
    item.g.scale.setScalar(target===null?1:item.type===target?1.24+.09*Math.sin(t*6):.65)
  }
  item.f.position.y=.47+.024*Math.sin(t*2+item.x)
  if(item.type>=fruitRules.tydzy){
    item.f.position.y=.78+.11*Math.sin(t*3)
    item.f.rotation.y=t*2
  }
}
function spawn(type,remote){
  const g=group(scene,0,0,0)
  if(remote)g.position.set(remote.x,0,remote.z)
  else for(let i=0;i<100;i++){
    g.position.set(rand(-13.5,13.5),0,rand(-7.3,7.3))
    if([...players,...fruits].every(o=>o.g.position.distanceTo(g.position)>2)) break
  }
  contact(g,1.36,1.14)
  flat(g,ring,tints[type],0,.05,0,.52)
  const f=group(g,0,.6,0)
  f.rotation.y=g.position.x*3
  const fruit=new T.Mesh(type===1||type===3?pear:type===4?oval:apple,skins[type])
  fruit.receiveShadow=true
  f.add(fruit)
  mesh(f,stem,'#503028',0,.425,0,.96).rotation.z=-.3
  mesh(f,oval,'#78b642',.21,.55,0,.46,.085,.24).rotation.z=.46
  mesh(f,oval,'#c2df73',.21,.59,0,.38,.018,.022).rotation.z=.46
  if(tiers[type]==='Haker'){
    flat(f,ring,'ff304d',0,0,0,.64)
    for(const side of [-1,1]){
      mesh(f,cone,'27152e',side*.28,.45,0,.26,.54,.26).rotation.z=-side*.38
    }
  }
  if(tiers[type]==='God') for(let i=-1;i<=1;i++) mesh(f,cone,'ffe47a',i*.24,.75,0,.19,.32,.19)
  if(tiers[type]==='Sunflare'){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6
      mesh(f,cone,'ffcf38',.59*Math.sin(a),.59*Math.cos(a),0,.18,.44,.18).rotation.z=-a
    }
  }
  if(tiers[type]==='Moonstone'){
    mesh(f,ring,'e6ffff',0,.72,0,.52).rotation.x=Math.PI/2
    for(const side of [-1,1])mesh(f,gem,'ceffff',side*.56,0,0,.24,.56,.24)
  }
  if(type===fruitRules.vault){
    for(const side of [-1,1]){
      mesh(f,ring,'fff28a',0,0,side*.47,.34)
      mesh(f,gem,'fffde0',0,0,side*.5,.29,.48,.15)
    }
    for(let i=-2;i<=2;i++)mesh(f,cone,'ffdc49',i*.17,.7,0,.2,i%2?.35:.6,.2)
  }
  if(tiers[type]==='Void Star'){
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5
      mesh(f,gem,'ff7bed',.67*Math.sin(a),.67*Math.cos(a),0,.27,.58,.27).rotation.z=-a
    }
    mesh(f,ring,'261042',0,0,0,.58)
  }
  if(type===fruitRules.tydzy){
    for(const s of [-1,1]){
      const orbit=mesh(f,ring,s===1?'ffdf72':'81ffff',0,0,0,.69)
      orbit.rotation.set(.95,s*.78,0)
      mesh(orbit,gem,'ffffff',s,0,0,.24)
    }
    mesh(f,gem,'fff49b',0,.94,0,.38,.58,.38)
  }
  const item={g,f,type,id:remote?.id,x:g.position.x,z:g.position.z}
  fruits.push(item)
  return item
}
const keys=new Set(),dialog=$('dialog')
// Retain only a short window of positions and the best pickup of this race.
const replayCamera=new T.PerspectiveCamera(36,1,.15,75)
const sightLine=new T.Raycaster()
const closeupSphere=new T.SphereGeometry(.5,36,24)
const smoothEar=new T.ConeGeometry(.5,1,18)
const replayGrass=new T.MeshLambertMaterial({side:T.DoubleSide})
let turf
function grassBlades(){
  const positions=[]
  for(let i=0;i<14500;i++){
    const x=rand(-15,15),z=rand(-8.5,8.5),h=rand(.04,.15)
    for(let j=0;j<3;j++){
      const a=rand(0,Math.PI*2),dx=Math.cos(a),dz=Math.sin(a)
      positions.push(x-.013*dz,0,z+.013*dx,x+.013*dz,0,z-.013*dx,
        x+.07*dx,h*rand(.65,1.2),z+.07*dz)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const normals=new Float32Array(positions.length)
  for(let i=1;i<normals.length;i+=3)normals[i]=1
  geo.setAttribute('normal',new T.BufferAttribute(normals,3))
  return geo
}
// Short tapered strands on the coat follow the animated body parts.
function coatGeometry(count=6200){
  const positions=[],normals=[],colors=[]
  const n=new T.Vector3(),side=new T.Vector3(),base=new T.Vector3()
  for(let i=0;i<count;i++){
    n.randomDirection()
    base.copy(n).multiplyScalar(.494)
    side.set(n.z,0,-n.x).normalize().multiplyScalar(rand(.003,.011))
    const len=rand(.013,.041),shade=rand(.55,1.28)
    positions.push(base.x+side.x,base.y,base.z+side.z,base.x-side.x,base.y,base.z-side.z,
      base.x+n.x*len,base.y+n.y*len-.012,base.z+n.z*len-.022)
    for(let j=0;j<3;j++){
      normals.push(n.x,n.y,n.z)
      const value=shade*(j===2?1.22:.82)
      colors.push(value,value,value)
    }
  }
  const geo=new T.BufferGeometry()
  for(const [key,data] of Object.entries({position:positions,normal:normals,color:colors}))
    geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
  return geo
}
let strands
const furMaterials=new Map()
function detailHero(model,kind,alternate){
  const palette=alternate&&variants[kind]?variants[kind].slice(1):coats[kind]
  if(!model.head||model.human||model.grounded)return
  const canine=kind!=='Starfire Kitsune'&&(kind==='Fox'||kind==='Wolf'||kind.endsWith('Kitsune'))
  if(canine){
    model.head.scale.set(.76,.78,1.04)
    model.head.position.set(0,1.02,.73)
    const neck=palette[0]
    mesh(model.root,oval,neck,0,.86,.45,.64,.62,.75).rotation.x=-.45
    const muzzle=mesh(model.head,smoothEar,palette[1],0,-.09,.41,.45,.53,.38)
    muzzle.rotation.x=Math.PI/2+.1
  }
  const pieces=[]
  model.root.traverse(m=>{if(m.isMesh)pieces.push(m)})
  for(const m of pieces){
    if(m.geometry===cone)m.geometry=smoothEar
    if(m.geometry!==oval)continue
    m.geometry=closeupSphere
    if(m.scale.x<.23||m.scale.y<.24||m.scale.z<.22||!m.material.isMeshLambertMaterial)continue
    if(!furMaterials.has(m.material)){
      const fur=new T.MeshLambertMaterial({
        color:m.material.color,vertexColors:true,side:T.DoubleSide
      })
      // Strand normals point out of the coat on both faces.
      fur.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
          T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
      }
      furMaterials.set(m.material,fur)
    }
    strands??=coatGeometry()
    const hairs=new T.Mesh(strands,furMaterials.get(m.material))
    hairs.name='coat'
    m.add(hairs)
  }
  if(kind==='Mare')return
  const long=kind==='Wolf'||kind==='Fox'
  for(const s of [-1,1])for(let i=-1;i<=1;i++){
    const whisker=mesh(model.head,cone,'#e5d6bd',s*.355,-.145+i*.048,long?.54:.46,.009,.39,.009)
    whisker.rotation.z=s*(Math.PI/2+i*.18)
    whisker.rotation.y=s*.22
  }
}
// Lens blur uses actual distance from the camera and keeps the subject in focus.
function replayLens(){
  if(!renderer.capabilities.isWebGL2)return null
  const target=new T.WebGLRenderTarget(1,1)
  target.depthTexture=new T.DepthTexture(1,1)
  const pass=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={
    picture:{value:target.texture},depthMap:{value:target.depthTexture},
    pixel:{value:new T.Vector2()},focusDistance:{value:6},
    nearPlane:{value:replayCamera.near},farPlane:{value:replayCamera.far}
  }
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy*2.,0.,1.);}`,
    fragmentShader:`varying vec2 vUv;
      uniform sampler2D picture,depthMap;
      uniform vec2 pixel;
      uniform float focusDistance,nearPlane,farPlane;
      void main(){
        float z=texture2D(depthMap,vUv).x;
        float d=nearPlane*farPlane/(farPlane-z*(farPlane-nearPlane));
        float radius=clamp((abs(d-focusDistance)-1.15)*1.45,0.,7.);
        vec3 col=texture2D(picture,vUv).rgb;
        if(radius>.25){
          for(int i=0;i<16;i++){
            float a=float(i)*2.39996;
            vec2 offset=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/16.);
            col+=texture2D(picture,vUv+pixel*offset*radius).rgb;
          }
          col/=17.;
        }
        vec2 v=vUv-.5;
        col*=1.08-.64*dot(v,v);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  pass.add(new T.Mesh(plane,material))
  return {render(distance){
    const size=renderer.getDrawingBufferSize(new T.Vector2())
    const scale=Math.min(1,1440/size.x,960/size.y)
    target.setSize(Math.round(size.x*scale),Math.round(size.y*scale))
    uniforms.pixel.value.set(1/target.width,1/target.height)
    uniforms.focusDistance.value=distance
    renderer.setRenderTarget(target)
    renderer.render(scene,replayCamera)
    renderer.setRenderTarget(null)
    renderer.render(pass,screen)
  },dispose(){target.dispose();material.dispose()}}
}
const clipUI=$('#highlight')
let passage=null
const hallExit=39
const previewHall=location.hash==='#solo/OK/hallway'
function difficultyGate(p,from,to){
  if(!previewHall&&matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const world=new T.Scene(),lens=new T.PerspectiveCamera(41,1,.1,80)
  world.background=new T.Color(0xffdfae)
  world.fog=new T.Fog(0xffdfae,12,38)
  const sun=new T.DirectionalLight(0xffe0b1,2.4)
  sun.position.set(-6,8,4)
  world.add(sun,new T.HemisphereLight(0xfff5ff,0x9690b5,1.6))
  const accent=['#67359d','#14657c','#ab3453'][p.id%3]
  const hinges=[]
  for(let row=-9;row*1.5-3<hallExit+16;row++){
    const z=row*1.5-3
    for(let col=-1;col<=1;col++)
      mesh(world,box,(row+col)%2?'#8e8191':'#a3969c',col*2,-.22,z,1.99,.44,1.49)
    mesh(world,box,accent,0,.012,z,2.95,.02,1.5)
    for(const side of [-1,1]){
      mesh(world,box,'#f8be70',side*1.37,.026,z,.07,.015,1.5)
      mesh(world,box,'#605771',side*3,.08,z,.46,.48,1.48)
      if(row%2===0)mesh(world,box,'#484459',side*3,.41,z,.52,1.08,.52)
      if(row>=0)mesh(world,cone,'#696487',side*(7+row),0,-7-row,9,12+row%4*5,12)
      else mesh(world,cone,'#66758a',side*(7-row),0,7-row,9,10-row%4*4,12)
    }
  }
  function doorway(at,banner,wood){
    const gate=group(world,0,0,at)
    for(const side of [-1,1]){
      const hinge=group(gate,side*2,0,0)
      hinges.push({hinge,side,at})
      for(let i=0;i<5;i++)mesh(hinge,box,wood[i%2],-side*(i+.5)*.4,2,0,.39,4,.2)
      for(const face of [-1,1]){
        for(const y of [.44,3.56])mesh(hinge,box,'#33273a',-side,y,face*.12,2,.23,.1)
        mesh(hinge,gem,'ffca61',-side*1.7,1.8,face*.18,.28,.5,.24)
        mesh(gate,box,'#e3a659',side*2.03,2,face*.59,.17,4,.23)
      }
      for(let i=0;i<9;i++){
        mesh(gate,box,i%2?'#474563':'#545574',side*3.48,i*.66+.33,0,2.94,.65,2)
      }
      mesh(gate,box,banner,side*3.48,3.6,1.04,1.36,4,.09)
      mesh(gate,gem,'ffce73',side*3.48,3.5,1.13,.8,1.6,.2)
      mesh(gate,cone,banner,side*3.48,8,0,4.7,4.4,4.7)
      const torch=new T.PointLight(0xff9e42,3,4)
      torch.position.set(side*2.45,2,1.7)
      gate.add(torch)
      mesh(gate,gem,'ffe08e',side*2.45,2,1.4,.34,.85,.34)
    }
    mesh(gate,box,'#474563',0,4.65,0,4.2,1.3,1.4)
    mesh(gate,box,'#e3a659',0,4,.72,4.25,.18,.2)
    mesh(gate,gem,'ffdc85',0,4.4,.86,.8,1,.32)
    mesh(gate,box,'#e3a659',0,.03,0,4,.035,.28)
  }
  doorway(-3,accent,['#603530','#80432e'])
  doorway(hallExit,'#166779',['#12405a','#22647a'])
  // A torchlit hall connects the two thresholds.
  const middle=(hallExit-3)/2
  mesh(world,box,'#35334b',0,4.5,middle,6,.5,hallExit+3)
  for(const side of [-1,1]){
    for(let i=0;i<7;i++)mesh(world,box,i%2?'#474563':'#545574',side*2.8,.33+i*.66,middle,.44,.65,hallExit+1)
    for(let z=-1.5;z<hallExit;z+=1.5){
      mesh(world,box,'#39374f',side*2.5,2.1,z,.34,4.2,.32)
      mesh(world,gem,'ffcf72',side*2.27,2.35,z,.22,.65,.22)
    }
  }
  const runner=group(world,0,0,-9)
  contact(runner,2.3,1.9)
  const model=animal(runner,p.skin,p.alternate)
  passage={world,lens,runner,model,hinges,start:performance.now()}
  document.body.classList.add('replaying')
  clipUI.querySelector('small').textContent=previewHall?'HALLWAY PREVIEW':from.toUpperCase()+' CLEARED'
  clipUI.querySelector('strong').textContent='Entering '+to
  clipUI.querySelector('output').textContent=names[p.id]+' · '+(p.alternate?variants[p.skin][0]:p.skin)
  clipUI.querySelector('progress').value=0
  clipUI.hidden=false
}
function closePassage(){
  if(!passage)return
  passage=null
  clipUI.hidden=true
  document.body.classList.remove('replaying')
}
function drawPassage(now){
  const {world,lens,runner,model,hinges,start}=passage
  const distance=hallExit+15
  const t=Math.max(0,(now-start)/1000),u=Math.min(1,t*4/distance)
  if(u===1){closePassage();return}
  const z=-9+distance*u
  for(const {hinge,side,at} of hinges){
    const open=T.MathUtils.smoothstep(z,at-4.9,at-1.75)
    hinge.rotation.y=-side*open*1.55
  }
  runner.position.z=z
  model.animate(t,true)
  if(!model.robot&&!model.grounded)model.root.position.y=.085*Math.cos(t*16)**2
  lens.aspect=innerWidth/innerHeight
  lens.updateProjectionMatrix()
  const scale=Math.max(1,.88/lens.aspect)
  if(z<hallExit-2.65){
    // Stay behind the runner until the entire character is inside the hall.
    const follow=T.MathUtils.smoothstep(z,-8,-2)
    lens.position.set(1.5-1.35*follow,2.9-.75*follow,z-5.6*scale)
    lens.lookAt(0,1.05,z+1.15)
  }else{
    // Watch the second doors finish opening from outside the exit.
    const exit=T.MathUtils.smoothstep(z,hallExit+.7,hallExit+6)
    const angle=.14+1.04*exit
    const radius=(7.4-2.45*exit)*scale
    lens.position.set(Math.sin(angle)*radius,2.55-.65*exit,z+Math.cos(angle)*radius)
    lens.lookAt(0,1.42-.49*exit,z)
  }
  clipUI.querySelector('progress').value=u
  renderer.render(world,lens)
}
const highlights=new Map()
let historyFrames=[],playback=null,raceTime=0
function clearHighlights(){
  historyFrames=[]
  highlights.clear()
  raceTime=0
}
function pose(p){
  return {x:p.x,z:p.z,angle:p.body.rotation.y,y:p.body.position.y,lean:p.body.rotation.z,visible:p.g.visible,skin:p.skin,alternate:p.alternate}
}
function sampleRace(dt){
  raceTime+=dt
  if(historyFrames.length&&raceTime-historyFrames.at(-1).time<.033)return
  historyFrames.push({time:raceTime,actors:players.map(pose),bots:bots.map(b=>({...b})),fruit:fruits.slice()})
  while(historyFrames[0].time<raceTime-1.6)historyFrames.shift()
}
function saveHighlight(p,item,level,gain,end=pose(p)){
  const previous=highlights.get(p.id)
  if(previous&&(!item||(item.type!==fruitRules.tydzy&&gain<previous.gain)))return
  const frames=historyFrames.filter(frame=>frame.bots.length===bots.length).map(frame=>({...frame,actor:frame.actors[p.id]}))
  frames.push({time:raceTime,actor:end,actors:players.map(pose),bots:bots.map(b=>({...b})),fruit:fruits.slice()})
  highlights.set(p.id,{frames,skin:p.skin,alternate:p.alternate,name:names[p.id],id:p.id,item,level,gain})
}
function playHighlights(racers,after){
  if(playback)return
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
    after()
    return
  }
  const queue=racers.map(p=>{
    if(!highlights.has(p.id)&&mode!=='solo')saveHighlight(p,null,p.target?.level??p.level,0)
    return highlights.get(p.id)
  }).filter(Boolean)
  function next(){
    if(!queue.length)return after()
    startHighlight(queue.shift(),next)
  }
  next()
}
function startHighlight(bestClip,after){
  const {name,skin,id,item,level,frames}=bestClip
  const stage=group(scene,0,0,0)
  function actor(kind,alternate){
    const pivot=group(stage,0,0,0)
    contact(pivot,2.2,1.8)
    return {pivot,model:animal(pivot,kind,alternate)}
  }
  const hero=actor(skin,bestClip.alternate)
  detailHero(hero.model,skin,bestClip.alternate)
  if(ground.material.map===terrain.grass){
    turf??=grassBlades()
    replayGrass.color.copy(ground.material.color).multiplyScalar(1.4)
    stage.add(new T.Mesh(turf,replayGrass))
  }
  const rivals=players.map((p,index)=>{
    if(index===id)return null
    const sample=frames.find(f=>f.actors[index].visible)
    return sample?actor(sample.actors[index].skin,sample.actors[index].alternate):null
  })
  const enemies=frames.at(-1).bots.map(()=>actor('Thief'))
  function replayFruit(source){
    const copy=source.g.clone()
    for(const m of copy.children)if(m.geometry===ring)m.visible=false
    stage.add(copy)
    return copy
  }
  const fruit=item?replayFruit(item):null,nearby=new Map()
  for(const frame of frames)for(const f of frame.fruit){
    if(f!==item&&!nearby.has(f)&&Math.hypot(f.x-frame.actor.x,f.z-frame.actor.z)<12)
      nearby.set(f,replayFruit(f))
  }
  const flecks=Array.from({length:item?26:0},(_,i)=>{
    const color=i%3?tints[item.type]:'ffebb8'
    const m=mesh(stage,ball,color,0,0,0,.04)
    return {m,v:new T.Vector3(rand(-1.7,1.7),rand(1,3.8),rand(-1.7,1.7))}
  })
  const rim=new T.DirectionalLight(0xffdbac,1.6)
  stage.add(rim, rim.target)
  const bounce=item?new T.PointLight('#'+tints[item.type],.45,3):null
  if(bounce){
    bounce.position.set(item.x,1,item.z)
    stage.add(bounce)
  }
  stage.traverse(m=>{
    if(m.isMesh&&!m.material.transparent&&!m.material.isMeshBasicMaterial){
      m.receiveShadow=true
      m.castShadow=m.name!=='coat'&&m.geometry!==turf
    }
  })
  const lens=replayLens()
  const fog=scene.fog
  scene.fog=new T.Fog(renderer.getClearColor(new T.Color()),9,39)
  playback={stage,hero,enemies,rivals,nearby,fruit,flecks,rim,bounce,lens,fog,after,start:performance.now(),clip:bestClip}
  keys.clear()
  clipUI.querySelector('small').textContent=item?'BEST MOMENT':'RACE REPLAY'
  clipUI.querySelector('strong').textContent=(mode==='duo'?'P'+(id+1)+' · ':'')+name+' · Level '+level
  clipUI.querySelector('output').textContent=item?tiers[item.type]+' fruit':skin+' · Final moments'
  clipUI.querySelector('progress').value=0
  clipUI.hidden=false
  document.body.classList.add('replaying')
  $('#skipHighlight').focus()
}
function stopHighlight(){
  if(passage)return closePassage()
  if(!playback)return
  const {stage,after,lens,fog}=playback
  lens?.dispose()
  scene.fog=fog
  moon.shadow.needsUpdate=true
  scene.remove(stage)
  playback=null
  document.body.classList.remove('replaying')
  clipUI.hidden=true
  after()
}
$('#skipHighlight').onclick=stopHighlight
function renderHighlight(now){
  const {clip,start,hero,enemies,rivals,nearby,fruit,flecks,rim,bounce,lens}=playback
  const {frames,item,gain}=clip
  const elapsed=Math.max(0,(now-start)/1000)
  const progress=Math.min(1,elapsed/3.8)
  const approach=fruit?Math.min(1,elapsed/2.7):progress
  const time=T.MathUtils.lerp(frames[0].time,frames.at(-1).time,approach*(1.55-.55*approach))
  let i=0
  while(i<frames.length-2&&frames[i+1].time<=time)i++
  const a=frames[i],b=frames[i+1]||a
  const k=b.time>a.time?(time-a.time)/(b.time-a.time):1
  function move(actor,from,to){
    const {pivot,model}=actor
    pivot.position.set(T.MathUtils.lerp(from.x,to.x,k),0,T.MathUtils.lerp(from.z,to.z,k))
    const turn=to.angle-from.angle
    pivot.rotation.y=from.angle+Math.atan2(Math.sin(turn),Math.cos(turn))*k
    model.root.position.y=T.MathUtils.lerp(from.y||0,to.y||0,k)
    model.root.rotation.z=T.MathUtils.lerp(from.lean||0,to.lean||0,k)
    const follow=Math.max(0,elapsed-2.7)
    model.animate(time+follow*.24,from.x!==to.x||from.z!==to.z)
    if(actor===hero&&model.head){
      if(fruit)model.head.rotation.x+=.27*Math.exp(-((elapsed-2.7)**2)/.07)
      // Plant the lowest paw on the field as the animal comes to rest.
      model.root.position.y=0
      pivot.updateMatrixWorld(true)
      let lowest=Infinity
      for(const {knee} of model.legs){
        const m=knee.getObjectByName('paw').matrixWorld.elements
        lowest=Math.min(lowest,m[13]-.5*Math.hypot(m[1],m[5],m[9]))
      }
      model.root.position.y=-lowest+.012
    }
  }
  move(hero,a.actor,b.actor)
  enemies.forEach((enemy,j)=>move(enemy,a.bots[j],b.bots[j]))
  rivals.forEach((r,j)=>{
    if(!r)return
    r.pivot.visible=a.actors[j].visible
    if(r.pivot.visible)move(r,a.actors[j],b.actors[j])
  })
  for(const [source,copy] of nearby)copy.visible=a.fruit.includes(source)
  if(fruit)fruit.visible=approach<1
  const impact=elapsed-2.7
  if(bounce)bounce.intensity=.32+3*Math.exp(-Math.abs(impact)*8)
  for(const {m,v} of flecks){
    m.visible=impact>=0&&impact<.8
    if(!m.visible)continue
    m.position.set(item.x,.48,item.z).addScaledVector(v,impact)
    m.position.y-=4.905*impact*impact
    m.scale.setScalar(.058*(1-impact/.8))
  }
  if(fruit&&!fruit.visible)clipUI.querySelector('output').textContent=tiers[item.type]+' · '+fruitReward(item.type)+' · '+(item.type===fruitRules.tydzy?'Difficulty cleared!':'+'+gain+' points')
  clipUI.querySelector('progress').value=progress
  const focus=hero.pivot.position
  const end=frames.at(-1).actor
  // Choose the side of the racer with more space for the tracking shot.
  const side=end.x*Math.cos(end.angle)-end.z*Math.sin(end.angle)>0?-1:1
  const angle=end.angle+side*(1.45-progress*.78)
  replayCamera.aspect=innerWidth/innerHeight
  const radius=(8.2-3.4*Math.sin(progress*1.57))*Math.max(1,1/replayCamera.aspect)
  const x=focus.x+radius*Math.sin(angle),z=focus.z+radius*Math.cos(angle)
  const lift=Math.max(0,Math.abs(x)-13,Math.abs(z)-6)
  replayCamera.position.set(x,2.25+2.8*(1-progress)**2+lift*1.6,z)
  replayCamera.lookAt(focus.x,.69,focus.z)
  rim.position.set(focus.x-4*Math.sin(angle+.7),3,focus.z-4*Math.cos(angle+.7))
  rim.target.position.copy(focus)
  replayCamera.updateProjectionMatrix()
  const hidden=[...players,...thieves,...fruits].filter(obj=>obj.g.visible)
  for(const obj of hidden)obj.g.visible=false
  // Cut away only scenery that passes directly between the lens and the racer.
  replayCamera.updateMatrixWorld()
  const occluders=new Set()
  const decor=sceneryGroups.find(g=>g.visible)
  if(decor&&lift>0){
    sightLine.far=replayCamera.position.distanceTo(focus)-.55
    for(const u of [-.12,0,.12]){
      sightLine.setFromCamera({x:u,y:0},replayCamera)
      for(const hit of sightLine.intersectObject(decor,true)){
        let part=hit.object
        while(part.parent!==decor)part=part.parent
        occluders.add(part)
      }
    }
    for(const part of occluders)part.visible=false
  }
  moon.shadow.needsUpdate=true
  if(lens)lens.render(replayCamera.position.distanceTo(focus))
  else renderer.render(scene,replayCamera)
  for(const part of occluders)part.visible=true
  for(const obj of hidden)obj.g.visible=true
  if(progress===1)stopHighlight()
}
let active,won,started,remaining,endsAt
function showTimer(ms,level=bonus?.name||difficulty){
  const timer=$('#timer'),value=race.clock(ms)
  if(timer.dataset.level!==level)timer.dataset.level=level
  if(timer.textContent!==value)timer.textContent=value
  timer.classList.toggle('urgent',ms<=(bonus?10000:60000))
}
function roundCount(p){
  const run=runs[lan?0:p.id]
  const title=titleBooks[lan?0:p.id].selected
  return (title?title+' · ':'')+'Rounds cleared: '+run.done.size+' / '+difficulties.length
}
function raceNotice(text){
  const notice=$('#raceNotice')
  notice.textContent=text
  notice.hidden=!text
}
function timeout(){
  menu(null,'Time’s up! Clear all 10 levels to finish this round.')
}
function showHealth(meter,health){
  const previous=Number(meter.dataset.hp)
  if(previous===health)return
  meter.dataset.hp=health
  meter.textContent=health+' / '+race.maxHealth+' HP'
  meter.style.setProperty('--hp',health/race.maxHealth*100+'%')
  if(health<previous)meter.animate([{backgroundColor:'#ff4158',transform:'scale(1.04)'},{backgroundColor:'transparent',transform:'scale(1)'}],350)
}
function update(p){
  if(bonus){
    const target=race.bonusTarget(requested,p.bonusCount)
    const label=p.card.querySelector('.rounds')
    label.textContent=[titleBooks[p.id].selected,target===null?'Grab any fruit':'Target · '+tiers[target]].filter(Boolean).join(' · ')
    label.style.color=target===null?'white':'#'+tints[target]
    p.card.querySelector('span').textContent=bonus.name+' · '+p.bonusCount+'/'+bonus.goal
    p.card.querySelector('.track div').style.width=100*p.bonusCount/bonus.goal+'%'
    return
  }
  p.card.querySelector('.rounds').textContent=roundCount(p)
  p.card.querySelector('span').textContent='Lv '+p.level+' · '+p.score+'/'+(50*p.level)
  p.card.querySelector('.track div').style.width=Math.min(100,2*p.score/p.level)+'%'
}
function reset(){
  clearHighlights()
  dialog.close()
  raceNotice('')
  window.stopWomp?.()
  keys.clear()
  started=won=false
  bots=race.thieves(difficulty)
  drawThieves(bots,0)
  remaining=bonus?bonus.seconds*1000:race.durations[difficulty]
  showTimer(remaining)
  active=players.slice(0,mode==='solo'?1:2)
  for(const p of players){
    if(p.failedRun)runs[p.id].clear()
    p.failedRun=false
    p.g.visible=active.includes(p)
    p.card.hidden=!p.g.visible
    if(!p.card.querySelector('.rounds')){
      const count=document.createElement('div')
      count.className='rounds'
      const badge=document.createElement('b')
      badge.className='coinBadge'
      badge.dataset.wallet=p.id
      const stats=document.createElement('div')
      stats.className='raceStats'
      stats.append(count,badge)
      p.card.append(stats)
      showCoins(p.id)
    }
    p.card.querySelector('strong').textContent='P'+(p.id+1)+' · '+names[p.id]
    p.g.position.set(active.length===1?0:p.id?6:-6,0,0)
    p.heading=p.body.rotation.y=0
    p.level=1
    p.score=0
    p.bonusCount=0
    race.resetHealth(p,runs[p.id].health)
    const meter=p.card.querySelector('.health')
    meter.hidden=!!bonus
    showHealth(meter,p.health)
    race.resetAbility(p)
    update(p)
  }
  while(fruits.length)scene.remove(fruits.pop().g)
  if(bonus){
    for(let i=0;i<30;i++)spawn(i%6)
    $('#hint').textContent='Move with WASD or arrows to start'
    return
  }
  if(!lan)showFruitGuide(difficulty,rareBoost)
  fruitRules.seed(22,spawn,Math.random,difficulty,rareBoost)
  $('#hint').textContent=(active.length===1?'Move with WASD or arrows':names[0]+' uses WASD · '+names[1]+' uses arrows')+' · Clear 10 levels to finish '+difficulty
}
let nextDifficulty
function menu(winner,loss,tydzy=false){
  won=!!(winner||loss)
  if(won&&!lan)showFruitGuide(difficulty)
  if(won&&!lan)setAIPaused(false)
  if(started)remaining=Math.max(0,endsAt-performance.now())
  keys.clear()
  raceNotice('')
  dialog.dataset.end=String(won)
  if(bonus){
    const count=active[0].bonusCount
    $('dialog h2').textContent=winner?'Bonus cleared!':loss?'Time’s up!':'Paused'
    $('dialog p').textContent=bonus.name+' · '+count+'/'+bonus.goal+' · '+bonus.rule
    let result='Win '+bonus.reward+' Kitsune Tokens'
    if(winner){
      const before=BigInt(wallets[0].coins)
      earnCoins(0,bonus.reward)
      const added=BigInt(wallets[0].coins)-before
      result='+'+tokenAmount(added)+(added<BigInt(bonus.reward)?' · Balance limit reached':'')
      const unlock=awardTitles(0,requested)
      if(unlock)result+=' · '+unlock
    }
    $('#roundResult').textContent=result
    $('#restart').textContent=won?'Play again':'Restart'
    $('#resume').hidden=won
    dialog.showModal()
    return
  }
  if(winner)finishRound(runs[winner.id],difficulty)
  nextDifficulty=winner?nextRound(runs[winner.id]):loss?'Easy':difficulty
  if(tydzy)nextDifficulty=race.afterTydzy(difficulty,runs[winner.id].done)
  const complete=winner&&!nextDifficulty
  const unlock=winner?awardTitles(winner.id,difficulty,complete,winner.id===1&&ownerUnlocked):''
  const title=complete?'You win!':difficulty+' ✓ Done'
  $('dialog h2').textContent=winner?(active.length===1?title:names[winner.id]+' · '+(complete?'Wins!':title)):loss?'Good luck next time!':'Paused'
  $('dialog p').textContent=winner?(complete?'All six difficulties cleared!':'All 10 levels cleared. Next up: '+nextDifficulty):loss||'Finish all 10 levels to mark this round done.'
  $('#roundResult').replaceChildren(...active.map(p=>{
    const result=document.createElement('section')
    result.textContent=(active.length>1?names[p.id]+' · ':'')+roundCount(p)+' · '+p.health+' HP'
    result.append(checklist(runs[p.id]))
    if(p===winner&&unlock)result.append(unlock)
    if(loss||(won&&p.failedRun)||complete)runs[p.id].clear()
    return result
  }))
  $('#restart').textContent=!won?'Restart':winner&&!complete?'Next → '+nextDifficulty:'Start again · Easy'
  $('#resume').hidden=won
  if(winner&&nextDifficulty){
    try{
      sessionStorage.setItem('kitsune-gate-'+mode,JSON.stringify({id:winner.id,from:difficulty,to:nextDifficulty}))
    }catch{}
  }
  if(won)playHighlights(active,()=>{
    if(tydzy&&nextDifficulty)location.hash=mode+'/'+nextDifficulty
    else dialog.showModal()
  })
  else dialog.showModal()
}
$('#restart').onclick=()=>{
  if(bonus)return reset()
  const target=nextDifficulty||'Easy'
  if(target===difficulty)reset()
  else location.hash=mode+'/'+target
}
$('#resultModes').onclick=()=>location.hash=''

$('#resume').onclick=resumeRace
$('#pause').onclick=()=>menu()
dialog.oncancel=e=>{e.preventDefault();if(!won)resumeRace()}
function resumeRace(){
  if(started)endsAt=performance.now()+remaining
  dialog.close()
}
onblur=()=>{keys.clear();if(!passage&&started&&!dialog.open&&!playback)menu()}
onkeydown=e=>{
  if(passage&&(e.code==='Escape'||e.code==='Space')){
    e.preventDefault()
    closePassage()
    return
  }
  if(playback){
    if(e.code==='Escape'||e.code==='Space'){e.preventDefault();stopHighlight()}
    return
  }
  if(picking||dialog.open)return
  if(e.code==='Escape'&&!lan)return menu()
  if(e.code.startsWith('Arrow'))e.preventDefault()
  keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
function replaceFruit(item){
  scene.remove(item.g)
  fruits.splice(fruits.indexOf(item),1)
  spawn(fruitRules.roll(Math.random(),difficulty,rareBoost))
}
function collect(p,item){
  if(bonus){
    const target=race.bonusTarget(requested,p.bonusCount)
    scene.remove(item.g)
    fruits.splice(fruits.indexOf(item),1)
    spawn(item.type<6?item.type:target??0)
    if(target===null||item.type===target)p.bonusCount++
    update(p)
    if(p.bonusCount>=bonus.goal)menu(p)
    return
  }
  earnCoins(p.id,fruitRules.coins[item.type],item.type===fruitRules.vault)
  const level=p.level
  const finished=race.pickup(p,item.type,points[item.type])
  saveHighlight(p,item,level,p.lastGain)
  replaceFruit(item)
  if(finished){
    won=true
    menu(p,null,item.type===fruitRules.tydzy)
  }
  update(p)
}
function step(dt,t){
  sampleRace(dt)
  for(const item of fruits)animateFruit(item,t)
  for(const p of active){
    if(!p.health)continue
    const down=(key,arrow)=>Number((!p.id&&keys.has('Key'+key))||((p.id||active.length===1)&&keys.has('Arrow'+arrow)))
    const x=down('D','Right')-down('A','Left'),z=down('S','Down')-down('W','Up')
    const len=Math.hypot(x,z),pos=p.g.position
    const speed=race.speed(p,dt,pos.x,pos.z,x&&z)*(bonus===race.bonusLevels.Rush?2:1)
    if(len){
      if(!started)endsAt=performance.now()+remaining
      started=true
      $('#hint').textContent=''
      p.heading=Math.atan2(x,z)
      pos.x=T.MathUtils.clamp(pos.x+x*dt*speed/len,-13.8,13.8)
      pos.z=T.MathUtils.clamp(pos.z+z*dt*speed/len,-7.5,7.5)
    }
    animatePlayer(p,t,len)
    for(const item of [...fruits]){
      if((!bonus||started)&&pos.distanceTo(item.g.position)<race.reach(p))collect(p,item)
      if(won)return
    }
  }
  if(started&&bots.length&&!aiPaused){
    race.hunt(bots,fruits,dt,active,replaceFruit)
    const eliminated=[]
    for(const p of active){
      if(!p.health)continue
      if(race.checkContact(p,bots)){
        showHealth(p.card.querySelector('.health'),p.health)
        runs[p.id].health=p.health
        if(p.health)runs[p.id].save()
      }
      if(!p.health){
        if(mode==='duo')saveHighlight(p,null,p.level,0)
        p.failedRun=true
        runs[p.id].forget()
        eliminated.push(p)
        p.g.visible=false
      }
    }
    if(eliminated.length){
      window.playWomp?.()
      if(active.every(p=>!p.health))menu(null,active.length===1?'You ran out of health.':'Both players ran out of health.')
      else raceNotice(names[eliminated[0].id]+' · Good luck next time!\n'+roundCount(eliminated[0]))
    }
  }
  if(started&&bots.length){
    drawThieves(bots,t)
    $('#hint').textContent=stolenText(bots)
  }
}
if(!lan)reset()
if(previewHall){
  difficultyGate(active[0],'Easy',difficulty)
}else if(!bonus&&!lan&&!picking){
  // Consume the transition once, even if the player chose a different round.
  const key='kitsune-gate-'+mode
  let gate
  try{
    gate=JSON.parse(sessionStorage.getItem(key))
    sessionStorage.removeItem(key)
  }catch{}
  if(gate?.to===difficulty&&runs[gate.id]?.done.has(gate.from)){
    difficultyGate(active[gate.id],gate.from,difficulty)
  }
}
let last=performance.now(),frameSeconds=0
function frame(now){
  frameSeconds=Math.min(.05,(now-last)/1000)
  if(playback)renderHighlight(now)
  else if(passage)drawPassage(now)
  else if(lan)window.drawRoom?.(now)
  else if(picking)for(const p of players)animatePlayer(p,now/1000,false)
  else if(!picking&&!dialog.open&&!passage){
    if(started){
      remaining=endsAt-now
      showTimer(remaining)
      if(remaining<=0)timeout()
    }
    // Keep fast thieves from crossing a player between collision checks.
    const steps=race.aiSpeed[difficulty]>=3?Math.max(1,Math.ceil(frameSeconds/.025)):1
    for(let i=0;i<steps&&!won;i++)step(frameSeconds/steps,now/1000)
  }
  last=now
  water.material.map.offset.x=now*.000003
  animateScenery(now/1000)
  if(!playback&&!passage)renderer.render(scene,camera)
  requestAnimationFrame(frame)
}
frame(last)

if(!picking&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
  const panel=$('#ownerPanel'),login=$('#ownerLogin'),actions=$('#ownerActions')
  const status=$('#ownerStatus'),input=login.querySelector('input'),target=$('#ownerTarget')
  const commandLine=$('#ownerCommand input')
  let code=''
  $('#roomActions').hidden=!lan
  if(!lan){
    $('#giftTarget').add(new Option('P2 · '+names[1],'local'))
    const link=document.createElement('a')
    link.href='#multi/'+difficulty
    link.textContent='Open Multiplayer'
    $('#giftHelp').replaceChildren('Gifts go to Player 2 on this browser. ',link,' to give to other players.')
  }
  for(const key of Object.keys(race.prices)){
    $('#giftSkin').add(new Option(giftSkinName(key),key))
  }
  const ownerSkin=$('#ownerSkin')
  const ownerTitle=$('#ownerTitle')
  ownerTitle.onchange=()=>{
    if(!ownerUnlocked)return
    titleBooks[0].selected=ownerTitle.value
    status.textContent=saveTitles(0)?'Title updated.':'Title changed for this session only.'
    if(!lan)update(players[0])
  }
  for(const name of Object.keys(race.ownerSkins))ownerSkin.add(new Option(name,name))
  ownerSkin.value=outfits[0].ownerSkin||''
  ownerSkin.onchange=()=>{
    $('#ownerAbility').textContent=race.ownerSkins[ownerSkin.value]||'Return to your regular skin.'
  }
  ownerSkin.onchange()
  const exclusive=document.createElement('optgroup')
  exclusive.label='Admin only'
  tiers.forEach((name,i)=>{
    if(i>fruitRules.tydzy)exclusive.append(new Option(name+' · '+fruitRules.coins[i].toLocaleString('en-US')+' tokens'+(points[i]?' · '+points[i]+' pts':''),i))
    else $('#ownerFruit').add(new Option(name,i))
  })
  $('#ownerFruit').append(exclusive)
  if(bonus){
    for(const action of ['boost','fruit','pauseAI']){
      const row=$('[data-action="'+action+'"]').parentElement
      row.hidden=true
      row.nextElementSibling.hidden=true
    }
    $('label[for="rareBoost"]').hidden=true
  }
  function lock(){
    ownerUnlocked=false
    showCoins(0)
    code=input.value=''
    login.hidden=false
    actions.hidden=true
    status.textContent=''
  }
  function close(){
    panel.hidden=true
    input.value=''
    keys.clear()
  }
  window.openOwnerPanel=()=>{
    if(playback||passage||dialog.open)return
    if(!panel.hidden)return close()
    keys.clear()
    panel.hidden=false
    panel.scrollTop=0
    status.textContent=''
    if(code)commandLine.focus({preventScroll:true})
    else input.focus()
  }
  $('#ownerClose').onclick=close
  $('#ownerLock').onclick=lock
  addEventListener('keydown',e=>{
    if(e.code==='F8'){
      e.preventDefault()
      if(!e.repeat)window.openOwnerPanel()
    }else if(panel.hidden)return
    else if(e.code==='Escape')close()
    e.stopImmediatePropagation()
  },true)
  async function request(command,value,secret=code){
    const response=await fetch('/admin',{method:'POST',
      headers:{'Content-Type':'application/json','X-Kitsune-Owner':secret},
      body:JSON.stringify({command,value,difficulty,key:window.roomKey?.()})})
    if(response.status===403)lock()
    const result=await response.json()
    if(!result.ok)throw Error(result.error||'Command failed')
  }
  login.onsubmit=async e=>{
    e.preventDefault()
    const secret=input.value.trim()
    input.value=''
    try{
      await request('unlock',null,secret)
      code=secret
      ownerUnlocked=true
      const book=titleBooks[0]
      book.earned=Object.keys(race.titles)
      ownerTitle.replaceChildren(new Option('No title',''),...book.earned.map(name=>new Option(name,name)))
      ownerTitle.value=book.selected
      const saved=saveTitles(0)
      showCoins(0)
      login.hidden=true
      actions.hidden=false
      commandLine.focus({preventScroll:true})
      panel.scrollTop=0
      status.textContent='Unlimited tokens · All '+book.earned.length+' titles unlocked'+(saved?'':' for this session only')
    }catch(err){status.textContent=err.message}
  }
  $('#ownerCommand').onsubmit=e=>{
    e.preventDefault()
    const match=/^\/(moretime|morekitsunetokens)(?:\s+(\d+))?$/i.exec(commandLine.value.trim())
    if(!match){
      status.textContent='Try /moretime 60 or /morekitsunetokens 100.'
      return
    }
    const time=match[1].toLowerCase()==='moretime'
    const button=actions.querySelector(time?'[data-action="time"]':'[data-action="tokens"]')
    const field=button.previousElementSibling
    const amount=match[2]??field.defaultValue
    if(BigInt(amount)<1n||(time&&Number(amount)>Number(field.max))){
      status.textContent=time?'Enter 1 to 600 seconds.':'Enter a positive whole number.'
      return
    }
    if(button.disabled)return
    field.value=amount
    button.click()
    commandLine.value=''
  }
  actions.onclick=async e=>{
    const button=e.target,command=button.dataset.action
    if(!command)return
    const field=button.previousElementSibling
    const value=command==='skin'?ownerSkin.value:command==='tokens'?field.value:Number(field?.value)
    if(command==='tokens'&&(!/^\d+$/.test(value)||BigInt(value)===0n)){
      status.textContent='Enter a positive whole number.'
      return
    }
    if(command==='kick'&&!target.value)return
    if(field?.tagName==='INPUT'&&(!field.reportValidity()||!value))return
    if(command==='kick'&&!confirm('Remove '+target.selectedOptions[0].textContent+' from this room?'))return
    if(command==='end'&&!confirm('End this round for everyone and return to the lobby?'))return
    button.disabled=true
    try{
      if(command==='pauseAI'){
        const paused=!aiPaused
        await request(lan?command:'unlock',paused)
        if(!lan)setAIPaused(paused)
        status.textContent=paused?'AI paused until resumed or the round ends.':'AI resumed.'
        return
      }
      if(command==='boost'){
        await request(lan?'boost':'unlock',value)
        if(!lan)showFruitGuide(difficulty,value===1?false:value)
        status.textContent='Fruit rarity applied.'
        return
      }
      if(command==='giftTokens'||command==='giftSkin'){
        const recipient=$('#giftTarget')
        if(!recipient.value){status.textContent='Choose a gift recipient.';return}
        const tokens=command==='giftTokens'
        const gift={seat:recipient.value,kind:tokens?'tokens':'skin',amount:tokens?value:field.value}
        let label=(tokens?tokenAmount(value):giftSkinName(field.value))+' for '+recipient.selectedOptions[0].textContent
        if(lan)await request('gift',gift)
        else{
          await request('unlock')
          const wallet=wallets[1]
          const previousBalance=wallet.coins
          if(tokens){
            const added=race.creditTokens(wallet,gift.amount)
            if(!added){status.textContent='Player 2 is at the token limit.';return}
            label=tokenAmount(added)+' for '+recipient.selectedOptions[0].textContent
          }
          else if(wallet.owned.includes(gift.amount)){
            status.textContent='Player 2 already owns this skin.'
            return
          }else wallet.owned.push(gift.amount)
          if(!saveWallet(1)){
            if(tokens)wallet.coins=previousBalance
            else wallet.owned.pop()
            throw Error('Could not save the gift.')
          }
          showCoins(1)
        }
        status.textContent='Gift sent · '+label
        return
      }
      await request(lan||command==='skin'?command:'unlock',value)
      if(command==='skin')chooseOwnerSkin(value)
      if(!lan){
        if(command==='skin')dress(players[0],value||outfits[0].skin,!value&&!!outfits[0].alternate)
        if(command==='tokens')earnCoins(0,value)
        if(command==='fruit'){
          const old=fruits.shift()
          scene.remove(old.g)
          spawn(value)
        }
        if(command==='time'){
          if(started)endsAt+=value*1000
          remaining+=value*1000
          showTimer(remaining)
        }
      }
      status.textContent=command==='skin'?(value||outfits[0].skin)+' equipped':command==='tokens'?'+'+tokenAmount(value):command==='time'?'+'+value+' seconds':button.textContent+' ✓'
    }catch(err){status.textContent=err.message}
    finally{button.disabled=false}
  }
}




