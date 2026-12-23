const pirateJewels=[
 ["Ruby",0xff174c],["Emerald",0x12fa98],["Sapphire",0x256bff],
 ["Amethyst",0xc047ff],["Topaz",0xff9819],["Aquamarine",0x24edff],
 ["Pink diamond",0xff66ba],["Moonstone",0xe1faff]
]

// Build the curved lid around its rear hinge. Batch the small fittings per material.
function pirateChest(mesh,position,angle,onDeck=false){
 const chest=new THREE.Group(),lid=new THREE.Group(),hoard=new THREE.Group()
 chest.position.copy(position)
 chest.rotation.y=angle
 chest.add(lid,hoard)
 lid.position.set(0,.64,-.46)
 const box=new THREE.BoxGeometry(),stud=new THREE.SphereGeometry(1,10,7)
 const brass=0xf3ac39,trim=0x98601c,oak=0x66321d
 const plank=(parent,color,x,y,z,w,h,d)=>mesh(box,color,x,y,z,w,h,d,parent)
 const batches=[],pose=new THREE.Object3D()
 function batch(parent,geometry,options){
  const parts=[],entry={}
  batches.push(()=>{
   const mat=new THREE.MeshStandardMaterial(options)
   const group=new THREE.InstancedMesh(geometry,mat,parts.length)
   parts.forEach(([m,c],i)=>{group.setMatrixAt(i,m);group.setColorAt(i,c)})
   parent.add(group);entry.mesh=group
  })
  return Object.assign((color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{
   pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz)
   pose.updateMatrix();parts.push([pose.matrix.clone(),new THREE.Color(color)])
  },{entry})
 }
 const metal={roughness:.32,metalness:.43,emissive:0x281200}
 const fitting=batch(chest,box,metal),rivet=batch(chest,stud,metal)
 const band=batch(lid,box,metal),pin=batch(lid,stud,metal)
 const stave=batch(lid,box,{roughness:.76})
 const boards=batch(chest,box,{roughness:.79})
 for(let j=0;j<4;j++)boards([oak,0x853e21,0x54261b,0x753619][j],0,.085+j*.15,0,1.5,.147,.91)
 for(const y of [.06,.57,.626])fitting(y===.57?trim:brass,0,y,0,1.59,y===.06?.096:.04,.98)
 for(const side of [-1,1]){
  for(const x of [-.72,-.46,.46,.72]){
   fitting(trim,x,.32,side*.46,.118,.58,.044)
   fitting(brass,x,.32,side*.487,.074,.56,.023)
   for(const y of [.12,.31,.52])rivet(0xffd977,x,y,side*.508,.023,.023,.014)
  }
  for(const y of [.14,.47])for(const x of [-.64,.64]){
   fitting(brass,x,y,side*.49,.13,.13,.032,0,0,Math.PI/4)
  }
  const handle=mesh(new THREE.TorusGeometry(.133,.023,6,18),brass,side*.8,.31,0,1,.76,1,chest)
  handle.rotation.y=Math.PI/2
  fitting(trim,side*.776,.41,0,.085,.1,.23)
 }
 for(let j=0;j<15;j++){
  const a=(j+.5)*Math.PI/15,y=Math.sin(a),z=Math.cos(a)
  stave(j%2?oak:0x854125,0,y*.44,.46+z*.44,1.5,.099,.045,-a)
  for(const x of [-.72,-.46,.46,.72]){
   band(brass,x,y*.478,.46+z*.478,.11,.104,.041,-a)
   if(j%3===1)pin(0xffdf87,x,y*.50,.46+z*.50,.024,.022,.022)
  }
  for(const x of [-.74,.74])stave(0x612d18,x,.218*y,.46+.218*z,.04,.10,.44,-a)
 }
 for(const z of [0,.92])band(brass,0,.015,z,1.59,.052,.065)
 for(const x of [-.73,-.46,.46,.73])band(trim,x,.015,.46,.07,.05,.92)
 stave(0x421928,0,.045,.46,1.44,.04,.88)
 for(const size of [.45,.34])for(const side of [-1,1]){
  band(brass,side*size*.5,.014,.46,.024,.018,size,0,.65*side)
  band(brass,side*size*.5,.014,.46,.024,.018,size,0,-.65*side)
 }
 pin(0x139e9b,0,-.012,.46,.095,.04,.095)
 // Diamond clasp and inset stone.
 band(brass,0,-.08,.98,.29,.29,.052,0,0,Math.PI/4)
 band(0x261c20,0,-.08,1.014,.21,.21,.04,0,0,Math.PI/4)
 mesh(new THREE.OctahedronGeometry(.13),0xe61549,0,-.08,1.046,1,1,.6,lid)
 plank(chest,0x450e24,0,.605,0,1.45,.05,.86)
 const coins=batch(hoard,new THREE.CylinderGeometry(1,1,1,20),{...metal,emissive:0x693000})
 for(let j=0;j<80;j++){
  const x=(j%10-4.5)*.134,z=(Math.floor(j/10)-3.5)*.098
  coins(j%3?0xffcc49:0xf99e23,x,.65+.052*Math.random(),z,.083,.027,.083,.3*Math.sin(j),0,.22*Math.cos(j))
 }
 // Table, crown, girdle and pavilion of an eight-sided brilliant cut.
 const facets=[],ring=(r,y,i)=>[r*Math.cos(i*Math.PI/4),y,r*Math.sin(i*Math.PI/4)]
 for(let i=0;i<8;i++){
  const a=ring(.55,.48,i),b=ring(.55,.48,i+1),c=ring(1,0,i),d=ring(1,0,i+1)
  facets.push(0,.48,0,...b,...a,...a,...b,...c,...b,...d,...c,...c,...d,0,-.83,0)
 }
 const cut=new THREE.BufferGeometry()
 cut.setAttribute("position",new THREE.Float32BufferAttribute(facets,3))
 cut.computeVertexNormals()
 const jewel=batch(hoard,cut,{roughness:.14,metalness:.12,flatShading:true,side:THREE.DoubleSide})
 const pearls=batch(hoard,stud,{roughness:.19,emissive:0x383029})
 const loot={}
 for(let i=0;i<24;i++){
  const [name,color]=pirateJewels[Math.floor(Math.random()*pirateJewels.length)]
  loot[name]=(loot[name]||0)+1
  const x=(i%6-2.5)*.22,z=(Math.floor(i/6)-1.5)*.185
  const size=.093+Math.random()*.035
  jewel(color,x,.76+.09*(1-Math.abs(x)*1.65)+.038*Math.random(),z,size,size,size*.84,
   Math.random()-.5,i*.54,.75*Math.sin(i))
 }
 for(let i=0;i<21;i++){
  const x=(i-10)*.055
  pearls(0xfff1d8,x,.75+.14*Math.cos(x*6),.34+.055*Math.sin(i*.6),.03,.03,.03)
 }
 batches.forEach(build=>build())
 hoard.scale.y=.66
 let previous=""
 function syncLoot(){
  if(!onDeck)return
  const amounts=pirateJewels.map(([name])=>s.jewels?.[name]||0)
  amounts.push(s.seaGems||0)
  const signature=amounts.join(",")+":"+s.cash
  if(previous===signature)return
  previous=signature
  const pile=jewel.entry.mesh
  let n=0
  while(n<24&&amounts.some(v=>v>0)){
   amounts.forEach((amount,i)=>{
    if(!amount||n>=24)return
    pile.setColorAt(n++,new THREE.Color(pirateJewels[i]?.[1]??0x32ffe1))
    amounts[i]--
   })
  }
  pile.count=n;pile.instanceColor.needsUpdate=true
  coins.entry.mesh.count=Math.min(80,s.cash)
  pearls.entry.mesh.visible=n>0
 }
 return {chest,lid,hoard,loot,opened:false,syncLoot}
}
