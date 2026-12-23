// Each lane rolls once at fishing odds. Salvage rolls leave the lane empty.
function reefSpecies(place){
 const local=place<homePorts?new Set([...grounds[place],...waters[place]]).size:atlasIds[place-homePorts].size
 const lanes=local+1+regionalSpecials.filter(item=>item.place===place).length
 return Array.from({length:lanes},()=>catchFish()).filter(id=>!salvage.has(id))
}

const seaLevel=5,waterDepth=50,seaFloor=seaLevel-waterDepth
function buildHabitat(place,world,mesh,ball){
 const [stone,sand,leaf]=world3D.palettes[place]
 const water=[0x186877,0x087e91,0x39779e,0x186977,0x0a96a1,0x42847b,0x39384b,
  0x357fa3,0x225958,0x12394a,0x315163,0x755292,0x188aba][place]
 world.background=new THREE.Color(water)
 world.background.multiplyScalar(.72)
 world.fog=new THREE.FogExp2(world.background,.074)
 let seed=721+place
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 const rock=new THREE.IcosahedronGeometry(1,1)
 const floor=new THREE.PlaneGeometry(80,80,125,125)
 floor.rotateX(-Math.PI/2)
 const pos=floor.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i)
  pos.setY(i,.27*Math.sin(x*.7+z*.2)+.1*Math.sin(z*3+x)+random()*.07)
 }
 floor.computeVertexNormals()
 const bed=mesh(floor,sand,0,seaFloor,0,1,1,1)
 // Project shifting bands of refracted sunlight across the rippled seabed.
 const clock={value:0}
 bed.material.onBeforeCompile=shader=>{
  shader.uniforms.diveTime=clock
  shader.vertexShader="varying vec3 bedPos;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nbedPos=position;")
  shader.fragmentShader="varying vec3 bedPos; uniform float diveTime;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
   #include <color_fragment>
   vec2 p=bedPos.xz*2.3;
   float t=diveTime*.72;
   p+=sin(p.yx*.88+t)*.71+cos(p.xy*1.75-t)*.32;
   float lines=abs(sin(p.x+t)+cos(p.y-t*.71)+.45*sin(p.x+p.y));
   vec2 a=bedPos.xz-vec2(-6.,-10.);
   vec2 b=bedPos.xz-vec2(7.,-9.);
   vec2 c=bedPos.xz-vec2(-5.,4.);
   float shade=exp(-pow(abs(a.x+.59*a.y)/3.4,2.)-a.y*a.y*.038)
    +exp(-pow(abs(b.x-.95*b.y)/3.2,2.)-b.y*b.y*.065)
    +exp(-c.x*c.x*.046-c.y*c.y*.32);
   float grit=fract(sin(dot(floor(bedPos.xz*115.),vec2(12.98,78.23)))*43758.);
   diffuseColor.rgb*=vec3(.72,.87,.95)*(.84+.16*grit)*(1.-.76*min(1.,shade));
   diffuseColor.rgb*=.69+.46*exp(-lines*9.)+.11*sin(p.x*4.);
  `)
 }
 bed.onBeforeRender=()=>{clock.value=performance.now()/1000}
 const ice=place===2||place===7
 const kelp=new THREE.InstancedMesh(new THREE.ConeGeometry(.09,1,5),new THREE.MeshLambertMaterial({color:leaf}),475)
 const blade=new THREE.Object3D()
 world.add(kelp)
 for(let i=0;i<95;i++){
  const x=random()*38-19,z=random()*36-25,r=.22+random()**3*1.4
  mesh(rock,stone,x,seaFloor,z,r*1.3,r*.74,r).rotation.y=random()*6
  if(ice&&i%4===0)mesh(rock,0xc4efff,x,6,z,3,1+random()*2,2)
  if(place===6&&i%6===0){
   const vent=mesh(rock,0xff5211,x,seaFloor+.4,z,1.2,.23,.44)
   vent.material.emissive.setHex(0xe63705)
  }
  for(let k=-2;k<=2;k++){
   const h=.44+random()*(place===8?2.8:1.1)
   blade.position.set(x+k*.13,seaFloor+.05+h*.4,z+.6)
   blade.scale.set(.7,h,1);blade.rotation.z=k*.2;blade.updateMatrix()
   kelp.setMatrixAt(i*5+k+2,blade.matrix)
  }
 }
 // Sloping island shelf beyond the open swimming area.
 for(let j=-8;j<=8;j++){
  mesh(rock,stone,j*2,seaFloor+3,-23+Math.sin(j)*2,3,5+random()*4,4)
  mesh(rock,sand,j*2,seaFloor+1,-20+Math.sin(j),3,2.3,3)
 }
 const wrecks=new THREE.Group()
 wrecks.position.y=seaFloor+5
 world.add(wrecks)
 const {obstacles,holds}=wreckField(wrecks,place,random)
 const chests=holds.map(({position,angle})=>{
  const loot=pirateChest(mesh,position.add(wrecks.position),angle)
  world.add(loot.chest)
  return loot
 })
 // Staggered ledges mark the descent along the island wall.
 for(let level=0;level<waterDepth;level+=6){
  for(let j=-3;j<=3;j++){
   const z=-21+2*Math.sin(level+j)
   mesh(rock,stone,j*5,seaLevel-level,z,4+random(),5+random()*3,3+random()).rotation.y=random()
   if(j%2===0)mesh(rock,sand,j*5,seaLevel-level-2,z+2,3,.38,2.6)
  }
 }
 const ceiling=mesh(new THREE.PlaneGeometry(80,80),0x83dae6,0,seaLevel,0,1,1,1)
 ceiling.rotation.x=Math.PI/2
 ceiling.material.emissive.setHex(0x326580)
 const bubbles=[]
 for(let i=0;i<100;i++)bubbles.push(mesh(ball,0xabffff,random()*32-16,seaFloor+random()*waterDepth,random()*30-22,.025,.025,.025))
 const drift=new Float32Array(15000)
 for(let i=0;i<drift.length;i+=3){
  drift[i]=random()*36-18;drift[i+1]=seaFloor+random()*waterDepth;drift[i+2]=random()*32-22
 }
 const dust=new THREE.BufferGeometry()
 dust.setAttribute("position",new THREE.BufferAttribute(drift,3))
 const plankton=new THREE.Points(dust,new THREE.PointsMaterial({size:.019,transparent:true,opacity:.48,color:0xb3efff,depthWrite:false}))
 world.add(plankton)
 ceiling.material.onBeforeCompile=shader=>{
  shader.uniforms.clock=clock
  shader.vertexShader="varying vec2 sea;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nsea=position.xy;")
  shader.fragmentShader="uniform float clock; varying vec2 sea;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
   #include <color_fragment>
   vec2 q=sea+sin(sea.yx*1.3+clock*.64)*.45;
   float ripple=sin(q.x*5.+clock)+sin(q.y*8.+clock*.8)+.4*sin(q.x*17.+q.y*11.);
   diffuseColor.rgb*=.48+.32*ripple+.35*max(0.,sin(q.y+q.x*.5));
  `)
 }
 ceiling.onBeforeRender=bed.onBeforeRender
 return {bubbles,obstacles,plankton,chests}
}
