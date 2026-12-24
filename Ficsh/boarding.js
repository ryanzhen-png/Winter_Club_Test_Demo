const shipDefense=(()=>{
 const bar=$("shipBar"),rack=$("weapons"),vault=$("shipChest"),status=$("raidStatus")
 const arms=[
  {name:"Flintlock",delay:.38,damage:1},
  {name:"Musket",delay:1.04,damage:3},
  {name:"Katana",delay:.29,damage:3,reach:2.65},
  {name:"Storm katana",delay:.85,damage:2,reach:3.7}
 ]
 // A short filtered noise burst for gunfire, or a rising sweep for steel.
 function effect(gun,enemy=false){
  if(!musicOn||!sound||sound.state!=="running")return
  const t=sound.currentTime,len=gun?.39:.21
  const audio=sound.createBuffer(1,Math.floor(sound.sampleRate*len),sound.sampleRate)
  const data=audio.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const source=sound.createBufferSource(),filter=sound.createBiquadFilter(),volume=sound.createGain()
  filter.type=gun?"lowpass":"bandpass"
  filter.frequency.setValueAtTime(gun?3100:440,t)
  filter.frequency.exponentialRampToValueAtTime(gun?90:4200,t+len)
  volume.gain.setValueAtTime(enemy?.13:.19,t)
  volume.gain.exponentialRampToValueAtTime(.0001,t+len)
  source.buffer=audio;source.connect(filter).connect(volume).connect(sound.destination)
  source.start(t)
 }
 const held=new Set()
 let player=null,drag=null
 function onDeck(on){
  held.clear();keys.clear();drag=null
  player=on?deckPlayer():null
  document.body.classList.toggle("onDeck",on)
  $("deckMode").textContent=on?"G - Take helm":"G - Walk deck"
  $("deckTips").hidden=!on||!!raid
  if(on)boat.v=0
 }
 $("deckMode").onclick=()=>{if(ready()&&!raid)onDeck(!player)}
 window.addEventListener("keyup",e=>held.delete(e.key.toLowerCase()))
 window.addEventListener("blur",()=>{held.clear();drag=null})
 let paused=false
 let piratesPaused=false
 function setPiratesPaused(value){
  if(!localDeveloper)return
  piratesPaused=value
  held.clear()
  $("raidButton").disabled=value
  $("raidButton").textContent=value?"Pirates paused":"R - Defend"
  if(raid)status.textContent=value?"Pirates paused · Esc to leave combat":"Pirates resumed"
 }
 window.addEventListener("message",e=>{
  if(e.source===parent&&e.data?.type==="menu-state"){
   paused=e.data.open
   if(paused){keys.clear();held.clear()}
  }
 })
 let raid=null,nextRaid=45,selected=0,reload=0,flash=0,feedback="",paintShip,boxPos
 const aim={x:0,y:0}
 let canRender=!!world3D
 function aboard(){return canRender&&!ocean.hidden&&!walker&&s.boat!==submarineId}
 function ready(){return !paused&&aboard()&&!mode&&!lifting&&!document.querySelector("dialog[open]")}
 function select(i){
  selected=i
  Array.from(rack.children).forEach((button,j)=>button.setAttribute("aria-pressed",String(j===i)))
  feedback=""
 }
 arms.forEach(({name},i)=>{
  const b=document.createElement("button")
  b.textContent=(i+1)+" "+name;b.onclick=()=>select(i);rack.append(b)
 })
 select(0)
 function open(){
  if(!ready()||raid)return
  keys.clear();held.clear()
  $("vaultCoins").textContent=s.cash+" coins"
  $("vaultGems").replaceChildren()
  const list=[...Object.entries(s.jewels||{}),["Sea gem",s.seaGems||0]]
  for(const [name,n] of list){
   if(!n)continue
   const row=document.createElement("span")
   const color=pirateJewels.find(([type])=>type===name)?.[1]??0x42ffe0
   row.style.setProperty("--gem","#"+color.toString(16).padStart(6,"0"))
   row.textContent=name+" x "+n
   $("vaultGems").append(row)
  }
  if(!$("vaultGems").childElementCount)$("vaultGems").textContent="Dive for gems in the wrecks below."
  $("victories").textContent="Raids repelled: "+(s.defenses||0)+" | Ships raided: "+(s.shipsRaided||0)
  vault.showModal()
 }
 $("chestButton").onclick=open
 $("shutChest").onclick=()=>vault.close()
 vault.onclose=()=>ocean.focus()
 function begin(target=null){
  if(piratesPaused||raid||!ready())return
  keys.clear();boat.v=0;reload=flash=0;feedback=""
  aim.x=w/2;aim.y=h*.46
  if(!player||target)onDeck(true)
  held.clear();player.health=100;player.hurt=0
  $("deckTips").hidden=true
  const enemies=Array.from({length:5},(_,i)=>newBoarder(i))
  if(target){
   for(const [i,p] of enemies.entries()){
    p.guard=false;p.delay=i*.65;p.z=-3.8-i*1.55
   }
  }
  raid={target,shield:100,elapsed:0,enemies}
  document.body.classList.add("boarding")
  bar.hidden=true;rack.hidden=status.hidden=false
  status.textContent=target?"Boarding "+target.name+"! Defeat the crew.":"Pirates boarding! Defend your chest."
 }
 $("raidButton").onclick=()=>begin()
 function boardRival(){
  const ship=rivals.boardingTarget()
  if(ship&&!player&&ready())begin(ship)
 }
 $("boardRival").onclick=boardRival
 function reset(){
  raid=null;nextRaid=60;onDeck(false)
  document.body.classList.remove("boarding")
  bar.hidden=rack.hidden=status.hidden=true
  if(vault.open)vault.close()
 }
 function finish(won){
  const target=raid.target
  reset()
  if(target){
   if(won){
    rivals.defeat(target)
    s.cash+=target.coins
    s.shipsRaided=(s.shipsRaided||0)+1
    draw()
    say("You sank "+target.name+"! +"+target.coins+" coins in your chest.")
   }else say("Retreated from "+target.name+". Your treasure is safe.")
  }else if(won){
   s.cash+=150;s.defenses=(s.defenses||0)+1;draw()
   say("Raid repelled! 150 coins added to your chest.")
  }else say("The pirates took the raid bounty. Your saved treasure is safe.")
  ocean.focus()
 }
 function tick(dt){
  if(player&&!aboard())reset()
  if(player)$("boardRival").hidden=true
  bar.hidden=!aboard()||!!raid||!!mode||!!lifting
  if(!ready()||document.hidden)return
  if(player)walkDeck(player,held,dt)
  if(piratesPaused)return
  if(!raid){
   rivals.update(dt)
   nextRaid-=dt
   $("raidButton").textContent=nextRaid<=10?"Boarding in "+Math.ceil(nextRaid)+"s":"R - Defend"
   if(nextRaid<=0)begin()
   return
  }
  raid.elapsed+=dt
  reload=Math.max(0,reload-dt);flash=Math.max(0,flash-dt)
  player.hurt=Math.max(0,player.hurt-dt)
  for(const p of raid.enemies){
   const winding=p.wind>0
   boarderTurn(p,player,raid,dt)
   if(winding&&p.wind<=0)effect(p.gun,true)
  }
  if(!player.health||!raid.shield)return finish(false)
  const remaining=raid.enemies.filter(p=>p.hp).length
  const tips=selected>=2?"Strike nearby pirates":"Aim and click or press X"
  const threat=raid.enemies.find(p=>p.hp&&p.wind>0&&!p.locked)
  const warning=threat?(threat.gun?"Dodge the shot!":"Step back!"):""
  const goal=raid.target?raid.target.name+" +"+raid.target.coins:"Lock "+Math.ceil(raid.shield)+"%"
  status.textContent="Health "+player.health+" | "+goal+"  |  "+remaining+" pirates  |  "+(feedback&&flash>0?feedback:reload?(selected>=2?"Recovering":"Reloading"):warning||tips)
 }
 function attack(){
  if(piratesPaused||!raid||reload||!ready())return
  const weapon=arms[selected]
  effect(!weapon.reach)
  reload=weapon.delay;flash=.22
  const alive=raid.enemies.filter(p=>p.hp&&p.delay<=0)
  const hit=weapon.reach?alive.filter(p=>{
   const d=deckDistance(player,p)
   const forward=-(p.x-player.x)*Math.sin(player.yaw)-(p.z-player.z)*Math.cos(player.yaw)
   return d<weapon.reach&&forward>-.08*d
  }):alive.filter(p=>p.height>0&&Math.abs(aim.x-p.screenX)<Math.max(18,p.height*.26)&&aim.y>=p.screenY-6&&aim.y<=p.screenY+p.height+5)
   .sort((a,b)=>deckDistance(player,a)-deckDistance(player,b)).slice(0,1)
  feedback=hit.length?"Hit!":selected>=2?"Out of reach":"Miss"
  for(const p of hit){p.hp=Math.max(0,p.hp-weapon.damage);p.flash=.16}
  if(!raid.enemies.some(p=>p.hp))finish(true)
 }
 ocean.addEventListener("pointermove",e=>{
  if(raid){aim.x=e.clientX;aim.y=e.clientY}
  if(!player||!drag||!ready())return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(dx,dy)>5)drag.moved=true
  player.yaw=drag.yaw-dx*4/w
  player.pitch=THREE.MathUtils.clamp(drag.pitch-dy*2.5/h,-1.12,.94)
 })
 ocean.addEventListener("pointerdown",e=>{
  if(!ready()||!e.isPrimary)return
  if(player){
   ocean.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,yaw:player.yaw,pitch:player.pitch}
  }else if(boxPos&&Math.hypot(e.clientX-boxPos.x,e.clientY-boxPos.y)<Math.max(40,h*.12))open()
 })
 ocean.addEventListener("pointerup",e=>{
  if(!drag||!e.isPrimary)return
  const click=!drag.moved
  drag=null
  if(!click)return
  aim.x=e.clientX;aim.y=e.clientY
  if(raid)attack()
  else if(boxPos&&Math.hypot(e.clientX-boxPos.x,e.clientY-boxPos.y)<h*.18)open()
 })
 ocean.addEventListener("pointercancel",()=>{drag=null})
 window.addEventListener("keydown",e=>{
  if(!ready()||e.altKey||e.ctrlKey||e.metaKey)return
  const k=e.key.toLowerCase()
  const move=["w","a","s","d","shift","arrowleft","arrowright","arrowup","arrowdown"].includes(k)
  if(!player&&!["g","r","c","b"].includes(k))return
  if(player&&!move&&!["1","2","3","4","x","escape","z"," ","f","g","r","c"].includes(k))return
  e.preventDefault();e.stopImmediatePropagation()
  if(move){held.add(k);return}
  if(e.repeat)return
  if(!raid){
   if(k==="b")boardRival()
   else if(k==="r")begin()
   else if(k==="c")open()
   else if(k==="g"||k==="escape")onDeck(!player)
   return
  }
  if(k==="escape")finish(false)
  else if(k==="x")attack()
  else if(["1","2","3","4"].includes(k))select(Number(k)-1)
 },true)
 function overlay(){
  for(const p of raid.enemies){
   if(!p.hp||p.delay>0)continue
   if(!(p.height>0)||p.screenX<0||p.screenX>w){
    const side=(p.x-player.x)*Math.cos(player.yaw)-(p.z-player.z)*Math.sin(player.yaw)
    const x=side<0?18:w-18,y=h*.46+(p.gun?20:-20)
    const d=side<0?16:-16
    poly(p.wind>0?"#ff5548":"#ffd76b",x,y,x+d,y-12,x+d,y+12)
    continue
   }
   const size=Math.min(110,Math.max(32,p.height*.47))
   const barY=Math.max(14,p.screenY)
   if(p.wind>0)label(p.gun?"AIMING":p.locked?"LOCK":"SLASH",p.screenX,barY-19,12)
   ctx.fillStyle="#230e16";ctx.fillRect(p.screenX-size/2-2,barY-12,size+4,9)
   ctx.fillStyle=p.flash?"white":p.wind>0?"#ffcb47":"#fc6050";ctx.fillRect(p.screenX-size/2,barY-10,size*p.hp/p.max,5)
  }
  if(player.hurt>0){
   const shade=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.hypot(w,h)/2)
   shade.addColorStop(0,"transparent");shade.addColorStop(1,"rgba(188,36,17,"+player.hurt*2+")")
   ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
  }
  const x=aim.x,y=aim.y
  ctx.save()
  ctx.translate(w*.82+player.bob*128,h+22+player.bob*225)
  const scale=Math.min(h/670,w/940)
  ctx.scale(scale,scale)
  const recoil=Math.sin(flash/.22*Math.PI)
  ctx.rotate(Math.atan2(x-w*.82,h+22-y)*.64+(selected>=2?recoil*1.35-.32:recoil*.08))
  if(selected>=2){
   const steel=ctx.createLinearGradient(-10,0,14,0)
   steel.addColorStop(0,selected===3?"#00f2ff":"#547797");steel.addColorStop(.56,"#faffff");steel.addColorStop(1,selected===3?"#994cff":"#93bdd7")
   ctx.fillStyle=steel;ctx.beginPath();ctx.moveTo(-12,-96);ctx.quadraticCurveTo(-10,-270,21,-423)
   ctx.quadraticCurveTo(39,-383,29,-355);ctx.lineTo(10,-96);ctx.fill()
   oval(0,-96,45,9,"#dfae48")
   line("#152234",24,0,-90,0,0)
   for(let j=0;j<7;j++)line("#bb2923",6,-10,-91+j*13,10,-81+j*13)
   if(flash){ctx.strokeStyle="#ecffffcc";ctx.lineWidth=6;ctx.beginPath();ctx.arc(-230,-80,325,-1.7,-.15);ctx.stroke()}
  }else{
   const len=selected?355:217
   ctx.translate(0,recoil*27)
   function taper(bottom,top,length,colors){
    const g=ctx.createLinearGradient(-bottom,0,bottom,0)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    poly(g,-bottom,0,-top,-length,top,-length,bottom,0)
   }
   taper(59,19,len-36,["#190e0c","#64341c","#a85927","#673217","#24110b"])
   for(let d=-4;d<=4;d++)line("#4a210d88",1.5,d*12,0,d*4,38-len)
   taper(29,13,len,["#101717","#384a55","#9caaae","#40505b","#192634","#060d11"])
   for(const y of [66,len-28,len-8]){
    const r=31-15*y/len
    line("#693c14",12,-r,-y,r,-y);line("#e5b85e",7,-r,-y-2,r,-y-2)
    line("#ffdf88",2,-r,-y-5,r,-y-5)
   }
   line("#131d22",6,0,-len,0,-len-9)
   line("#402a18",20,-33,-69,-53,-121)
   line("#b49c71",12,-36,-70,-56,-117)
   oval(-38,-75,12,12,"#cb9347");oval(-38,-75,6,6,"#402b21")
   poly("#26333d",-70,-126,-39,-137,-34,-119,-63,-110)
   if(flash>.11){
    const flare=ctx.createRadialGradient(0,-len-23,0,0,-len-23,87)
    flare.addColorStop(0,"#fffce1");flare.addColorStop(.28,"#ffb034da");flare.addColorStop(1,"#ed7a0f00")
    oval(0,-len-23,89,90,flare)
   }
  }
  ctx.restore()
  const color=reload?"#ffc776":"#ffffff"
  ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.stroke()
  line(color,2,x-21,y,x+21,y);line(color,2,x,y-21,x,y+21)
 }
 function paint(t,light){
  if(!canRender)return
  try{paintShip??=makeGalleon()}
  catch{canRender=false;reset();return}
  boxPos=paintShip(t,light,raid,vault.open,player)
  if(raid)overlay()
  return true
 }
 return {tick,paint,reset,setPiratesPaused,get piratesPaused(){return piratesPaused},get player(){return player},get active(){return !!raid}}
})()
