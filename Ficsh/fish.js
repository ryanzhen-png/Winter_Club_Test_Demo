const fish = [
  {name:"Atlantic Cod", rarity:"Common", value:12},
  {name:"Greenland Cod", rarity:"Common", value:14},
  {name:"Silver Herring", rarity:"Common", value:10},
  {name:"Coral Snapper", rarity:"Uncommon", value:24},
  {name:"Aurora Trout", rarity:"Rare", value:42},
  {name:"Moonfin", rarity:"Legendary", value:85}
]

// Append new entries so existing saved bucket indices remain valid.
const grounds=watersForIslands()
function watersForIslands(){
 const pools=[[],[],[]]
 const groups=[
  ["Common",12,5,["Haddock|Mackerel|Mullet|Sardine|Sea Bass|Porgy","Shrimp|Mullet|Porgy|Sardine|Sea Bass|Anchovy","Haddock|Mackerel|Sardine|Herring|Capelin|Pollock"]],
  ["Uncommon",23,3,["Salmon|Amberjack|Flounder|Striped Bass","Barracuda|Amberjack|Grouper|Red Snapper","Salmon|Halibut|Arctic Char|Wolffish"]],
  ["Rare",43,2,["Bluefin Tuna|Swordfish|Blue Shark","Mahi-Mahi|Sailfish|Yellowfin Tuna|Wahoo","Oarfish|Greenland Shark|Porbeagle"]],
  ["Legendary",90,1,["Great White Shark","Whale Shark|Great Hammerhead Shark","Colossal Squid"]]
 ]
 for(const [rarity,value,weight,regions] of groups){
  regions.forEach((names,place)=>{
   for(const name of names.split("|")){
    let id=fish.findIndex(f=>f.name===name)
    if(id<0)id=fish.push({name,rarity,value})-1
    pools[place].push(...Array(weight).fill(id))
   }
  })
 }
 return pools
}

const offshore=[[],[],[4,5,5]]
const waters=[[0,1,0,1,2,3],[2,3,3,0,1,4],[1,1,0,4,4,5]]
const ports=["Pine Island","Sunset Cay","Frost Isle"]

function catchPool(place,boat=0,bait=0,hook=0,level=0){
 const pool=grounds[place].concat(...Array(5).fill(waters[place]),...Array(9).fill(offshore[Math.min(boat,2)]))
 return pool.flatMap(i=>{
  const {name,rarity}=fish[i]
  return Array(gearWeight(rarity,boat,hook,level)*baitWeight(bait,name,rarity)).fill(i)
 })
}

// Keep the original three additions first to preserve saved bucket IDs.
function addRegionalFish(){
 const base=document.querySelector('script[src*="fish.js"]').src
 function register(name,place,rarity,value,weight,recent=false){
  const image=new Image()
  image.src=new URL('../fish/'+name.toLowerCase().replaceAll(' ','-')+'.png',base).href
  const id=fish.push({name,image,rarity,value,recent})-1
  grounds[place].push(...Array(weight).fill(id))
 }
 const originals=['Pine Trout','Sunset Butterflyfish','Crystal Smelt']
 originals.forEach((name,place)=>register(name,place,'Rare',50,2))
 const additions=[
  ['Cedar Dace', 'Mossback Perch', 'Fern Bass', 'Pinecone Carp', 'Emerald Muskie'],
  ['Peach Chromis', 'Coral Goby', 'Sunbeam Tang', 'Flame Angelfish', 'Golden Sailfish'],
  ['Snow Minnow', 'Frost Pollock', 'Tundra Grayling', 'Polar Halibut', 'Glacial Wolf Eel'],
 ]
 additions.forEach((names,place)=>names.forEach((name,i)=>{
  register(name,place,newFishRarities[i],[12,12,23,43,90][i],[5,5,3,2,1][i],true)
 }))
}

// Reserve the same share on every island before applying regional gear weights.
const pupfishChance=1
// Keep this order stable because saved buckets use numeric fish IDs.
const regionalSpecials=[
 {name:'Red Handfish',region:'Sunset Cay',chance:.5},
 {name:'Sakhalin Sturgeon',region:'Frost Isle',chance:.5},
 {name:'Zoogoneticus tequila',region:'Pine Island',chance:.5},
 {name:'Cotton-Candy Lobster',region:'Candy Land',chance:.1,rarity:'God'},
 {name:'Coelacanth',region:'Cursed Ship',chance:.1,rarity:'God'},
 {name:'Vaquita',region:'Sunset Cay',chance:.1,rarity:'God'},
 {name:'Baiji',region:'Moonlit Marsh',chance:.01,rarity:'Divine'},
 {name:"Steller's sea cow",region:'Glacier Bay',chance:.1,rarity:'God'},
 {name:'Golden Skiffa',region:'Pine Island',chance:.01,rarity:'Divine'},
 {name:'Axolotl',region:'Moonlit Marsh',chance:.5,rarity:'Mythic'},
 {name:'Kitsune Koi',region:'Sunset Cay',chance:.01,rarity:'Divine'},
 {name:'Aurora Crownfin',region:'Frost Isle',chance:.01,rarity:'Divine'},
 {name:'Eclipse Angler',region:'Cursed Ship',chance:.01,rarity:'Divine'}
].map(item=>{
 const value=item.rarity==='Divine'?1000:item.rarity==='God'?500:250
 const image=new Image()
 const file=item.name.toLowerCase().replaceAll("'","").replaceAll(' ','-')
 image.src=new URL('../fish/'+file+'.png',document.querySelector('script[src*="fish.js"]').src).href
 return {rarity:'Mythic',...item,value,image,recent:true}
})
const wreckPorts=new Set()
function salvageChance(place){return wreckPorts.has(place)?20:10}
function assignRegions(regions){
 wreckPorts.clear()
 regions.forEach((name,i)=>{if(name==="Cursed Ship"||name==="Pirate Village")wreckPorts.add(i)})
 for(const item of regionalSpecials){
  item.place=regions.indexOf(item.region)
  item.atlas=item.place>=3
 }
}
function regionalShare(place){
 return (100-pupfishChance-salvageChance(place)-regionalSpecials.reduce((sum,item)=>sum+(item.place===place?item.chance:0),0))/100
}
function makePupfish(){
 const image=new Image()
 image.src=new URL('../fish/devils-hole-pupfish-dark.png',document.querySelector('script[src*="fish.js"]').src).href
 return {name:"Devil's Hole Pupfish",rarity:"Mythic",value:1000,image,recent:true}
}
