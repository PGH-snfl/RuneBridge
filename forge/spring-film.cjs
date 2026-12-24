// Capture real battle frames on a fixed clock for reproducible offline review.
const {chromium}=require('playwright'),fs=require('fs'),{spawnSync}=require('node:child_process')
;(async()=>{
 const folder=fs.mkdtempSync('/tmp/rb-spring-')
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:412,height:850},hasTouch:true})
 p.on('pageerror',e=>console.log(e.message))
 await p.clock.install({time:new Date('2026-12-21T00:00:00Z')})
 await p.clock.pauseAt(new Date('2026-12-21T00:00:01Z'))
 await p.goto('http://127.0.0.1:8084/')
 await p.waitForFunction(()=>document.querySelector('#loading').hidden,null,{polling:80})
 await p.evaluate(()=>document.querySelector('#play').click())
 await p.clock.fastForward(100)
 await p.evaluate(()=>document.fonts.ready)
 const cdp=await p.context().newCDPSession(p)
 for(let j=0;j<108;j++){
  if(j===6)await p.touchscreen.tap(104,443)
  if(j===65){
   const target=await p.locator('.card').last().boundingBox()
   await p.touchscreen.tap(target.x+22,target.y+29);await p.touchscreen.tap(104,476)
  }
  await p.clock.fastForward(j%2?55:56)
  const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:93})
  fs.writeFileSync(folder+'/'+j+'.jpg',Buffer.from(data,'base64'))
  if(j===10&&!(await p.evaluate(()=>state.frame>0)))throw Error("deployment failed")
  if(j%30===0)console.log(j,await p.evaluate(()=>[state.frame,state.units.length]))
 }
 const result=spawnSync('ffmpeg',['-loglevel','error','-y','-framerate','18','-i',folder+'/%d.jpg','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart','reviews/spring.mp4'])
 if(result.status)throw Error(String(result.stderr))
 }finally{await b.close()}
})()
