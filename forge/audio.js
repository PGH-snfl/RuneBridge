// Original score and foley. All pitch envelopes use the audio clock.
// The recorder can tap audioMix.output without patching Web Audio.
let context, audioMix
function unlock(){
 if(!window.AudioContext)return
 if(!context){
   try{
     context=new AudioContext({latencyHint:'interactive'})
     audioMix=createOrchestra(context)
   }catch{context=undefined;return}
 }
 if(context.state==='suspended')context.resume().catch(()=>{})
}
function tone(freq,len=.12,shape='triangle',volume=.07,to=freq,delay=0){
 if(audioMix && prefs.sound && !document.hidden)
   audioMix.note(audioMix.effects,context.currentTime+delay,freq,len,volume,shape,to)
}
function music(){audioMix?.tick()}
function cue(name){audioMix?.signal(name)}
function playFx(f){audioMix?.signal(f.kind,f)}

function createOrchestra(ac,now=()=>ac.currentTime){
 const volume=(level,destination)=>{
   const node=ac.createGain();node.gain.value=level;node.connect(destination);return node
 }
 const limiter=ac.createDynamicsCompressor()
 limiter.threshold.value=-14;limiter.knee.value=9;limiter.ratio.value=5
 limiter.attack.value=.003;limiter.release.value=.17
 const output=volume(.91,ac.destination)
 limiter.connect(output)
 const master=volume(prefs.sound?1:0,limiter)
 const effects=volume(.91,master),score=volume(prefs.music ? .77 : 0,master)
 // A room send for the strings and harp. Keep impacts close and dry.
 const reflections=ac.createDelay(.5),damping=ac.createBiquadFilter()
 reflections.delayTime.value=.238;damping.frequency.value=2700
 reflections.connect(damping)
 damping.connect(volume(.21,reflections))
 damping.connect(volume(.27,score))
 const hall=volume(1,score)
 hall.connect(reflections)
 const lane=(pan,dest)=>{
   if(!ac.createStereoPanner)return dest
   const p=ac.createStereoPanner();p.pan.value=pan;p.connect(dest);return p
 }
 const sides=[lane(-.43,effects),effects,lane(.43,effects)]
 const strings=[lane(-.28,hall),lane(.31,hall)]
 const wave=partials=>ac.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials))
 const voices={
   lute:wave([0,1,.52,.19,.11,.16,.07,0,.024]),
   flute:wave([0,1,.08,.11,.035,.012]),
   brass:wave([0,1,.68,.41,.25,.14,.07,.04,.02]),
   viol:wave([0,1,.19,.29,.2,.06,.1,.05,.08,.034,.02])
 }
 const noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
 const samples=noise.getChannelData(0)
 for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1
 function envelope(source,bus,t,duration,level,rise,sustain=0){
   const g=ac.createGain(),v=g.gain
   v.setValueAtTime(0,t)
   v.linearRampToValueAtTime(level,t+Math.min(rise,duration*.45))
   if(sustain)v.linearRampToValueAtTime(level*.7,t+duration*sustain)
   v.exponentialRampToValueAtTime(.0001,t+duration)
   v.linearRampToValueAtTime(0,t+duration+.005)
   source.connect(g).connect(bus)
 }
 function note(bus,t,hz,dur,amp,type='sine',end=hz,attack=.005,hold=0){
   const o=ac.createOscillator()
   if(voices[type])o.setPeriodicWave(voices[type])
   else o.type=type
   o.frequency.setValueAtTime(hz,t)
   if(end!==hz)o.frequency.exponentialRampToValueAtTime(end,t+dur)
   envelope(o,bus,t,dur,amp,attack,hold)
   o.start(t);o.stop(t+dur+.008)
 }
 function swish(bus,t,from,to,dur,amp,attack=.006,q=1){
   const n=ac.createBufferSource(),f=ac.createBiquadFilter()
   n.buffer=noise
   f.type='bandpass';f.Q.value=q
   f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+dur)
   envelope(f,bus,t,dur,amp,attack)
   n.connect(f);n.start(t,Math.random()*.32);n.stop(t+dur+.008)
 }
 const hz=midi=>440*2**((midi-69)/12)
 function bell(bus,t,key,amp){
   const p=hz(key)
   note(bus,t,p,.48,amp,'flute')
   note(bus,t,p*2.016,.18,amp*.36)
   note(bus,t,p*3.99,.09,amp*.15)
 }
 let lastPulse=-1
 function pulse(t,length){
   if(!prefs.vibrate||!navigator.vibrate||t-lastPulse<.22)return
   lastPulse=t
   navigator.vibrate(length)
 }
 const recent=new Map()
 const gaps={shot:.074,impact:.052,spawn:.08,death:.08,skill:.16,tap:.04,error:.13}
 function signal(name,f={}){
   if(document.hidden)return
   const t=now()
   if(name==='pick')pulse(t,7)
   if(name==='error')pulse(t,13)
   if(f.special||name==='death'&&f.label)pulse(t,f.label?31:17)
   if(name==='win')pulse(t,24)
   if(!prefs.sound)return
   const key=name+(f.special?'!':f.label?'*':'')
   if(t-(recent.get(key)??-1)<(gaps[name]||.04))return
   recent.set(key,t)
   const side=f.x===undefined?1:f.x<145?0:f.x>275?2:1
   const b=sides[side]
   const pitch=hz([76,57,81,67,72,45,79,62,48,65,84,42][f.i]??55)
   switch(name){
    case 'tap':
     note(b,t,740,.065,.095,'lute',520);swish(b,t,3600,850,.055,.09);break
    case 'pick':
     swish(b,t,800,5800,.16,.14,.026)
     note(b,t,490,.135,.105,'flute',985);break
    case 'error':
     note(b,t,152,.22,.095,'brass',86);break
    case 'spawn':
     swish(b,t,310,3150,.33,.21,.071)
     note(b,t+.063,156,.24,.25,'sine',39)
     bell(b,t+.066,69,.058);break
    case 'shot':
     swish(b,t,3400,550,.18,.17,.013,2)
     note(b,t,pitch*1.4,.14,.05,'sine',pitch*.48);break
    case 'quake':case 'blast':
     note(b,t,82,.43,.25,'triangle',32);swish(b,t,860,90,.46,.26);break
    case 'frost':case 'seal':case 'heal':
     ;[0,7,12,19].forEach((k,j)=>bell(b,t+j*.07,64+k,.05));break
    case 'spin':case 'volley':case 'doom':
     for(let j=0;j<3;j++)swish(b,t+j*.105,2800,240,.24,.17)
     break
    case 'impact':{
     const power=f.special?1.45:1
     if([3,4,8,9].includes(f.i))bell(b,t,78-(f.i===8?21:0),.038*power)
     if([5,11].includes(f.i))note(b,t,99,.24,.18,'brass',33)
     const weight=[.67,1.12,.74,1,.78,1.4,.63,.95,1.32,.91,.73,1.45][f.i]??1
     note(b,t,195/weight,.155*weight,.204*power,'sine',48)
     swish(b,t,1820/weight,180,.16*weight,.32*power)
     note(b,t,pitch*2,.115,.058*power,'lute',pitch*1.85)
     if(f.special)swish(b,t+.025,3500,300,.38,.24)
     break
    }
    case 'death':
     swish(b,t,700,80,.47,.34)
     note(b,t,128,.33,.126,'triangle',32)
     if(f.label)for(let j=0;j<5;j++){
       swish(b,t+j*.075,1300-j*161,130,.49,.28)
       note(b,t+j*.07,95-j*8,.36,.16,'sine',32)
     }
     break
    case 'skill':
     swish(b,t,440,4600,.43,.32,.084,2)
     for(let j=0;j<3;j++)note(b,t+j*.045,pitch*[1,1.5,2][j],.37,.075,'flute',pitch*[1.04,1.52,2.02][j],.018)
     break
    case 'rune':
     ;[76,81,88].forEach((n,i)=>bell(b,t+.077*i,n,.107))
     break
    case 'win':case 'loss':case 'draw':{
     const chords={win:[62,66,69,74],loss:[62,60,57,50],draw:[57,62,64,62]}
     chords[name].forEach((n,j)=>{
       note(b,t+j*.153,hz(n),j<3?.36:1.15,.15,'brass',hz(n),.025,.55)
       note(b,t+j*.153,hz(n-12),.84,.11,'triangle')
     })
     break
    }
   }
 }

 // Eight bars of a D minor refrain. The upper voices use inversions
 // to keep the melodic line close when the bass changes direction.
 const harmony=[[38,57,62,65],[34,58,62,65],[41,57,60,65],[36,55,60,64],
                [31,55,58,62],[38,53,57,62],[34,53,58,62],[33,52,57,61]]
 const descant=[[74,76,77,81],[79,77,74,72],[69,72,77,76],[72,67,72,76],
                [79,77,74,70],[69,74,77,81],[82,81,77,74],[76,73,69,73]]
 function bar(t,step,dt,battle,rush){
   const j=(step>>3)%8,k=step%8,ch=harmony[j]
   if(k===0){
     for(let i=1;i<4;i++){
       const p=hz(ch[i])
       note(strings[i%2],t,p,dt*8.4,.036,'viol',p*1.002,.19,.76)
     }
   }
   if(k%4===0)note(score,t,hz(ch[0]),dt*4,.115,'triangle',hz(ch[0]),.024,.42)
   const harp=ch[[1,2,3,2,1,3,2,3][k]]+(k===5?12:0)
   note(strings[k%2],t,hz(harp),dt*2.62,k%2?.041:.064,'lute')
   if([0,3,4,6].includes(k)){
     const m=descant[j][k>>1],len=dt*(k===0?3.3:k===3?1.1:2.18)
     const p=hz(battle?m-12:m)
     note(hall,t,p*.995,len,battle?.068:.062,battle?'brass':'flute',p,.036,.61)
   }
   if(!battle)return
   if(k===0||k===4||k===5||rush&&k===7){
     note(score,t,154,.25,k%2?.10:.16,'sine',43)
     swish(score,t,620,140,.18,.22)
   }
   if(k%4===2)swish(score,t,2100,500,.24,.157)
   if(k%2||rush)swish(score,t,7200,4100,.1,.06)
 }
 let beat=0,next=0,scene='',lastSound,lastMusic
 function tick(){
   const t=now()
   const sound=!!prefs.sound&&!document.hidden,battle=mode==='battle'
   const playing=sound&&!!prefs.music&&mode!=='end'&&!(battle&&paused)
   if(lastSound!==sound){
     master.gain.setTargetAtTime(sound?1:0,t,.009);lastSound=sound
   }
   if(lastMusic!==playing){
     score.gain.setTargetAtTime(playing ? .77 : 0,t,.025);lastMusic=playing
   }
   const current=battle?'battle'+prefs.map:'lobby'
   if(current!==scene){scene=current;beat=0;next=t}
   if(!playing||(ac.state!=='running'&&!ac.startRendering))return
   const rush=battle&&state&&state.time<=45,dt=rush ? .196 : battle ? .231 : .325
   if(next<t)next=t
   while(next<t+.105){
    if(battle&&prefs.map&&beat%8===0){
     const id=prefs.map
     if(id===1||id===4)swish(hall,next,id===1?190:460,60,dt*7,.09)
     else bell(hall,next,id===2?86:81,.04)
    }
    bar(next,beat++,dt,battle,rush);next+=dt
   }
 }
 document.addEventListener('visibilitychange',tick)
 return {output,effects,note,tick,signal}
}
