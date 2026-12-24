// Original synthesized voices. Schedule notes on the audio clock.
let context,beat=0,nextNote=0
function unlock(){
 if(!window.AudioContext)return
 context??=new AudioContext()
 if(context.state==='suspended')context.resume().catch(()=>{})
}
function tone(freq,len=.12,shape='triangle',volume=.07,to=freq,delay=0){
 if(!context||!prefs.sound||document.hidden)return
 const t=context.currentTime+delay,o=context.createOscillator(),g=context.createGain()
 o.type=shape;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(to,t+len)
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(g).connect(context.destination);o.start(t);o.stop(t+len+.01)
}
function playFx(f){
 let p=[660,220,880,330,440,110,990,554][f.i]||140
 if(f.kind==='impact')tone(p,.12,'triangle',.12,p/4)
 if(f.kind==='death')tone(135,.35,'sawtooth',.045,39)
 if(f.kind==='spawn'||f.kind==='rune')tone(430,.25,'sine',.09,920)
 if(f.kind==='skill')for(let j=0;j<4;j++)tone(p*2**(j/4),.29,'square',.038,p*2,j*.055)
}
function music(){
 if(!context||!prefs.music||!prefs.sound||document.hidden||context.currentTime<nextNote)return
 let active=mode==='battle',dt=active?.195:.29
 nextNote=context.currentTime+dt
 const root=(active?[146.83,116.54,130.81,110]:[174.61,130.81,146.83,116.54])[beat>>3&3]
 let n=root*[2,3,4,3,5,4,3,4][beat%8]
 if(beat%4===0)tone(root,.7,'triangle',.052)
 tone(n,.32,'sine',.036)
 if(active&&beat%2===0)tone(120,.13,'sine',.06,35)
 beat++
}
