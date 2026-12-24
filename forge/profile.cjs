// This measures the browser actually used, not a simulated real-time clock.
const {chromium}=require('playwright'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:412,height:850},hasTouch:true})
  await p.goto('http://127.0.0.1:8084/')
  await p.click('#play')
  await p.touchscreen.tap(105,446)
  await p.waitForFunction(()=>state.frame>30)
  const report=await p.evaluate(async()=>{
   const gl=document.getElementById('world').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   const frames=[],begin=performance.now()
   let last=begin,units=0
   do{
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const now=performance.now()
    frames.push(now-last);last=now;units=Math.max(units,state.units.length)
   }while(last-begin<6000)
   frames.sort((a,b)=>a-b)
   return {browser:navigator.userAgent,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
    resolution:[gl.drawingBufferWidth,gl.drawingBufferHeight],maxUnits:units,frames:frames.length,
    fps:+(frames.length*1000/(last-begin)).toFixed(1),p95ms:Math.round(frames[Math.floor(frames.length*.95)])}
  })
  console.log(report)
  fs.writeFileSync('reviews/profile.json',JSON.stringify(report,null,2))
 }finally{await browser.close()}
})()
