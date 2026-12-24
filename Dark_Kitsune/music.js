(() => {
  if (!window.AudioContext) return
  const picking = document.body.classList.contains('picking')
  // Keep the defeat sound playing when the results dialog pauses the music.
  if(!picking){
    let effects,phrase
    function enableEffects(){
      effects??=new AudioContext()
      if(effects.state==='suspended')effects.resume()
    }
    document.addEventListener('pointerdown',enableEffects,{once:true})
    document.addEventListener('keydown',enableEffects,{once:true})
    window.stopWomp=()=>{
      phrase?.disconnect()
      phrase=null
    }
    window.playWomp=()=>{
      enableEffects()
      window.stopWomp()
      phrase=effects.createGain()
      phrase.connect(effects.destination)
      const start=effects.currentTime+.02
      for(const [i,note] of [233,196,147].entries()){
        const t=start+i*.39,duration=i===2?.85:.35
        const horn=effects.createOscillator(),filter=effects.createBiquadFilter(),volume=effects.createGain()
        horn.type='sawtooth'
        horn.frequency.setValueAtTime(note,t)
        horn.frequency.exponentialRampToValueAtTime(note*.78,t+duration)
        filter.frequency.setValueAtTime(1300,t)
        filter.frequency.exponentialRampToValueAtTime(240,t+duration)
        volume.gain.setValueAtTime(0,t)
        volume.gain.linearRampToValueAtTime(.18,t+.035)
        volume.gain.exponentialRampToValueAtTime(.001,t+duration)
        horn.connect(filter).connect(volume).connect(phrase)
        horn.start(t)
        horn.stop(t+duration)
      }
    }
  }
  const picker = document.createElement('select')
  picker.id = 'music'
  picker.setAttribute('aria-label', 'Music')
  if (picking) document.querySelector('#preview').after(picker)
  else document.querySelector('nav').prepend(picker)
  const dialog = document.querySelector('dialog')
  let audio, mix, noise, timer, next, step = 0

  // Each row is one bar of eighth notes. Zero leaves a rest.
  const roots = [41,43,40,45,41,43,45,43]
  const melody = [
    [76,0,79,81,0,79,76,72], [74,0,71,74,79,0,0,74],
    [76,0,79,83,0,79,76,0], [81,0,76,72,0,74,76,0],
    [76,79,81,0,84,0,81,79], [83,0,79,74,0,79,81,0],
    [84,0,83,81,0,76,72,0], [74,0,79,0,0,71,72,74]
  ]
  const tracks = {
    rush: {name:'Fox Rush', bpm:132, roots, melody, wave:'triangle'},
    neon: {name:'Neon Dash', bpm:154, wave:'square', roots:[38,34,41,36], melody:[
      [74,74,0,81,77,0,76,74], [70,0,74,77,82,81,77,0],
      [69,72,77,0,81,0,84,81], [79,76,72,0,76,79,0,73]
    ]},
    moon: {name:'Moon Glow', bpm:108, wave:'sine', roots:[45,42,38,40], melody:[
      [73,0,0,76,0,81,0,80], [78,0,73,0,69,0,0,73],
      [74,0,78,0,81,0,85,0], [83,0,0,80,76,0,71,0]
    ]},
    riot: {name:'Ember Riot',genre:'Rock',bpm:164,wave:'square',roots:[40,36,43,38],kicks:[0,3,4,7],melody:[
      [64,67,0,71,0,74,71,67],[72,0,67,0,64,67,69,0],
      [71,0,74,76,0,74,71,0],[69,66,0,62,0,64,66,0]
    ]},
    thunder: {name:'Thunder Run',genre:'Rock',bpm:138,wave:'triangle',roots:[38,38,34,36],kicks:[0,1,4,5],melody:[
      [62,0,65,0,67,69,0,67],[65,62,0,60,62,0,0,57],
      [58,62,65,0,70,0,69,65],[67,0,64,60,0,64,67,69]
    ]},
    sunrise: {name:'Sunrise Sprint',genre:'Upbeat pop',bpm:128,wave:'triangle',roots:[38,45,47,43],thirds:[4,4,3,4],melody:[
      [78,0,81,78,76,74,0,76],[73,76,0,81,0,76,73,0],
      [74,78,83,0,81,0,78,74],[79,0,78,74,0,71,74,76]
    ]},
    confetti: {name:'Confetti Sky',genre:'Upbeat pop',bpm:144,wave:'sine',roots:[41,43,40,45],thirds:[4,4,3,3],melody:[
      [72,77,0,81,0,77,79,81],[83,79,74,0,79,0,74,0],
      [76,0,79,83,0,84,83,79],[81,0,76,72,0,76,0,79]
    ]},
    alley: {name:'Midnight Alley',genre:'Hip-hop',bpm:88,wave:'sine',roots:[38,34,41,36],kicks:[0,3,5],swing:.14,melody:[
      [69,0,0,65,0,62,0,0],[0,65,0,0,62,60,0,58],
      [60,0,65,0,69,0,0,67],[0,64,0,60,0,0,62,64]
    ]},
    bounce: {name:'Bass Bounce',genre:'Hip-hop',bpm:102,wave:'triangle',roots:[40,43,45,47],kicks:[0,1,4,7],swing:.08,melody:[
      [64,0,71,0,0,67,0,64],[0,62,0,67,71,0,0,69],
      [72,0,0,69,0,64,67,0],[66,0,0,71,0,69,66,63]
    ]}
  }
  const groups=new Map()
  for (const [id,song] of Object.entries(tracks)) {
    const genre=song.genre||'Arcade'
    if(!groups.has(genre)){
      const group=document.createElement('optgroup')
      group.label=genre
      groups.set(genre,group)
      picker.append(group)
    }
    groups.get(genre).append(new Option('♫ '+song.name,id))
  }
  picker.add(new Option('♫ Off','off'))
  try {
    const saved = localStorage.getItem('kitsuneMusic')
    if (saved === 'off' || Object.hasOwn(tracks, saved)) picker.value = saved
  } catch {}
  let track = tracks[picker.value]
  function play(source, time, volume, length, filter) {
    const gain = audio.createGain()
    gain.gain.setValueAtTime(0, time)
    gain.gain.linearRampToValueAtTime(volume, time + .005)
    gain.gain.exponentialRampToValueAtTime(.0001, time + length)
    if(filter)source.connect(filter).connect(gain)
    else source.connect(gain)
    gain.connect(mix)
    source.start(time)
    source.stop(time + length)
  }
  function tone(note, time, volume, length, type = 'triangle', filter) {
    const osc = audio.createOscillator()
    osc.type = type
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12)
    play(osc, time, volume, length, filter)
  }
  function percussion(time,volume,length,cutoff){
    const drum=audio.createBufferSource()
    drum.buffer=noise
    const filter=audio.createBiquadFilter()
    filter.type='highpass'
    filter.frequency.value=cutoff
    play(drum,time,volume,length,filter)
  }
  function guitar(note,time,length){
    const filter=audio.createBiquadFilter()
    filter.frequency.setValueAtTime(2300,time)
    filter.frequency.exponentialRampToValueAtTime(540,time+length)
    tone(note,time,.076,length,'sawtooth',filter)
  }
  function schedule() {
    const {bpm, roots, melody, wave,genre} = track
    const beat = 30 / bpm
    next = Math.max(next, audio.currentTime + .01)
    while (next < audio.currentTime + .15) {
      const bar = Math.floor(step / 8), i = step % 8
      const time=next+(i%2?beat*(track.swing||0):0)
      const root=roots[bar]
      const note = melody[bar][i]
      if (note) {
        tone(note,time,wave==='square'?.055:.12,genre==='Hip-hop'?.72:.38,wave)
        tone(note,time+beat*1.5,.032,.32,'sine')
      }
      const kickHit=track.kicks?track.kicks.includes(i):i%2===0
      if (kickHit) {
        const kick = audio.createOscillator()
        kick.frequency.setValueAtTime(145,time)
        kick.frequency.exponentialRampToValueAtTime(45,time+.09)
        play(kick,time,.24,.24)
      }
      if(genre==='Rock'){
        const accent=i===0||i===4||i===7
        guitar(root+12,time,accent?.46:.14)
        if(accent)guitar(root+19,time+.008,.42)
        tone(root,time,.15,.28)
        if(i===0)percussion(time,.08,.16,5200)
      }else if(genre==='Hip-hop'){
        if(kickHit){
          tone(root-12,time,.28,beat*2.8,'sine')
          tone(root,time,.105,beat*1.6)
        }
        if(i%2===0)percussion(time,.045,.055,6000)
        if(i===7||i===3)percussion(time+beat*.45,.032,.04,6500)
      }else if(i%2){
        tone(root+(i===5?7:0),time,.22,.3)
        if(track.thirds){
          for(const interval of [0,track.thirds[bar],7])tone(root+24+interval,time,.052,beat*1.5,'sine')
        }
      }
      const snare = i % 4 === 2
      if(snare){
        percussion(time,.11,.15,850)
        if(genre==='Rock')tone(54,time,.11,.14)
        if(genre==='Hip-hop')percussion(time+.024,.07,.12,1400)
      }else if(i%2){
        percussion(time,.045,.045,5100)
      }
      step = (step + 1) % (8 * melody.length)
      next += beat
    }
  }
  function sync() {
    if (!track || document.hidden || dialog.open) {
      clearInterval(timer)
      timer = null
      audio?.suspend()
      return
    }
    if (!audio) return
    if (audio.state !== 'running') audio.resume()
    if (!timer) {
      schedule()
      timer = setInterval(schedule, 50)
    }
  }
  function start(event) {
    if (!track || event?.target === picker) return
    if (!audio) {
      audio = new AudioContext()
      mix = audio.createGain()
      mix.gain.value = .55
      mix.connect(audio.destination)
      noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .16), audio.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      next = audio.currentTime + .03
    }
    if (!timer || audio.state !== 'running') sync()
  }
  picker.onkeydown = event => event.stopPropagation()
  picker.onchange = () => {
    try { localStorage.setItem('kitsuneMusic', picker.value) } catch {}
    clearInterval(timer)
    timer = null
    audio?.close()
    audio = null
    step = 0
    track = tracks[picker.value]
    start()
    picker.blur()
  }
  new MutationObserver(sync).observe(dialog, {attributeFilter:['open']})
  document.addEventListener('visibilitychange', sync)
  if (picking) picker.onpointerdown = () => start()
  else {
    document.addEventListener('keydown', start)
    document.addEventListener('pointerdown', start)
  }
  sync()
})()
