const islandHunt=(()=>{
 const button=$("searchSand")
 const relics=["Pearl compass","Captain's ring","Coral crown","Sunken locket","Silver spyglass","Siren's comb","Moon dial","Ivory whistle","Storm lantern","Jade turtle","Star chart","Golden sextant"]
 const hints=["A tide mark points toward the far shore.","A tiny map shows a key split into five.","Salt crystals hide a scrap of gold leaf.","A sailor scratched a warning about the sealed vault.","Five stars glow on the vault key."]
 let tracking=false,locationId=-1,spots=[]
 // Coordinates are metres from the island centre, inside the walkable ellipse.
 function nearby(p){
  if(locationId!==s.place){
   locationId=s.place
   tracking=false
   spots=[[4,5],[-13,6],[21,1],[-23,-2],[16,-6],[-7,1]].map(([x,z],i)=>{
    const shift=Math.sin(7*s.place+3*i)
    return {i,x:(s.place%2?-1:1)*(x+shift*1.5),z:z+shift*1.4}
   })
  }
  const found=s.islandFinds?.[s.place]||[]
  let nearest=null
  for(const spot of spots){
   if(found.includes(spot.i)||spot.i===5&&found.length<5)continue
   const dx=spot.x+45-p.x*90,dz=spot.z+28-p.y*60
   const distance=Math.hypot(dx,dz)
   if(!nearest||distance<nearest.distance)nearest={...spot,dx,dz,distance}
  }
  return {nearest,count:found.length}
 }
 const chartKey=$("chartKey"),paper=$("chartPaper")
 function scrollAt(p){
  const dx=(s.place%2?1:-1)*(5+s.place%4)+45-p.x*90
  const dz=3+Math.sin(s.place*4)*2+28-p.y*60
  return {dx,dz,distance:Math.hypot(dx,dz)}
 }
 function readChart(){
  if(!walker||ocean.hidden||mode||lifting||s.place===cursedShip||document.querySelector("dialog[open]"))return
  if(!s.secretCharts?.[s.place]){
   if(scrollAt(walker).distance>2.5)return
   s.secretCharts??={}
   s.secretCharts[s.place]=true
   draw()
   say("Secret chart found! Press M or tap Map to read it again.")
  }
  keys.clear()
  const {count}=nearby(walker)
  $("chartTitle").textContent=ports[s.place]+" ? Secret chart"
  $("chartNote").textContent=count<5?count+"/5 relics found. Find all five to reveal the vault.":count===5?"The gold diamond marks the vault!":"Vault opened. All treasures found!"
  $("chartMarks").innerHTML=spots.map(({i,x,z})=>{
   if(i===5&&count<5)return ""
   const found=s.islandFinds?.[s.place]?.includes(i)
   const path=found?"M-1 0l.7 .7L1 -1":i===5?"M0 -1.4L1.4 0 0 1.4 -1.4 0Z":"M-1 -1L1 1M1 -1L-1 1"
   return '<path transform="translate('+x+' '+z+')" d="'+path+'" fill="'+(i===5&&!found?'#ffbd00':'none')+'" stroke="'+(found?'#217352':'#a33217')+'" stroke-linecap="round" stroke-width=".48"/>'
  }).join("")
  $("chartPlayer").setAttribute("transform","translate("+(walker.x*90-45)+" "+(walker.y*60-28)+") rotate("+walker.angle*180/Math.PI+")")
  paper.showModal()
 }
 chartKey.onclick=readChart
 window.addEventListener("keydown",e=>{
  if(!e.repeat&&keyName(e)==="m"&&s.secretCharts?.[s.place]){
   if(paper.open)paper.close()
   else readChart()
  }
 })
 function search(){
  if(!walker||ocean.hidden||mode||lifting||s.place===cursedShip)return
  if(!s.secretCharts?.[s.place]&&scrollAt(walker).distance<=2.5)return readChart()
  const {nearest,count}=nearby(walker)
  if(!nearest)return
  if(nearest.distance>2.5){
   tracking=!tracking
   say(tracking?"Turn toward the arrow and walk forward.":"Watch for glitter in the sand.")
   return
  }
  const i=nearest.i,vault=i===5
  s.islandFinds??={}
  const found=s.islandFinds[s.place]??=[]
  found.push(i)
  const reward=vault?200:15+i*5
  s.cash+=reward
  const name=vault?"Captain's vault":relics[(s.place*5+i)%relics.length]
  let note=count===4?"The vault has risen!":hints[count]
  if(vault||i===3){
   const gem=pirateJewels[(s.place+i)%pirateJewels.length][0]
   s.jewels??={}
   s.jewels[gem]=(s.jewels[gem]||0)+1
   note=gem+(vault?" · Island complete!":" · "+note)
  }
  tracking=false
  draw()
  say(name+" · +"+reward+" coins · "+note)
 }
 function paint(now,p,horizon,f,eye){
  button.hidden=!!(mode||lifting||s.place===cursedShip)
  chartKey.hidden=button.hidden||!s.secretCharts?.[s.place]
  if(button.hidden)return
  if(chartKey.hidden){
   const {dx,dz,distance}=scrollAt(p)
   const depth=dx*Math.sin(p.angle)-dz*Math.cos(p.angle)
   if(distance<7&&depth>.6){
    ctx.save()
    ctx.translate(w/2+f*(dx*Math.cos(p.angle)+dz*Math.sin(p.angle))/depth,horizon+eye*f/depth)
    const scale=Math.min(135,f/depth)
    ctx.scale(scale,scale)
    oval(0,0,.5,.09,"#42200b66")
    ctx.rotate(-.26)
    ctx.shadowColor="#55fff0";ctx.shadowBlur=18
    ctx.fillStyle="#ffe5a1";ctx.fillRect(-.42,-.26,.84,.24)
    ctx.shadowBlur=0
    ctx.fillStyle="#b63329";ctx.fillRect(-.06,-.27,.12,.26)
    oval(.41,-.14,.05,.12,"#86532a")
    oval(.41,-.14,.025,.075,"#ffe5a1")
    ctx.restore()
   }
   if(distance<=2.5){
    button.textContent="E ? Unroll map"
    label("A sealed scroll!",w/2,80,15)
    return
   }
   if(distance<7)label("A scrap of parchment flutters nearby?",w/2,105,14)
  }
  const {nearest:n,count}=nearby(p)
  button.hidden=!n
  if(!n){label("All 6 treasures found",w/2,80,15);return}
  const vault=n.i===5,close=n.distance<=2.5
  const a=Math.atan2(n.dx,-n.dz)-p.angle
  const direction=Math.abs(Math.sin(a))<.16&&Math.cos(a)>0?"↑":Math.sin(a)<0?"←":"→"
  const guide=tracking||vault||n.distance<8
  const text=close?(vault?"Open vault":"Dig"):tracking?"Hide compass":"Treasure hint"
  if(button.textContent!=="E · "+text)button.textContent="E · "+text
  label((vault?"Secret vault":count+"/5 secrets")+(close?" · E to "+text.toLowerCase():guide?"   "+direction+" "+Math.ceil(n.distance)+" m":""),w/2,80,15)
  const depth=n.distance*Math.cos(a)
  if(depth<.6||!guide)return
  const size=Math.min(f/depth,160)
  ctx.save()
  ctx.translate(w/2+f*Math.tan(a),horizon+eye*f/depth)
  ctx.scale(size,size)
  oval(0,0,.69,.13,"#42200b66")
  if(vault){
   ctx.fillStyle="#662e18";ctx.fillRect(-.59,-.7,1.18,.7)
   ctx.fillStyle="#c46b29";ctx.fillRect(-.57,-.68,1.14,.25)
   ctx.fillStyle="#ffce58"
   for(const x of [-.51,.4])ctx.fillRect(x,-.72,.11,.72)
   ctx.fillRect(-.6,-.46,1.2,.06);ctx.fillRect(-.1,-.48,.2,.21)
   ctx.fillStyle="#331b12";ctx.fillRect(-.025,-.42,.05,.09)
  }else{
   ctx.lineCap="round"
   line("#ae411e",.075,-.31,-.11,.31,.06)
   line("#ae411e",.075,.31,-.11,-.31,.06)
  }
  ctx.shadowColor="#ffb819";ctx.shadowBlur=12
  for(let j=0;j<5;j++){
   const t=(now/1700+j*.2)%1,x=.47*Math.sin(j*4),y=-t-(vault?.7:.1),r=.085*Math.sin(t*Math.PI)
   poly("#fff6ab",x,y-r*2,x+r*.3,y-r*.3,x+r,y,x+r*.3,y+r*.3,x,y+r*2,x-r*.3,y+r*.3,x-r,y,x-r*.3,y-r*.3)
  }
  ctx.restore()
 }
 button.onclick=search
 $("hunt").onclick=()=>{
  if(s.place===cursedShip)s.place=0
  $("island").click()
  say("W/S walk · A/D turn · E for a hint or to dig. Look for a scroll on the sand near the pier.")
 }
 if(location.hash==="#hunt")$("hunt").classList.add("gold")
 return {paint,search}
})()
