// First-person spinning tackle. Local +Y follows the rod from butt to tip.
function makeTackle(T,camera){
 const rig=new T.Group(),rod=new T.Group()
 camera.add(rig)
 rig.add(rod)
 const material=(color,metalness=.12,roughness=.5)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const steel=material(0xb9c6ce,.68,.23),black=material(0x15202a,.37,.28)
 const trim=material(0xedb75e,.57,.24),blank=material(0x175474,.32,.23)
 const rubber=material(0x1c2022,.05,.8),cork=material(0xe7bc85,0,.83)
 // A sky, horizon and dark sea reflected in the polished reel and guides.
 const sky=document.createElement('canvas')
 sky.width=512;sky.height=256
 const light=sky.getContext('2d'),gradient=light.createLinearGradient(0,0,0,256)
 for(const [stop,color] of [[0,'#88bfee'],[.38,'#eaf8ff'],[.49,'#ffffff'],[.51,'#12273b'],[.76,'#337697'],[1,'#121a21']])gradient.addColorStop(stop,color)
 light.fillStyle=gradient;light.fillRect(0,0,512,256)
 light.fillStyle='#fffbe4';light.fillRect(23,8,47,211);light.fillRect(240,18,14,210)
 const reflection=new T.CanvasTexture(sky)
 reflection.mapping=T.EquirectangularReflectionMapping
 reflection.colorSpace=T.SRGBColorSpace
 for(const finish of [steel,black,trim,blank]){
  finish.envMap=reflection
  finish.envMapIntensity=1.25
 }
 const mono=new T.LineBasicMaterial({color:0xe9fcff,transparent:true,opacity:.86})
 function part(parent,shape,finish,x,y,z){
  const mesh=new T.Mesh(shape,finish)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
 }
 function cylinder(parent,mat,r,len,y,z=0,x=0,top=r){
  return part(parent,new T.CylinderGeometry(top,r,len,32),mat,x,y,z)
 }
 function ring(parent,mat,r,thickness,y,z=0){
  const mesh=part(parent,new T.TorusGeometry(r,thickness,10,32),mat,0,y,z)
  mesh.rotation.x=Math.PI/2
  return mesh
 }
 function wire(parent,mat,r,coords){
  const path=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)))
  return part(parent,new T.TubeGeometry(path,24,r,8,false),mat,0,0,0)
 }
 // Cork pores and fine grain wrap continuously around the grip.
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=512
 const brush=canvas.getContext('2d')
 brush.fillStyle='#ffedcb';brush.fillRect(0,0,256,512)
 for(let i=0;i<5400;i++){
  brush.fillStyle=i%5?'#8a522533':'#52260988'
  brush.fillRect(i*137.93%256,i*i*13.71%512,1+i%6,1+i%2)
 }
 cork.map=new T.CanvasTexture(canvas)
 cork.map.colorSpace=T.SRGBColorSpace
 cork.bumpMap=cork.map;cork.bumpScale=.0015
 cylinder(rod,rubber,.033,.31,-.045,0,0,.029)
 for(let i=0;i<17;i++)ring(rod,black,.0295,.0012,.1-i*.008)
 cylinder(rod,cork,.031,.215,.21,0,0,.027)
 cylinder(rod,black,.027,.15,.38)
 cylinder(rod,cork,.028,.087,.494,0,0,.02)
 for(const y of [.11,.308,.319,.43,.449,.534])ring(rod,trim,y>.5?.019:.027,.003,y)
 for(let j=0;j<10;j++)ring(rod,steel,.026,.001,.33+j*.004)
 // Foot, gearbox, oscillating spool, bail wire and folding handle.
 wire(rod,steel,.011,[[0,.385,0],[0,.365,-.056],[0,.399,-.094]])
 const body=part(rod,new T.SphereGeometry(1,32,18),black,0,.395,-.104)
 body.scale.set(.043,.068,.044)
 const gearbox=cylinder(rod,steel,.034,.094,.393,-.104)
 gearbox.rotation.z=Math.PI/2
 const crank=new T.Group()
 rod.add(crank);crank.position.set(-.05,.393,-.104)
 wire(crank,trim,.006,[[0,0,0],[-.025,.015,0],[-.037,.085,.01]])
 const knob=cylinder(crank,rubber,.018,.06,.085,.01,-.064,.015)
 knob.rotation.z=Math.PI/2
 cylinder(rod,black,.046,.034,.455,-.104)
 const spool=new T.Group(),rotor=new T.Group()
 rod.add(spool,rotor)
 spool.position.set(0,.51,-.104)
 rotor.position.set(0,.455,-.104)
 cylinder(spool,trim,.043,.069,0)
 cylinder(spool,steel,.048,.01,-.033)
 cylinder(spool,black,.022,.023,.044)
 for(let i=0;i<17;i++)ring(spool,i%4?steel:trim,.043,.0016,-.025+.0032*i)
 for(const y of [-.035,.033])ring(spool,trim,.048,.003,y)
 for(const side of [-1,1])cylinder(rotor,black,.009,.08,.036,0,side*.056)
 wire(rotor,steel,.0028,[[-.056,.072,0],[-.04,.104,.045],[0,.116,.059],[.04,.104,.045],[.056,.072,0]])
 // Joint angles accumulate toward the thinner, more flexible tip.
 const sections=[],guides=[]
 let parent=rod
 const lengths=[1.83,2.13,1.98,2.44,1.68,2.13]
 const finishes=[[0x164763,0xf5bc65],[0x1e272e,0x87deff],[0x41357e,0xd4aeff],[0xb27232,0x532620],[0x102433,0xf9bd32]]
 finishes.push([0x32156b,0x38f5ff],[0xffac18,0xfff3b0])
 lengths.push(2.44)
 for(let i=0;i<18;i++){
  const joint=new T.Group()
  parent.add(joint)
  const r=.014-.00062*i
  const shaft=cylinder(joint,blank,r,1,.5,0,0,r-.00062)
  sections.push({joint,shaft})
  if([3,7,10,13,15,17].includes(i)){
   const guide=new T.Group()
   joint.add(guide)
   const radius=.026-i*.00117
   cylinder(guide,trim,r+.0015,.021,0)
   cylinder(guide,black,r+.002,.01,-.003)
   const offset=-r-radius-.007
   ring(guide,steel,radius,.002,0,offset)
   wire(guide,steel,.0016,[[0,-.036,-r],[0,-.016,-r-.005],[0,0,offset+radius]])
   guides.push({guide,offset})
  }
  parent=joint
 }
 const points=Array.from({length:guides.length+1+20},()=>new T.Vector3())
 const line=new T.Line(new T.BufferGeometry().setFromPoints(points),mono)
 line.frustumCulled=false
 rig.add(line)
 const bobber=new T.Group()
 rig.add(bobber)
 const red=material(0xff3611,0,.23),white=material(0xfffbef,.03,.26)
 red.emissive.setHex(0xb82200)
 for(const top of [true,false]){
  const shell=part(bobber,new T.SphereGeometry(1,24,16,0,Math.PI*2,top?0:Math.PI/2,Math.PI/2),top?red:white,0,0,0)
  shell.scale.y=1.32
 }
 cylinder(bobber,black,1.01,.14,0)
 cylinder(bobber,white,.14,1.82,2)
 cylinder(bobber,red,.16,.94,2.74)
 const ripple=new T.Mesh(new T.RingGeometry(.94,1,48),new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide}))
 ripple.rotation.x=-Math.PI/2
 rig.add(ripple)
 const tip=new T.Vector3(),local=new T.Matrix4()
 function update(now,horizon,f,eye){
  rig.visible=!!lifting||mode==='cast'||mode==='waiting'
  if(!rig.visible)return
  const u=T.MathUtils.clamp((now-castTime)/740,0,1)
  const shake=Math.max(0,1-(now-twitch)/420)*Math.sin(now/39)
  const pull=mode==='cast'?1+.24*Math.sin(now*.013):0
  const reel=lifting?Math.min(1,(now-lifting.start)/950):0
  const swing=Math.sin(u*Math.PI)
  const [finish,accent]=finishes[s.level]
  trim.color.setHex(accent);blank.color.setHex(finish)
  const step=(lengths[s.level]-.52)/sections.length
  const gripX=.37*w/f*.43
  rod.position.set(gripX,(horizon-h*.86)*.43/f,-.43)
  rod.rotation.set(-1.26+swing*.14+shake*.045+.08*reel,.065,.025,'YXZ')
  const tension=.025+.23*pull+.13*swing+.105*reel
  for(let i=0;i<sections.length;i++){
   const {joint,shaft}=sections[i]
   joint.position.y=i?step:.52
   joint.rotation.x=-tension*3*(i+1)**2/18**3
   shaft.scale.y=step+.001
   shaft.position.y=step/2
  }
  for(const {guide} of guides)guide.position.y=step
  crank.rotation.x=1.75+reel*10
  rotor.rotation.y=reel*36
  spool.position.y=.51+.008*Math.sin(reel*18)
  rod.updateWorldMatrix(true,true)
  local.copy(rig.matrixWorld).invert()
  points[0].set(0,.54,-.061).applyMatrix4(rod.matrixWorld).applyMatrix4(local)
  guides.forEach(({guide,offset},i)=>points[i+1].set(0,0,offset).applyMatrix4(guide.matrixWorld).applyMatrix4(local))
  const end=points[guides.length]
  tip.set(w/2-end.x*f/end.z,horizon+end.y*f/end.z,0)
  const range=Math.max(16,(eye+.23)*f/Math.max(h*.08,h*.49-horizon))
  const depth=2+u*(range-2)
  const size=Math.max(.054,depth*4.7/f)
  const dip=pull*(.8+.8*Math.sin(now*.02))*size
  bobber.visible=!lifting
  bobber.position.set(.36*(1-u),-.23-eye+4*u*(1-u)*3.3+.055*Math.sin(now*.005)+shake*.13-dip,-depth)
  bobber.scale.setScalar(size)
  bobber.rotation.z=.13*Math.sin(now*.004)+shake*.28
  ripple.visible=bobber.visible&&u===1
  const pulse=(now%1100)/1100
  ripple.position.copy(bobber.position);ripple.position.y+=dip+.05
  ripple.scale.setScalar(size*(1.6+pulse*6))
  ripple.material.opacity=.83*(1-pulse)
  for(let i=1;i<=20;i++){
   const t=i/20,point=points[guides.length+i]
   point.lerpVectors(end,bobber.position,t)
   point.y-=4*t*(1-t)*(pull ? .025:.26+swing*.35)
  }
  const attr=line.geometry.attributes.position
  points.forEach((p,i)=>attr.setXYZ(i,p.x,p.y,p.z))
  attr.needsUpdate=true
  line.geometry.setDrawRange(0,lifting?guides.length+1:points.length)
 }
 return {update,tip}
}
