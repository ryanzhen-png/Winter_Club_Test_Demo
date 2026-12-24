const localDeveloper=location.protocol==="file:"||["localhost","127.0.0.1","[::1]"].includes(location.hostname)
const maps = [
 ['Pirate Village','Saltwater harbor',['Mackerel','Red snapper','Goldfin tuna','Treasure Grouper','Harbor Sprat','Bandit Bream','Jolly Roger Triggerfish','Cutlass Pike','Crown Marlin']],
 ['Deserted Island','Tropical shallows',['Clownfish','Parrotfish','Reef shark','Lagoon Wrasse','Palm Blenny','Reef Damselfish','Coconut Puffer','Opal Snapper','Lagoon Manta']],
 ['Sahra Desert','Hidden oasis',['Tilapia','Catfish','Sand perch','Dune Loach','Oasis Minnow','Sand Barb','Mirage Gourami','Amber Catfish','Pharaoh Perch']],
 ['Volcanic Islands','Lava coast',['Rockfish','Fire eel','Ember marlin','Magma Lionfish','Cinder Goby','Ash Sardine','Coalfin Grouper','Lava Moray','Inferno Coelacanth']],
 ['Glacier Bay','Arctic fjord',['Arctic char','Cod','Icefin salmon','Glacier Sturgeon','Icecap Dace','Snowflake Herring','Fjord Haddock','Sapphire Char','Aurora Swordfish']],
 ['Moonlit Marsh','Quiet wetlands',['Bass','Pike','Moon carp','Glow Gar','Bog Minnow','Reed Sunfish','Lily Gourami','Firefly Catfish','Lunar Snakehead']],
 ['Cursed Ship','Phantom waters',['Ghost eel','Skullfin','Spectral shark','Phantom Angler','Wraith Herring','Bone Bream','Lantern Eel','Banshee Barracuda','Abyssal Fangtooth']],
 ['Abandoned Store','Flooded aisles',['Shelf perch','Rusty carp','Shopping cart catfish','Copper Suckerfish','Tin Minnow','Barcode Barb','Neon Tetra','Chrome Carp','Vault Arowana']],
 ['Candy Land','Bubblegum lagoon',['Gummy guppy','Licorice eel','Sugarplum ray','Peppermint Koi','Jellybean Tetra','Lemon Drop Puffer','Caramel Koi','Cotton Candy Betta','Rainbow Ribbonfish']],
 ['Waterbottle Explosion','Soda springs',['Bubble bass','Fizzfin','Rocket tuna','Jetwing','Splash Guppy','Bubbly Blenny','Foamfin Mackerel','Geyser Gar','Tsunami Shark']]
]

const cursedShipName='Cursed Ship'
// Split the original 55/30/10/5 rarity percentages among the species.
const newFishRarities=['Common','Common','Uncommon','Rare','Legendary']
const atlasOdds=new Map()
for(const [,,names] of maps){
 const legendary=['Ember marlin','Moon carp','Spectral shark','Sugarplum ray','Rocket tuna'].includes(names[2])
 const rates=[21,16,legendary?3:6,legendary?6:3,18,16,14,4,2]
 names.forEach((name,i)=>atlasOdds.set(name,{
  rarity:['Common','Uncommon',legendary?'Legendary':'Rare',legendary?'Rare':'Legendary',...newFishRarities][i],chance:rates[i]
 }))
}
function trophy(rarity){return rarity==="Rare"||rarity==="Legendary"}
function gearWeight(rarity,boat,hook,level=0){
 // Integer weights keep the island pool and Atlas probabilities equivalent.
 return trophy(rarity)?(level===6&&localDeveloper?8:level===5?5:4)*(2+boat)*(2+hook):16
}
function baitWeight(bait,name,rarity){
 switch(bait){
  case 1:return /\bCod$/i.test(name)?2:1
  case 2:return rarity!=="Common"?2:1
  case 3:return trophy(rarity)?3:1
  case 4:return rarity==="Rare"?5:1
  case 5:return rarity==="Legendary"?6:1
  case 6:return rarity==="Uncommon"?5:1
  case 7:return /\b(shark|porbeagle)\b/i.test(name)?8:1
  case 8:return rarity==="Rare"?8:1
  case 9:return rarity==="Legendary"?10:1
  case 10:return trophy(rarity)?7:1
  case 11:return localDeveloper&&trophy(rarity)?12:1
  default:return 1
 }
}
function savedGear(){
 let state={}
 try{state=JSON.parse(localStorage.ficsh1||'{}')}catch{}
 const boat=state.boat||0
 return {boat:state.equipmentVersion?boat:[0,1,1,2][boat],hook:state.hook||0,bait:state.bait||0,level:state.level||0}
}
function atlasChances(names,{boat,hook,level,bait}=savedGear()){
 const weights=names.map(name=>{
  const {rarity,chance}=atlasOdds.get(name)
  return chance*gearWeight(rarity,boat,hook,level)*baitWeight(bait,name,rarity)
 })
 const total=weights.reduce((a,b)=>a+b,0)
 return weights.map(weight=>100*weight/total)
}
function rollAtlas(names,gear){
 const chances=atlasChances(names,gear)
 let roll=Math.random()*100
 return names.find((_,i)=>(roll-=chances[i])<0)||names[names.length-1]
}

const collectionPage=new URL('../../Fish-Unlocked.html',document.currentScript.src)
function catchLog(group,bag=[]){
 const key='ficsh.collection.'+group
 const owned=new Set()
 function refresh(){
  try{
   for(const name of JSON.parse(localStorage.getItem(key)||'[]')) owned.add(name)
  }catch{}
 }
 function save(){
  try{localStorage.setItem(key,JSON.stringify([...owned]))}catch{}
 }
 refresh()
 for(const i of bag) if(fish[i])owned.add(fish[i].name)
 if(bag.length)save()
 function unlock(name){
  refresh()
  if(owned.has(name))return false
  owned.add(name)
  save()
  return true
 }
 return {owned,refresh,unlock}
}

function collection(group,bag=[]){
 const {owned,refresh,unlock}=catchLog(group,bag)
 const button=document.getElementById('collectionButton')
 const dialog=document.createElement('dialog')
 dialog.className='collectionWindow'
 dialog.setAttribute('aria-label','Fish collection')
 dialog.innerHTML='<button aria-label="Close collection">×</button><iframe title="Fish collection"></iframe>'
 dialog.querySelector('button').onclick=()=>dialog.close()
 document.body.append(dialog)
 button.onclick=()=>{
  refresh()
  const page=new URL(collectionPage)
  page.searchParams.set('group',group)
  page.searchParams.set('caught',JSON.stringify([...owned]))
  dialog.querySelector('iframe').src=page.href
  dialog.showModal()
 }
 return {unlock}
}

function catchMessage(target,name,rarity,first,suffix=''){
 const text=document.createElement('em')
 text.className='catchText '+rarity
 text.textContent=name+' · '+rarity
 target.replaceChildren(first?'New fish unlocked! ':'Caught ',text,suffix)
}

function catchEffect(container,rarity,first){
 container.querySelector('.unlockBurst')?.remove()
 if(!first)return
 const burst=document.createElement('div')
 burst.className='unlockBurst '+rarity
 burst.setAttribute('aria-hidden','true')
 const badge=document.createElement('div')
 badge.className='unlockBadge'
 badge.textContent='✦ New fish unlocked ✦'
 burst.append(badge)
 for(let i=0;i<16;i++){
  const star=document.createElement('i')
  star.textContent='✦'
  star.style.setProperty('--angle',i*22.5+'deg')
  star.style.setProperty('--delay',i%3*.08+'s')
  burst.append(star)
 }
 container.append(burst)
}
