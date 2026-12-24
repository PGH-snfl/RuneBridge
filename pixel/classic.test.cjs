// Visual coverage smoke test. This does not start a match or require a server.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
 try{
  const page=await browser.newPage()
  await page.setContent('<canvas width=160 height=160></canvas><script>let c=document.querySelector("canvas").getContext("2d",{willReadFrequently:true})</script>')
  await page.addScriptTag({path:require.resolve('./classic.js')})
  const stats=await page.evaluate(()=>{
   const actions='idle walk run spawn attack skill hit stun death victory'.split(' ')
   let frames=0,minPixels=Infinity,clipped=0,render=0
   for(let id=0;id<8;id++)for(let heading=0;heading<8;heading++)for(let act of actions)for(let t of [.2,.5,.8]){
    c.clearRect(0,0,160,160)
    const start=performance.now()
    drawClassic(id,80,95,48,heading,act,t,heading%2)
    render+=performance.now()-start
    const bytes=c.getImageData(0,0,160,160).data
    let n=0
    for(let i=3;i<bytes.length;i+=4)if(bytes[i]){
     n++
     const p=i>>2
     if(p<160||p>=25440||p%160===0||p%160===159)clipped++
    }
    frames++;minPixels=Math.min(minPixels,n)
   }
   return {frames,minPixels,clipped,msPerDraw:render/frames}
  })
  console.log(stats)
  assert.equal(stats.frames,1920)
  assert(stats.minPixels>250)
  assert.equal(stats.clipped,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
