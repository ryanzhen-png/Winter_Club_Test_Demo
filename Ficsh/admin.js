// Local developer tools only. All actions use the current browser's save.
;(()=>{
 if(!localDeveloper)return
 document.body.insertAdjacentHTML("beforeend",`
  <button id="adminOpen" aria-haspopup="dialog" aria-keyshortcuts="F8">Admin · F8</button>
  <dialog id="adminLock" aria-labelledby="lockTitle">
   <form id="adminForm">
    <header><strong id="lockTitle">Developer access</strong><button type="button" id="lockClose" aria-label="Cancel">×</button></header>
    <label for="adminCode">Admin code</label>
    <div class="row">
     <input id="adminCode" type="password" required autocomplete="off" autofocus>
     <button class="gold" type="submit">Unlock</button>
    </div>
    <small id="lockError" role="alert"></small>
   </form>
  </dialog>
  <dialog id="adminPanel" aria-labelledby="adminTitle">
   <header><strong id="adminTitle">Admin panel</strong><button id="adminClose" aria-label="Close admin panel">×</button></header>
   <small>Local save only · Changes apply immediately</small>
   <div class="row"><span>Pirates</span><button id="adminPirates">Pause all pirates</button></div>
   <fieldset>
    <legend>Admin exclusives</legend>
    <div class="row"><select id="adminExclusive" aria-label="Admin exclusive"></select><button id="adminGrant">Equip</button></div>
    <small id="adminEffect"></small>
   </fieldset>
   <div class="row"><span id="adminCash"></span><button id="adminCoins">+1,000 coins</button></div>
   <div class="row"><select id="adminSpecies" aria-label="Fish to add"></select><button id="adminCatch">Add fish</button></div>
   <fieldset>
    <legend>All fish · includes Solar Dragon Carp</legend>
    <div class="row"><button id="adminUnlockFish">Unlock all fish</button><button id="adminGift" class="gold">Gift</button></div>
    <small>Unlock fills the collection. Each gift adds one of every fish to your bucket.</small>
   </fieldset>
   <div class="row"><select id="adminPort" aria-label="Starting port"></select><button id="adminMove">Set port</button></div>
   <div class="row"><button id="adminGear">Unlock gear</button><button id="adminBait">Refill lures</button></div>
   <output id="adminStatus" role="status"></output>
  </dialog>
 `)
 const dialog=$("adminPanel"),species=$("adminSpecies"),port=$("adminPort")
 const exclusive=$("adminExclusive")
 for(const key of ["level","hook","bait"])exclusive.add(new Option(catalog[key][publicCount[key]][0],key))
 exclusive.add(new Option(fish.solarCarp.name,"fish"))
 exclusive.onchange=()=>{
  const key=exclusive.value
  $("adminGrant").textContent=key==="fish"?"Add fish":"Equip"
  $("adminEffect").textContent=key==="fish"?"Divine · 5,000 coins":
   (key==="bait"?"50 casts · ":"")+catalog[key][publicCount[key]][2]
 }
 exclusive.onchange()
 fish.map(({name,rarity},id)=>new Option(name+" · "+rarity,id))
  .sort((a,b)=>a.text.localeCompare(b.text)).forEach(option=>species.add(option))
 ports.forEach((name,id)=>port.add(new Option(name,id)))
 function refresh(message){
  $("adminPirates").textContent=shipDefense.piratesPaused?"Resume all pirates":"Pause all pirates"
  $("adminCash").textContent=s.cash.toLocaleString()+" coins"
  $("adminStatus").textContent=message
  port.value=s.place
 }
 const lock=$("adminLock"),code=$("adminCode")
 let accessSession=0
 function requestAccess(){
  if(lock.open||dialog.open)return
  for(const open of document.querySelectorAll("dialog[open]"))open.close()
  keys.clear()
  if(mode||lifting)change("","Fishing stopped for developer access.")
  if(document.pointerLockElement)document.exitPointerLock()
  code.value=""
  $("lockError").textContent=""
  accessSession++
  lock.showModal()
  code.focus()
 }
 $("adminOpen").onclick=requestAccess
 if(location.hash==="#admin"&&window===parent)requestAccess()
 // Modal dialogs cover the fixed shortcut and make the background inert.
 for(const modal of document.querySelectorAll("dialog")){
  if(modal===lock||modal===dialog)continue
  const button=document.createElement("button")
  button.type="button"
  button.className="adminShortcut"
  button.textContent="Admin"
  button.setAttribute("aria-haspopup","dialog")
  button.onclick=requestAccess
  const header=modal.querySelector("header")
  if(header)header.lastElementChild.before(button)
  else modal.prepend(button)
 }
 window.addEventListener("keydown",event=>{
  if((event.key!=="F8"&&event.code!=="F8")||event.repeat)return
  event.preventDefault()
  requestAccess()
 },true)
 window.addEventListener("message",event=>{
  const sameOrigin=location.protocol==="file:"?event.origin==="null"||event.origin==="file://":event.origin===location.origin
  if(parent!==window&&event.source===parent&&sameOrigin&&event.data?.type==="ficsh-admin")requestAccess()
 })
 $("lockClose").onclick=()=>lock.close()
 $("adminForm").onsubmit=async event=>{
  event.preventDefault()
  if(!lock.open)return
  const session=accessSession
  const attempt=code.value
  code.value=""
  const submit=$("adminForm").querySelector('button[type="submit"]')
  submit.disabled=true
  let valid=false
  try{
   const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(attempt),"PBKDF2",false,["deriveBits"])
   const salt=Uint8Array.from(atob("P+6HKS8v3JZmnDTRXSOWfQ=="),c=>c.charCodeAt(0))
   const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",iterations:600000,salt},key,256)
   valid=btoa(String.fromCharCode(...new Uint8Array(bits)))==="QLjo9UKdr64TzUzRWmGgE3Fd+QxnldFq2DzXqa0gQzA="
  }catch{
   $("lockError").textContent="Code verification unavailable. Open the game locally in a current browser."
   return
  }finally{
   submit.disabled=false
  }
  if(!lock.open||session!==accessSession)return
  if(!valid){
   $("lockError").textContent="Incorrect code. Try again."
   code.focus()
   return
  }
  lock.close()
  refresh("Choose a fish, port, or equipment upgrade.")
  dialog.showModal()
 }
 $("adminClose").onclick=()=>dialog.close()
 function action(id,apply){
  $(id).onclick=()=>{
   if(!dialog.open)return
   const message=apply()
   draw()
   if(panel.hidden)$("sky").style.filter="none"
   refresh(message+" "+$("save").textContent)
  }
 }
 $("adminPirates").onclick=()=>{
  if(!dialog.open)return
  shipDefense.setPiratesPaused(!shipDefense.piratesPaused)
  refresh(shipDefense.piratesPaused?"Patrols and raids paused until you resume or reload.":"Pirates resumed.")
 }
 action("adminGrant",()=>{
  const key=exclusive.value
  if(key==="fish"){
   s.bag.push("solarCarp")
   recordCatch("solarCarp")
   return "Added Solar Dragon Carp to your bucket."
  }
  const id=publicCount[key]
  if(key==="bait")s.stock[id]=50
  else if(!s.owned[key].includes(id))s.owned[key].push(id)
  s[key]=id
  return "Equipped "+catalog[key][id][0]+"."
 })
 action("adminCoins",()=>{
  s.cash+=1000
  return "Added 1,000 coins."
 })
 action("adminCatch",()=>{
  const id=Number(species.value)
  s.bag.push(id)
  recordCatch(id)
  return "Added "+fish[id].name+" to your bucket."
 })
 const allFishIds=[...fish.keys(),"solarCarp"]
 function unlockAllFish(){
  let added=0
  for(const id of allFishIds)if(recordCatch(id))added++
  return added
 }
 action("adminUnlockFish",()=>{
  const added=unlockAllFish()
  return added?"Unlocked "+added+" new fish. Your bucket is unchanged.":"All fish are already unlocked."
 })
 action("adminGift",()=>{
  unlockAllFish()
  s.bag.push(...allFishIds)
  return "Gift added! "+allFishIds.length+" fish delivered to your bucket."
 })
 action("adminMove",()=>{
  if(!panel.hidden){
   leave(Number(port.value))
   return "Docked at "+ports[s.place]+"."
  }
  s.place=Number(port.value)
  return "Starting at "+ports[s.place]+"."
 })
 action("adminGear",()=>{
  for(const key of ["level","boat","hook"]){
   for(let i=0;i<publicCount[key];i++)if(!s.owned[key].includes(i))s.owned[key].push(i)
  }
  s.gear=true
  return "Unlocked all rods, boats, hooks and scuba gear."
 })
 action("adminBait",()=>{
  for(let i=1;i<publicCount.bait;i++)s.stock[i]=Math.max(5,s.stock[i])
  return "Restocked every bait and lure to at least five casts."
 })
})()
