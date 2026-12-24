// Desktop Chrome performance sample. A 390 × 844 viewport is not a phone GPU.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
 try{
 const p=await browser.newPage({hasTouch:true,deviceScaleFactor:2,viewport:{width:390,height:844}})
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 await p.goto('http://127.0.0.1:8082/')
 await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>4)
 for(const [width,height] of [[320,568],[360,740],[412,915],[430,932],[390,844]]){
 await p.setViewportSize({width,height})
 const r=await p.locator('canvas').boundingBox()
 assert(r.x>=-.5&&r.y>=-.5&&r.width+r.x<=width+.5&&r.height+r.y<=height+.5)
 const tap=async(x,y)=>p.touchscreen.tap(r.x+r.width*x/420,r.y+r.height*y/820)
 await tap(377,32);await p.waitForFunction(()=>mode==='settings'&&buttons.length>=5)
 await tap(36,34);await p.waitForFunction(()=>mode==='home'&&buttons.length>=5)
 }
 const stats=await p.evaluate(async()=>{
 prefs.level=2;start()
 const next=()=>new Promise(requestAnimationFrame)
 // Start from normal resources. Use real deploy commands and the regular AI.
 placeCard()
 function placeCard(){
 const slot=state.hands[0].slice(0,4).findIndex(id=>deck[id][1]<=state.energy[0])
 if(slot>=0&&!queue.length){pick=slot;place(state.frame%2?98:320,416)}
 }
 const results=[]
 for(const quality of [1,0]){
 prefs.quality=quality
 const periods=[]
 let peak=0,begin=performance.now(),previousPaint=0
 while(performance.now()-begin<6500){
 await next()
 if(state.frame%4===0)placeCard()
 peak=Math.max(peak,state.units.length)
 if(lastPaint===previousPaint)continue
 if(previousPaint&&performance.now()-begin>500)periods.push(lastPaint-previousPaint)
 previousPaint=lastPaint
 }
 const ms=periods.reduce((a,b)=>a+b,0)
 periods.sort((a,b)=>a-b)
 results.push({quality,peak,samples:periods.length,fps:+(periods.length*1000/ms).toFixed(2),p95ms:+periods[Math.floor(periods.length*.95)].toFixed(2)})
 }
 return results
 })
 console.log(browser.version(),stats)
 assert.equal(errors.length,0)
 assert(stats.every(s=>s.peak>0&&s.samples>60))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
