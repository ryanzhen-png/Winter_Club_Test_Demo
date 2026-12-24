'use strict'
const fruitRules = {
  tiers: ['Common','Rare','Epic','Mythical','Legendary','God','Haker','Tydzy','Sunflare','Moonstone','Void Star','Golden Vault'],
  get vault(){return this.tiers.indexOf('Golden Vault')},
  // null clears the entire difficulty.
  points: [5,10,15,20,50,100,300,null,400,250,600,0],
  coins: [0,0,0,1,2,3,6,12,15,35,25,100000],
  tints: ['88f484','50caff','ff79bd','bd83ff','ff893d','ffdf43','ff304d','baffff','ff541c','79aaff','7020db','ffb300'],
  // Only tiers with a chance can spawn naturally.
  chances: [44.999,25,14,9,4,2,1,.001],
  get tydzy(){return this.chances.length-1},
  get tydzyChance(){return this.chances[this.tydzy]/100},
  spawnChance(difficulty){
    return difficulty==='Impossible' ? 0.009 : this.tydzyChance
  },
  multiplier(boost){
    return boost===true ? 1.5 : boost || 1
  },
  odds(difficulty,boost=false){
    const rates=this.chances.slice()
    rates[this.tydzy]=this.spawnChance(difficulty)*100
    let remaining=100
    for(let i=1;i<rates.length;i++){
      rates[i]=Number((rates[i]*this.multiplier(boost)).toFixed(5))
      remaining-=rates[i]
    }
    rates[0]=Number(remaining.toFixed(4))
    return rates
  },
  roll(value = Math.random(), difficulty, boost=false) {
    // Grow Tydzy at the low end and Rare through Haker at the high end.
    const factor=this.multiplier(boost)
    if(value<this.spawnChance(difficulty)*factor)return this.tydzy
    if(boost)value=1-(1-value)/factor
    let total=this.chances[this.tydzy]
    return this.chances.findIndex(rate => value < (total+=rate)/100)
  },
  seed(count, spawn, random=Math.random, difficulty, boost=false) {
    if(boost){
      for(let i=0;i<count;i++)spawn(this.roll(random(),difficulty,boost))
      return
    }
    // Each opening slot rolls for Tydzy without guaranteeing one.
    const counts = count === 22 ? [8,5,3,2,2,1,1] : [13,7,5,3,2,1,1]
    counts.forEach((amount,type)=>{
      for(let i=0;i<amount;i++) spawn(random()<this.spawnChance(difficulty)?this.tydzy:type)
    })
  }
}
if(typeof module !== 'undefined') module.exports = fruitRules

