// Positions are metres in the same local frame as the galleon.
function deckPlayer(){
 return {x:0,z:3.15,yaw:0,pitch:-.12,steps:0,bob:0,health:100,hurt:0}
}
const deckDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function walkDeck(person,held,dt){
 const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
 person.yaw+=axis("arrowleft","arrowright")*dt*2.1
 person.pitch=THREE.MathUtils.clamp(person.pitch+axis("arrowup","arrowdown")*dt*1.5,-1.12,.94)
 const f=axis("w","s"),r=axis("d","a"),m=Math.hypot(f,r)
 const step=dt*(held.has("shift")?5.25:3.25)/Math.max(1,m)
 const c=Math.cos(person.yaw),s=Math.sin(person.yaw)
 const x=person.x+(c*r-s*f)*step,z=person.z-(s*r+c*f)*step
 function clear(x,z){
  if(z< -16.45||z>7.24||Math.abs(x)>4.68-.014*Math.min(z+2,0)**2)return false
  if(Math.abs(x+2.87)<1.33&&Math.abs(z-1.92)<1.02)return false
  if(Math.abs(x)<1.32&&Math.abs(z-4.25)<.43)return false
  if(Math.hypot(x,z+11)<.53||Math.hypot(x,z+16)<.53)return false
  return ![1,-4,-9].some(cz=>Math.abs(cz-z)<.92&&Math.abs(x)>2.83-.014*Math.min(cz+2,0)**2)
 }
 if(clear(x,person.z))person.x=x
 if(clear(person.x,z))person.z=z
 person.steps+=step*m*2.7
 person.bob+=((m?.038*Math.sin(person.steps):0)-person.bob)*Math.min(1,dt*12)
}
function newBoarder(i){
 const gun=i===1||i===3
 const health=i===4?4:gun?2:3
 return {x:(i%2?1:-1)*(2.45-.27*i),z:-7-i*.56,gun,guard:i===2||i===4,
  delay:1.6*i,hp:health,max:health,flash:0,cool:1.1,wind:0,burst:0,stride:0,angle:0}
}
function boarderTurn(p,captain,raid,dt){
 if(!p.hp)return
 if(p.delay>0){p.delay-=dt;return}
 p.flash=Math.max(0,p.flash-dt);p.cool-=dt;p.burst=Math.max(0,p.burst-dt)
 const chest={x:-2.87,z:1.92}
 const attackingChest=p.guard&&deckDistance(p,captain)>2
 const target=attackingChest?chest:captain
 const distance=deckDistance(p,target)
 if(p.wind>0){
  p.wind-=dt
  if(p.wind<=0){
   p.burst=.24;p.cool=p.gun?2.85:1.6
   if(p.locked)raid.shield=Math.max(0,raid.shield-12)
   else if(p.gun?deckDistance(p.aim,captain)<.96:deckDistance(p,captain)<1.95){
    captain.health=Math.max(0,captain.health-(p.gun?10:13))
    captain.hurt=.36
   }
  }
  return
 }
 p.angle=Math.atan2(target.x-p.x,target.z-p.z)
 const reach=p.gun?8.8:attackingChest?1.65:1.45
 if(distance>reach){
  const delta=Math.min(distance-reach+.01,dt*(p.gun?1.4:1.78))
  let dx=Math.sin(p.angle),dz=Math.cos(p.angle)
  for(const other of raid.enemies){
   if(other===p||other.delay>0||!other.hp)continue
   const d=deckDistance(p,other)
   if(d>0&&d<1){
    dx+=(p.x-other.x)*(1-d)/d;dz+=(p.z-other.z)*(1-d)/d
   }
  }
  p.x=THREE.MathUtils.clamp(p.x+dx*delta,-3.65,3.65)
  p.z+=dz*delta
  p.stride+=delta*5.8
 }else if(p.cool<=0){
  p.locked=attackingChest
  p.aim={x:target.x,z:target.z}
  p.wind=p.gun?1.12:.68
 }
}
function deckFov(aspect){return Math.max(59,Math.min(99,75/aspect))}
