if(lan){
  const hud=$('#hud'),hint=$('#hint')
  hud.className='room'
  hud.innerHTML=`<details open>
    <summary>Leaderboard <span id="myRank"></span><div class="raceStats"><span class="rounds"></span><span class="coinBadge" data-wallet="0"></span></div><div class="health" hidden></div></summary>
    <table aria-label="Live multiplayer standings">
      <thead><tr><th>Rank</th><th>Player</th><th>Level</th><th>Points / Goal</th><th id="hpColumn" hidden>HP</th></tr></thead>
      <tbody></tbody>
    </table>
  </details>`
  showCoins(0)
  const board=hud.querySelector('details'),body=hud.querySelector('tbody')
  let previousPhase,defeated=false,clearedDifficulty,unlock=''
  const run=runs[0]
  let resetRun=false
  $('nav').innerHTML='<span id="count"></span><button id="start">Host controls</button><button id="exit">Leave</button>'
  const start=$('#start')
  let key,leaving=false
  window.roomKey=()=>key
  let credited=0,creditedVaults=0
  let giftAck,giftTimer
  const giftMessages=[]
  function showGift(){
    const notice=$('#giftNotice')
    if(!giftMessages.length){notice.hidden=true;giftTimer=null;return}
    notice.textContent=giftMessages.shift()
    notice.hidden=false
    giftTimer=setTimeout(showGift,3500)
  }
  function receiveGift(gift){
    if(!gift||gift.id===giftAck)return
    const wallet=wallets[0]
    let message='🎁 Owner gift · '
    if(gift.kind==='tokens'){
      const added=race.creditTokens(wallet,gift.amount,ownerUnlocked)
      showCoins(0)
      message+=added?'+'+tokenAmount(added):'Token balance full'
    }else{
      message+=giftSkinName(gift.amount)
      if(wallet.owned.includes(gift.amount))message+=' (already owned)'
      else wallet.owned.push(gift.amount)
    }
    if(!saveWallet(0))message+=' · Browser save unavailable'
    giftAck=gift.id
    giftMessages.push(message)
    if(!giftTimer)showGift()
  }
  start.onclick=()=>window.openOwnerPanel?.()
  $('#exit').onclick=()=>location.hash=''
  for(const p of players)p.g.visible=false
  const marker=mesh(scene,cone,'ffffff',0,3,0,.62,.65,.62)
  marker.rotation.z=Math.PI
  marker.visible=false
  const post=msg=>fetch('/play',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(msg),keepalive:!!msg.leave})
  onpagehide=()=>{leaving=true;if(key)post({key,leave:true})}
  onpageshow=e=>{if(e.persisted)location.reload()}
  const held=(a,b)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b))
  function display(s){
    receiveGift(s.gift)
    showFruitGuide(s.difficulty,s.rareBoost)
    setAIPaused(!!s.aiPaused)
    const earned=BigInt(s.coinsEarned)
    if(earned>credited){
      earnCoins(0,earned-credited)
      credited=earned
    }
    if(s.vaults>creditedVaults){
      earnCoins(0,(s.vaults-creditedVaults)*fruitRules.coins[fruitRules.vault],true)
      creditedVaults=s.vaults
    }
    const phaseChanged=previousPhase!==s.phase
    if(phaseChanged&&(s.phase==='waiting'||(s.phase==='countdown'&&previousPhase==='finished'))){
      stopHighlight()
      closePassage()
      clearHighlights()
      if(s.phase==='countdown'){
        hint.textContent=''
        raceNotice('')
        if(resetRun){run.clear();resetRun=false}
      }
    }
    for(const p of s.players)names[p.id]=p.name||race.defaultNames[p.id]
    const target=$('#ownerTarget')
    const choices=s.players.filter(p=>p.id!==s.id).map(p=>[p.id,names[p.id],p.seat])
    const roster=JSON.stringify(choices)
    if(target.dataset.roster!==roster){
      target.dataset.roster=roster
      const gifts=$('#giftTarget'),selected=gifts.value
      $('#giftHelp').textContent=choices.length?'Choose another player in this room.':'Waiting for another player to join.'
      gifts.replaceChildren(new Option('Choose recipient',''),...choices.map(([id,name,seat])=>new Option('P'+(id+1)+' · '+name,seat)))
      if(choices.some(c=>c[2]===selected))gifts.value=selected
      target.replaceChildren(new Option('Choose player',''),...choices.map(([id,name])=>new Option('P'+(id+1)+' · '+name,id)))
    }
    bots=s.bots
    const count=s.players.length
    $('#count').textContent=count+' / 10'
    start.hidden=!window.openOwnerPanel
    if(s.phase==='waiting')showTimer(race.durations[difficulty])
    else showTimer(s.remaining,s.difficulty)
    const result=s.winner===null?(s.remaining===0?'Time’s up!':'Everyone is out!'):names[s.winner]+' cleared '+s.difficulty+'!'
    const status={waiting:count<2?'Waiting for another player':'Waiting for the host to start',countdown:'Race starts in '+s.seconds,playing:'WASD or arrows · Clear level 10 to win',finished:result+' Next lobby in '+s.seconds}
    if(bots.length)status.playing=stolenText(bots)
    const me=s.players.find(p=>p.id===s.id)
    if(s.phase==='waiting'&&resetRun){
      run.clear()
      resetRun=false
    }
    if(!resetRun&&me.health&&me.health!==run.health){
      run.health=me.health
      run.save()
    }
    if(me.health)defeated=false
    if(!me.health&&!defeated){
      defeated=true
      run.forget()
      resetRun=true
      window.playWomp?.()
    }
    if(s.phase==='finished'){
      if(previousPhase!=='finished'){
        unlock=''
        if(s.winner===s.id){
          finishRound(run,s.difficulty)
          unlock=awardTitles(0,s.difficulty,!nextRound(run),s.beatAdmin)
        }
        if(!nextRound(run)||s.winner===null){
          resetRun=true
          run.forget()
        }
      }
      const title=s.winner===s.id?(nextRound(run)?s.difficulty+' ✓ Done':'You win! All six difficulties cleared!'):result+' Good luck next time!'
      raceNotice(title+'\n'+roundCount(me)+(s.autoNext?' · Tydzy → '+s.autoNext:'')+(unlock?'\n'+unlock:''))
    }else if(defeated){
      raceNotice('Good luck next time!\n'+roundCount(me)+' · Spectating until the next race')
    }else if(previousPhase!==s.phase)raceNotice('')
    const meter=hud.querySelector('.health')
    meter.hidden=$('#hpColumn').hidden=false
    showHealth(meter,me.health)
    if(!me.health)status.playing='Out of health · Spectating'
    hint.textContent='You are '+names[s.id]+' · '+status[s.phase]
    if(previousPhase!==s.phase){
      if(s.phase==='playing')board.open=false
      if(s.phase==='finished'||s.phase==='waiting')board.open=true
      previousPhase=s.phase
    }
    const ranking=race.standings(s.players)
    const rows=run.done.size+JSON.stringify(ranking.map(p=>[p.id,p.name,p.title,p.level,p.score,p.id===s.id,bots.length,p.health]))
    if(hud.dataset.rows!==rows){
      hud.querySelector('.rounds').textContent=roundCount(me)+(run.done.size?' · '+[...run.done].map(name=>name+' ✓ Done').join(' · '):'')
      const rank=ranking.find(p=>p.id===s.id).rank
      $('#myRank').textContent='#'+rank+' of '+count+' · Lv '+me.level+' · '+me.score+'/'+(50*me.level)
      body.replaceChildren(...ranking.map(p=>{
        const row=document.createElement('tr')
        row.dataset.rank=p.rank
        row.insertCell().textContent='#'+p.rank
        const label=row.insertCell()
        label.style.color='#'+colors[p.id]
        label.textContent=names[p.id]
        if(p.id===s.id){
          row.className='mine'
          label.append(' (you)')
        }
        if(p.title){
          const title=document.createElement('small')
          title.className='playerTitle'
          title.textContent=p.title
          label.append(title)
        }
        row.insertCell().textContent=p.level
        row.insertCell().textContent=p.score+' / '+(50*p.level)
        row.insertCell().textContent=p.health||'Out'
        return row
      }))
      hud.dataset.rows=rows
    }
    for(const p of players){
      p.target=s.players.find(o=>o.id===p.id)
      if(p.target)dress(p,p.target.skin||'Fox',p.target.alternate===true)
      if(p.target&&!p.g.visible)p.g.position.set(p.target.x,0,p.target.z)
      p.g.visible=!!p.target?.health
    }
    const highlight=s.highlight
    if(highlight&&highlight.item.id!==highlights.get(s.id)?.item?.id){
      const {item,level,gain,x,z,angle}=highlight
      const fruit=fruits.find(f=>f.id===item.id)||spawn(item.type,item)
      saveHighlight(players[s.id],fruit,level,gain,{x,z,angle})
    }
    if(!me.health&&!highlights.has(s.id))saveHighlight(players[s.id],null,me.level,0)
    if(phaseChanged&&s.phase==='finished'){
      clearedDifficulty=s.winner===s.id?{from:s.difficulty,to:s.autoNext||nextRound(run)}:null
      playHighlights([players[s.id]],()=>{})
    }
    if(phaseChanged&&s.phase==='countdown'){
      if(clearedDifficulty&&s.difficulty===clearedDifficulty.to){
        difficultyGate(players[s.id],clearedDifficulty.from,s.difficulty)
      }
      clearedDifficulty=null
    }
    if(s.phase==='playing')closePassage()
    for(const item of [...fruits])if(!s.fruit.some(f=>f.id===item.id)){
      scene.remove(item.g)
      fruits.splice(fruits.indexOf(item),1)
    }
    for(const f of s.fruit)if(!fruits.some(o=>o.id===f.id))spawn(f.type,f)
    marker.visible=!playback&&me.health>0
    marker.owner=players[s.id]
  }
  window.drawRoom=now=>{
    drawThieves(bots,now/1000)
    for(const item of fruits)animateFruit(item,now/1000)
    for(const p of players)if(p.target){
      const o=p.target,pos=p.g.position,k=1-Math.exp(-(now-last)/42)
      pos.x+=(o.x-pos.x)*k
      pos.z+=(o.z-pos.z)*k
      p.heading=o.angle
      animatePlayer(p,now/1000,o.moving)
    }
    if(marker.owner)marker.position.copy(marker.owner.g.position).y=2.8+.13*Math.sin(now*.005)
    if(previousPhase==='playing')sampleRace(frameSeconds)
  }
  async function poll(){
    if(leaving)return
    try{
      const progress=key?{}:{health:run.health,completed:[...run.done]}
      const response=await post({key,join:!key,giftAck,...progress,...outfits[0],title:titleBooks[0].selected,dx:held('D','Right')-held('A','Left'),dz:held('S','Down')-held('W','Up')})
      const s=await response.json()
      if(s.removed){
        leaving=true
        hint.textContent='The host removed you from this room. Choose Leave to return.'
        return
      }
      if(s.error){
        hint.textContent=s.error+' · Retrying…'
        key=null
        return setTimeout(poll,2000)
      }
      if(key!==s.key){credited=0n;creditedVaults=0}
      key=s.key
      display(s)
    }catch(err){
      hint.textContent='Connection lost · Retrying…'
      return setTimeout(poll,1000)
    }
    setTimeout(poll,45)
  }
  poll()
}




