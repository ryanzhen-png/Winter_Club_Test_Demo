// Reconstruct thickness from the distance to the outline on both flanks.
// Narrow fins stay thin and transparent areas between fin rays stay open.
function swimmingBody(id){
 const pixels=fish[id].pixels
 const raw=pixels?null:atob(fishProfiles[id]),w=160,h=pixels?pixels.length/(4*w):raw.charCodeAt(0)
 const rgba=pixels?new Uint8Array(pixels):new Uint8Array(w*h*4)
 const depth=new Float32Array(w*h)
 if(pixels){
  for(let i=0;i<w*h;i++){
   if(rgba[4*i+3]<108)continue
   const x=i%w,y=Math.floor(i/w)
   depth[i]=Math.min(x+1,w-x,y+1,h-y)
  }
 }
 let cursor=1
 for(let x=0;raw&&x<w;x++){
  for(let y=0;y<h;){
   const a=raw.charCodeAt(cursor++),b=raw.charCodeAt(cursor++)
   if(!a){y+=b;continue}
   const rgb=a*256+b,i=x+y*w
   rgba.set([(rgb>>11)*255/31,((rgb>>5)&63)*255/63,(rgb&31)*255/31,255],4*i)
   depth[i]=Math.min(x+1,w-x,y+1,h-y)
   y++
  }
 }
 for(const dir of [1,-1]){
  for(let j=0;j<w*h;j++){
   const i=dir===1?j:w*h-1-j
   if(!depth[i]||i<w||i>=w*(h-1)||i%w===0||i%w===w-1)continue
   depth[i]=Math.min(depth[i],1+depth[i-dir],1+depth[i-dir*w],1.414+depth[i-dir*w-1],1.414+depth[i-dir*w+1])
  }
 }
 const map=new THREE.DataTexture(rgba,w,h)
 map.colorSpace=THREE.SRGBColorSpace
 map.magFilter=THREE.LinearFilter
 map.minFilter=THREE.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 const skin=new THREE.MeshStandardMaterial({map,alphaTest:.42,roughness:.37,metalness:.09,side:THREE.DoubleSide})
 if(!/squid|shrimp|lobster|baiji|sea cow|axolotl|vaquita|shark|ray|eel/i.test(fish[id].name)){
  skin.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace("#include <roughnessmap_fragment>",`
    #include <roughnessmap_fragment>
    vec2 scaleUV=vMapUv*vec2(83.,37.);
    scaleUV.x+=.5*mod(floor(scaleUV.y),2.);
    float arc=length(fract(scaleUV)-vec2(.18,.5));
    float glint=smoothstep(.59,.65,arc)*(1.-smoothstep(.65,.73,arc));
    glint*=1.-smoothstep(.22,.65,fwidth(scaleUV.x));
    glint*=smoothstep(.14,.31,vMapUv.x)*(1.-smoothstep(.69,.84,vMapUv.x));
    roughnessFactor-=.18*glint;
    diffuseColor.rgb*=1.+.24*glint;
   `)
  }
 }
 const vertices=[],uv=[],indices=[],nx=54,ny=Math.ceil(h/3)
 for(const side of [1,-1]){
  for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
   const u=x/nx,v=y/ny,i=Math.round(u*(w-1))+w*Math.round(v*(h-1))
   const thickness=Math.min(.115,Math.sqrt(depth[i])*.021)*(.32+.68*(1-u**3))
   const n=vertices.length/3
   vertices.push(u-.5,(.5-v)*h/w,side*thickness)
   uv.push(u,v)
   if(x&&y){
    const l=n-1,t=n-nx-1,d=t-1
    if(side>0)indices.push(d,l,n,d,n,t)
    else indices.push(d,n,l,d,t,n)
   }
  }
 }
 const geo=new THREE.BufferGeometry()
 geo.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3))
 geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2))
 geo.setIndex(indices);geo.computeVertexNormals()
 geo.userData.rest=geo.attributes.position.array.slice()
 geo.userData.mask={rgba,w,h}
 geo.addEventListener("dispose",()=>{skin.dispose();map.dispose()})
 return new THREE.Mesh(geo,skin)
}
