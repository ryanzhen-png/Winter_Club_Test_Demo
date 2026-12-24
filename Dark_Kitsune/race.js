'use strict'
const race = {
  playerSpeed:10,
  maxHealth:500,
  touchDamage:10,
  runHealth(value){
    return Number.isInteger(value)&&value>0&&value<=this.maxHealth?value:this.maxHealth
  },
  resetHealth(p,remaining){
    p.health=this.runHealth(remaining)
    p.touching=new Set()
  },
  checkContact(p,bots,position=p){
    if(p.skin==='Starfire Kitsune')return 0
    const before=p.health
    for(const bot of bots){
      const distance=Math.hypot(position.x-bot.x,position.z-bot.z)
      if(distance>1.25)p.touching.delete(bot)
      if(distance<=1.15&&!p.touching.has(bot)){
        p.touching.add(bot)
        p.health=Math.max(0,p.health-this.touchDamage)
      }
    }
    return before-p.health
  },
  defaultNames:['Ember','Frost','Jade','Rose','Sun','Lilac','Snow','Ruby','Ocean','Lime'],
  nickname(value){
    if(typeof value!=='string')return ''
    return value.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,'').trim().replace(/\s+/g,' ').slice(0,16).replace(/[\uD800-\uDBFF]$/,'').trim()
  },
  ownerSkins:{
    'Starfire Kitsune':'2× speed and reach · 3× fruit points · Immune to AI damage · Carry up to 75 extra points',
    'Sovereign Kitsune':'+10 points per scoring fruit',
    'Comet Kitsune':'+25% running speed',
    'Nebula Kitsune':'Collect fruit from 50% farther away'
  },
  abilities:{
    Fox:'+3 points per fruit',
    Kitsune:'Collect fruit from 35% farther away',
    'Azure Kitsune':'+30% speed for 2 seconds after each fruit',
    'Dark Kitsune':'Keep up to 40 extra points when leveling up',
    'Rainbow Kitsune':'+6 points when you switch fruit colors',
    Mare:'+15% speed all the time',
    Wolf:'+3% speed per level gained',
    Panther:'+25% speed when moving diagonally',
    Tiger:'+15 points every fourth fruit',
    Rabbit:'+35% speed near the arena edges',
    Panda:'+10 points per Common fruit',
    'VEX IQ Robot':'+20% speed moving up, down, left or right',
    Human:'+5 points for Rare or better scoring fruit',
    Cheetah:'+50% speed for 2 seconds every third fruit',
    Glitch:'Double points every fifth fruit',
    ChatGPT:'+8 points for repeating a fruit color',
    Computer:'+12 points for Rare and Epic fruit',
    AI:'+5% pickup range per level gained',
    Fruit:'+10 points every second fruit',
    Fire:'+30% speed from halfway through each level',
    'Mint Fox':'+6 points per Common or Rare fruit',
    'Storm Wolf':'+40% speed for 1 second after each fruit',
    'Solar Kitsune':'+20% pickup range and +2 points per fruit',
    'Royal Kitsune':'+15 points for Epic or higher scoring fruit',
    'Mutated Kitsune':'Every 3rd fruit boosts speed and reach by 30% for 2s'
  },
  prices:{
    'Mint Fox':15,'Storm Wolf':35,'Solar Kitsune':65,'Royal Kitsune':100,'Mutated Kitsune':500,
    'alt:Fox':1,'alt:Rabbit':2,'alt:Panda':3,'alt:Wolf':5,'alt:Mare':6,'alt:Tiger':8,
    'alt:Kitsune':10,'alt:Panther':12,'alt:Mint Fox':15,'alt:Cheetah':18,'alt:Glitch':20,
    'alt:Azure Kitsune':25,'alt:Dark Kitsune':30,'alt:Storm Wolf':35,'alt:Rainbow Kitsune':50,
    'alt:Solar Kitsune':65,'alt:Royal Kitsune':100,'alt:Mutated Kitsune':500
  },
  tokenLimit:15000,
  // Keep existing numeric saves compatible and store very large balances exactly.
  tokenValue(total){
    return total<=Number.MAX_SAFE_INTEGER?Number(total):total.toString()
  },
  creditTokens(wallet,amount,admin=false){
    const before=BigInt(wallet.coins)
    let added=BigInt(amount)
    if(added<=0n)return 0
    if(!admin){
      const room=BigInt(this.tokenLimit)-before
      if(room<=0n)return 0
      if(added>room)added=room
    }
    wallet.coins=this.tokenValue(before+added)
    return this.tokenValue(added)
  },
  owns(wallet,skin){
    return Object.hasOwn(this.prices,skin)?wallet.owned.includes(skin):Object.hasOwn(this.abilities,skin)
  },
  buy(wallet,skin){
    const price=this.prices[skin]
    if(!Object.hasOwn(this.prices,skin)||this.owns(wallet,skin)||wallet.coins<price)return false
    wallet.coins=this.tokenValue(BigInt(wallet.coins)-BigInt(price))
    wallet.owned.push(skin)
    return true
  },
  resetAbility(p){
    p.boost=0
    p.lastFruit=null
    p.fruitCount=0
  },
  speed(p,dt,x,z,diagonal){
    const boosted=p.boost>0
    p.boost=Math.max(0,p.boost-dt)
    let bonus=0
    switch(this.collectionSkins[p.skin]?.ability??p.skin){
      case 'Mutated Kitsune':
      case 'Azure Kitsune': if(boosted)bonus=.3; break
      case 'Cheetah': if(boosted)bonus=.5; break
      case 'Storm Wolf': if(boosted)bonus=.4; break
      case 'Mare': bonus=.15; break
      case 'Comet Kitsune': bonus=.25; break
      case 'Starfire Kitsune': bonus=1; break
      case 'Wolf': bonus=.03*(p.level-1); break
      case 'Fire': if(p.score>=25*p.level)bonus=.3; break
      case 'Panther': if(diagonal)bonus=.25; break
      case 'VEX IQ Robot': if(!diagonal)bonus=.20; break
      case 'Rabbit': if(Math.abs(x)>=11||Math.abs(z)>=5)bonus=.35; break
    }
    const theme=this.collectionSkins[p.skin]?.theme
    if(theme==='Lagoon'&&Math.abs(z)<=2)bonus+=.3
    if(theme==='Inferno'&&boosted)bonus+=.35
    if(theme==='Circuit'&&boosted)bonus+=.55
    return this.playerSpeed*(1+bonus)
  },
  reach(p){
    if(p.skin==='Starfire Kitsune')return 1.12*2
    if(p.skin==='Nebula Kitsune')return 1.12*1.5
    if(p.skin==='Mutated Kitsune'&&p.boost>0)return 1.12*1.3
    if(p.skin==='Solar Kitsune')return 1.12*1.2
    const skin=this.collectionSkins[p.skin]
    const ability=skin?.ability??p.skin
    let multiplier=ability==='AI'?1+.05*(p.level-1):ability==='Kitsune'?1.35:1
    if(skin?.theme==='Glacier'&&p.boost>0)multiplier+=.45
    if(skin?.theme==='Eclipse'&&p.level%2===1)multiplier+=.3
    return 1.12*multiplier
  },
  pickup(p,type,points){
    p.fruitCount++
    if(points===null){
      p.lastGain=500-p.score
      p.level=10
      p.score=500
      p.lastFruit=type
      return true
    }
    let bonus=0
    switch(this.collectionSkins[p.skin]?.ability??p.skin){
      case 'Fox': bonus=3; break
      case 'Starfire Kitsune': bonus=points*2; break
      case 'Sovereign Kitsune': bonus=10; break
      case 'Mint Fox': if(type<=1)bonus=6; break
      case 'Storm Wolf': p.boost=1; break
      case 'Solar Kitsune': bonus=2; break
      case 'Royal Kitsune': if(type>=2&&points!==null)bonus=15; break
      case 'Human': if(type>0&&points!==null)bonus=5; break
      case 'Glitch': if(p.fruitCount%5===0)bonus=points??0; break
      case 'ChatGPT': if(p.lastFruit===type)bonus=8; break
      case 'Computer': if(type===1||type===2)bonus=12; break
      case 'Fruit': if(p.fruitCount%2===0)bonus=10; break
      case 'Mutated Kitsune':
      case 'Cheetah': if(p.fruitCount%3===0)p.boost=2; break
      case 'Azure Kitsune': p.boost=2; break
      case 'Rainbow Kitsune': if(p.lastFruit!==null&&p.lastFruit!==type)bonus=6; break
      case 'Tiger': if(p.fruitCount%4===0)bonus=15; break
      case 'Panda': if(type===0)bonus=10; break
    }
    switch(this.collectionSkins[p.skin]?.theme){
      case 'Inferno': if(type>=2)p.boost=2; break
      case 'Glacier': if(type===0)p.boost=3; break
      case 'Blossom': if(p.score===0)bonus+=12; break
      case 'Orchard': if(p.lastFruit===0&&type>0)bonus+=14; break
      case 'Amethyst': if(type<=6&&p.lastFruit!==null&&type===p.lastFruit+1)bonus+=20; break
      case 'Honeycomb': if(p.fruitCount%6===0)bonus+=30; break
      case 'Circuit': if(p.fruitCount%4===0)p.boost=1.5; break
      case 'Stardust': if(type>0)bonus+=p.level; break
    }
    p.lastFruit=type
    const goal=p.level*50
    p.lastGain=points+bonus
    p.score+=p.lastGain
    if(p.score<goal)return false
    if(p.level===10)return true
    p.level++
    const carry=p.skin==='Starfire Kitsune'?75:p.skin==='Dark Kitsune'?40:0
    p.score=Math.min(carry,p.score-goal)
    return false
  },
  durations: {Easy:600000, OK:300000, Extreme:180000, Hacker:180000, Impossible:120000, 'Nearly Impossible':60000},
  afterTydzy(current,done){
    const order=Object.keys(this.durations)
    const index=order.indexOf(current)
    return [...order.slice(index+1),...order.slice(0,index)].find(name=>!done.has(name))
  },
  aiSpeed:{Hacker:1,Impossible:3},
  thieves(level){
    const multiplier=this.aiSpeed[level]
    if(!multiplier)return []
    return [[-10,-5],[10,5]].map(([x,z])=>({x,z,angle:0,stolen:0,wait:0,level:1,multiplier}))
  },
  hunt(bots,fruit,dt,players,steal){
    if(!bots.length)return
    let level=bots[0].level
    let leader
    for(const p of players){
      if(p.health===0)continue
      level=Math.max(level,p.level)
      if(!leader||p.level>leader.level||p.level===leader.level&&p.score>leader.score)leader=p
    }
    const speed=(9+.6*(level-1))*bots[0].multiplier
    // Impossible thieves sprint at 3x speed, then leave a short pickup window.
    const extraWait=bots[0].multiplier===this.aiSpeed.Impossible ? .68 : 0
    const cooldown=.22-.02*(level-1)+extraWait
    const claimed=new Set()
    for(const bot of bots){
      bot.level=level
      bot.wait=Math.max(0,bot.wait-dt)
      if(bot.wait)continue
      let best=Infinity,target
      for(const f of fruit){
        if(claimed.has(f))continue
        const distance=Math.hypot(f.x-bot.x,f.z-bot.z)
        // One thief hunts high-value fruit. The other intercepts the leader.
        const cost=bot===bots[1]&&leader
          ? distance*.15+Math.hypot(f.x-leader.x,f.z-leader.z)/(1+.22*f.type)
          : distance/(1+.38*f.type*f.type)
        if(cost<best){best=cost;target=f}
      }
      if(!target)continue
      claimed.add(target)
      const dx=target.x-bot.x,dz=target.z-bot.z
      const distance=Math.hypot(dx,dz)
      bot.angle=Math.atan2(dx,dz)
      if(distance<=1.15){
        steal(target)
        bot.stolen++
        bot.wait=cooldown
      }else{
        const step=Math.min(distance,speed*dt)/distance
        bot.x+=dx*step
        bot.z+=dz*step
      }
    }
  },
  difficulty(value){
    return typeof value==='string' && Object.hasOwn(this.durations,value) ? value : 'Easy'
  },
  clock(ms){
    const seconds=Math.max(0,Math.ceil(ms/1000))
    return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  },
  standings(players){
    const sorted=[...players].sort((a,b)=>(a.health===0)-(b.health===0)||b.level-a.level||b.score-a.score||a.id-b.id)
    let rank=1
    return sorted.map((p,i)=>{
      const prev=sorted[i-1]
      if(i&&((prev.health===0)!==(p.health===0)||prev.level!==p.level||prev.score!==p.score))rank=i+1
      return {...p,rank}
    })
  },
  rounds(p){
    return p.level===10&&p.score>=500 ? 10 : p.level-1
  },
  winner(players){
    return [...players].find(p=>p.health>0&&this.rounds(p)===10)?.id??null
  }
}
race.titles={
  'Admin Slayer':'Win against an authenticated admin in LAN or beat admin P1 in Two Players',
  'First Victory':'Win a regular round',
  'Rival Slayer':'Win a Two Players round',
  'LAN Champion':'Win a multiplayer race',
  'Thief Tamer':'Win Hacker or Impossible',
  'Minute Master':'Win Nearly Impossible',
  'Sixfold Legend':'Clear all six difficulties in one run',
  'Speed Demon':'Win Fruit Rush',
  'Crown Keeper':'Win Crown Hunt',
  'Rainbow Runner':'Win Rainbow Relay'
}
race.winTitles=function(mode,level,complete,beatAdmin){
  const bonusTitle={Rush:'Speed Demon',Hunt:'Crown Keeper',Rainbow:'Rainbow Runner'}
  if(Object.hasOwn(bonusTitle,level))return [bonusTitle[level]]
  const titles=['First Victory']
  if(mode==='duo')titles.push('Rival Slayer')
  if(mode==='multi')titles.push('LAN Champion')
  if(this.aiSpeed[level])titles.push('Thief Tamer')
  if(level==='Nearly Impossible')titles.push('Minute Master')
  if(complete)titles.push('Sixfold Legend')
  if(beatAdmin&&['duo','multi'].includes(mode))titles.push('Admin Slayer')
  return titles
}
race.beatAdmin=function(winner,players){
  return !!winner?.racing&&[...players].some(p=>p!==winner&&p.racing&&p.admin)
}
race.bonusLevels={
  Rush:{name:'Fruit Rush',seconds:30,goal:24,reward:20,rule:'Grab any 24 fruits at double speed'},
  Hunt:{name:'Crown Hunt',seconds:40,goal:8,reward:30,rule:'Collect 8 golden God fruits'},
  Rainbow:{name:'Rainbow Relay',seconds:45,goal:12,reward:40,rule:'Follow the target color for 12 pickups'}
}
race.bonusTarget=function(level,count){
  if(level==='Hunt')return 5
  if(level==='Rainbow')return count%6
  return null
}
race.collections={
  Inferno:['#ce3926','#ffe18a','#531838','ff8430'],
  Glacier:['#81d9ff','#ecffff','#203477','96ffff'],
  Blossom:['#fa8bb2','#fff1e6','#732454','ffdaeb'],
  Eclipse:['#352b52','#ac89db','#170f32','ffcb4d'],
  Lagoon:['#12839f','#a6fff4','#13315c','54ffe9'],
  Orchard:['#699641','#fff2ac','#334128','c2ff66'],
  Amethyst:['#8740ca','#efc4ff','#331768','fa87ff'],
  Honeycomb:['#f5af34','#fff2ba','#523521','ffde56'],
  Circuit:['#243546','#42e6b3','#101522','00ff9d'],
  Stardust:['#454bab','#c2dcff','#281948','fff7ba']
}
race.themeAbilities={
  Inferno:'Epic or better gives +35% speed for 2s',
  Glacier:'Common fruit gives +45% reach for 3s',
  Blossom:'+12 points on the first fruit of each level',
  Eclipse:'+30% reach on odd levels',
  Lagoon:'+30% speed in the center lane (within 2 units of midfield)',
  Orchard:'+14 points for Rare or better right after Common',
  Amethyst:'+20 points for climbing exactly one tier, up to Haker',
  Honeycomb:'+30 points every sixth fruit',
  Circuit:'+55% speed for 1.5s every fourth fruit',
  Stardust:'+1 point per level on Rare or better'
}
race.collectionSkins=Object.create(null)
for(const theme of Object.keys(race.collections)){
  for(const species of ['Fox','Wolf','Kitsune','Tiger','Panther','Rabbit','Panda','Mare','Lynx','Stag']){
    const name=theme+' '+species
    const ability=species==='Lynx'?'Fruit':species==='Stag'?'AI':species
    race.collectionSkins[name]={theme,species,ability}
    race.prices[name]=100
    race.abilities[name]=race.abilities[ability]+' · '+race.themeAbilities[theme]
  }
}
if(typeof module!=='undefined')module.exports=race










