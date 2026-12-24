// Capture real battle frames on a fixed clock for reproducible offline review.
const {chromium}=require('playwright'),fs=require('fs'),{spawnSync}=require('node:child_process')
;(async()=>{
 const folder=fs.mkdtempSync('/tmp/rb-rift-')
 const hammer=process.argv.includes('--hammer')
 const learned=process.argv.includes('--learned')
 const name=learned?'ai/match':hammer?'muradin':'rift'
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:412,height:850},hasTouch:true})
 p.on('pageerror',e=>console.log(e.message))
 await p.clock.install({time:new Date('2026-12-21T00:00:00Z')})
 await p.clock.pauseAt(new Date('2026-12-21T00:00:01Z'))
 if(learned)await p.addInitScript(()=>localStorage.setItem('runebridge:forge:v1',JSON.stringify({difficulty:2})))
 await p.goto('http://127.0.0.1:8084/')
 await p.waitForFunction(()=>document.querySelector('#loading').hidden,null,{polling:80})
 await p.evaluate(learned=>{
  const random=Math.random
  if(learned)Math.random=()=>91/4294967296
  try{document.querySelector('#play').click()}finally{Math.random=random}
 },learned)
 if(hammer)await p.evaluate(()=>{
  document.querySelector('#book').click()
  document.querySelectorAll('#roster button')[8].click()
  // Fix the initial shuffle for a reproducible encounter on the bridge.
  const create=Rune.create
  Rune.create=(_, ...args)=>create(4,...args)
  try{document.querySelector('#lead').click()}finally{Rune.create=create}
 })
 await p.clock.fastForward(100)
 await p.evaluate(()=>document.fonts.ready)
 const cdp=await p.context().newCDPSession(p)
 // Schedule the actual music and sound effects on the same 18 Hz
 // presentation timeline as the captured frames, regardless of GPU speed.
 await p.evaluate(duration=>{
  window.mixTime=0
  window.offline=new OfflineAudioContext(2,48000*duration,48000)
  prefs.sound=true;prefs.music=true
  audioMix=createOrchestra(window.offline,()=>window.mixTime)
  window.unlock=()=>{}
  document.querySelector('#mute').style.display='none'
 },hammer||learned?12:6)
 let release=-1
 for(let j=0;j<(hammer||learned?216:108);j++){
  await p.evaluate(j=>window.mixTime=j/18,j)
  if(j===6)await p.touchscreen.tap(104,443)
  if(j===(hammer?134:65)){
   const target=await p.locator('.card').last().boundingBox()
   await p.touchscreen.tap(target.x+22,target.y+29);await p.touchscreen.tap(104,476)
  }
  await p.clock.fastForward(j%2?55:56)
  const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:93})
  fs.writeFileSync(folder+'/'+j+'.jpg',Buffer.from(data,'base64'))
  if(learned&&j===165)await p.screenshot({path:"reviews/ai/match.png"})
  if(hammer&&release<0&&await p.evaluate(()=>state.units.some(u=>u.i===8&&!u.t&&u.pose===5&&u.recover>0))){
   release=j
   console.log('Muradin skill at',j/18,'s')
  }
  if(hammer&&release>=0&&j===release+1)await p.screenshot({path:'reviews/hammer-strike.png'})
  if(j===10&&!(await p.evaluate(()=>state.frame>0)))throw Error("deployment failed")
  if(j%30===0)console.log(j,await p.evaluate(()=>[state.frame,state.units.map(u=>[u.i,u.hits,u.pose])]))
 }
 if(hammer&&release<0)throw Error('No Muradin ultimate in this match')
 if(learned&&!await p.evaluate(()=>state.controller&&state.difficulty===2&&state.units.some(a=>a.t===1)))throw Error('No learned opponent')
 const pcm=await p.evaluate(async()=>{
  const clip=await window.offline.startRendering(),samples=new Int16Array(clip.length*2)
  for(let ch=0;ch<2;ch++){
   const a=clip.getChannelData(ch)
   for(let j=0;j<a.length;j++)samples[j*2+ch]=Math.round(Math.max(-1,Math.min(1,a[j]))*32767)
  }
  const bytes=new Uint8Array(samples.buffer)
  let data=''
  for(let i=0;i<bytes.length;i+=16384)data+=String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(data)
 })
 fs.writeFileSync(folder+'/audio.raw',Buffer.from(pcm,'base64'))
 const result=spawnSync('ffmpeg',['-loglevel','error','-y','-framerate','18','-i',folder+'/%d.jpg','-f','s16le','-ar','48000','-ac','2','-i',folder+'/audio.raw','-c:a','aac','-b:a','160k','-af','afade=t=out:st='+(hammer||learned?11.7:5.7)+':d=0.3','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart','reviews/'+name+'.mp4'])
 if(result.status)throw Error(String(result.stderr))
 }finally{await b.close()}
})()
