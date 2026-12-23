// Stable string keys keep salvage separate from numeric collection IDs.
const salvage=new Map()
function addSalvage(key,name,weight,art){
 const image=new Image()
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="-200 -100 400 200">
 <defs><linearGradient id="metal"><stop stop-color="#415255"/><stop offset=".3" stop-color="#d6e5de"/><stop offset=".65" stop-color="#819899"/><stop offset="1" stop-color="#283f46"/></linearGradient>
 <linearGradient id="brass"><stop stop-color="#703818"/><stop offset=".4" stop-color="#ffe59a"/><stop offset="1" stop-color="#925324"/></linearGradient></defs>
 <g transform="rotate(-16)" fill="url(#metal)" stroke="#182f37" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`
 image.src="data:image/svg+xml,"+encodeURIComponent(svg)
 salvage.set("scrap-"+key,{image,name,value:0,weight,rarity:"Garbage"})
}
addSalvage("can","Dented Soda Can",36,`
 <path d="M-40-74H40L48-58V-20L34 0 47 18V59L39 75H-39L-47 59V17L-37-4-47-24V-59Z"/>
 <path fill="#b73b30" d="M-46-49H46V-20L33 0 46 18V51H-46V17L-36-4-46-24Z"/>
 <path fill="#ffe6a9" stroke="none" d="M-46-3Q-14-36 10-17L44-26Q15 7-6 1L-40 23Z"/>
 <ellipse cy="-73" rx="41" ry="10"/><ellipse cy="-74" cx="14" rx="12" ry="5" fill="#142f35"/>
 <path d="M-38 74H38M-32 20L15 7M-31-48V-26" stroke="#ffdcb1" opacity=".7"/>`)
addSalvage("tin","Rusty Tin Can",25,`
 <path d="M-52-49H52V57Q0 78-52 57Z"/>
 <ellipse cy="-49" rx="52" ry="15" fill="#23353a"/>
 <ellipse cy="-66" rx="49" ry="17" transform="rotate(15 0 -66)"/>
 <path d="M-49-21Q0-6 49-21M-49 0Q0 15 49 0M-49 22Q0 37 49 22" fill="none"/>
 <path fill="#99512e" stroke="none" d="M-51-41L-12-33-28-14-17 8-51 34ZM51 12L21 26 5 64 51 55Z"/>`)
addSalvage("chain","Broken Anchor Chain",20,[-2,-1,0,1,2].map(i=>
 `<rect x="${i*52-39}" y="-23" width="78" height="46" rx="22" fill="none" stroke="#253c40" stroke-width="18"/>
 <rect x="${i*52-39}" y="-23" width="78" height="46" rx="22" fill="none" stroke="url(#metal)" stroke-width="11"/>`).join(""))
addSalvage("anchor","Wreck Anchor",13,`
 <path d="M-9-51H9V-34H50V-19H9V52Q39 48 60 22L42 14 86-4 81 42 70 33Q49 69 0 83Q-49 69-70 33L-81 42-86-4-42 14-60 22Q-39 48-9 52V-19H-50V-34H-9Z"/>
 <circle cy="-65" r="17" fill="none" stroke="#83989a" stroke-width="11"/>`)
addSalvage("bell","Brass Ship Bell",6,`
 <circle cy="-72" r="12" fill="none" stroke="#c08c42" stroke-width="8"/>
 <circle cy="55" r="19" fill="url(#brass)"/>
 <path fill="url(#brass)" d="M-78 49C-35 10-74-64 0-64S35 10 78 49Z"/>
 <rect x="-81" y="45" width="162" height="14" rx="6" fill="url(#brass)"/>
 <path d="M-49 26H49M-44 15H44" stroke="#744820"/>`)
function rollSalvage(){
 let roll=Math.random()*100
 for(const [id,item] of salvage){
  roll-=item.weight
  if(roll<0)return id
 }
}
function bagItem(id){return salvage.get(id)||fish[id]}
