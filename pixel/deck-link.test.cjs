const {chromium}=require('playwright'), assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
try{
 for(const custom of [false,true]){
 const p=await b.newPage({viewport:{width:420,height:820},hasTouch:true})
 if(custom)await p.addInitScript(()=>{if(!localStorage.rb2prefs)localStorage.rb2prefs=JSON.stringify({order:[1,3,0,2,4,6,5,7],quality:1,level:1,xp:[0,10]})})
 await p.goto('http://127.0.0.1:8083/Muradin.html?portrait=1')
 await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>=10&&mode==='deck'&&hero===8)
 await p.waitForTimeout(280)
 await p.screenshot({path:custom?'custom-muradin.png':'default-muradin.png'})
 if(custom){
 assert.equal(await p.evaluate(()=>prefs.order[0]),1)
 await p.touchscreen.tap(349,33)
 await p.reload();await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>=10)
 assert.deepEqual(await p.evaluate(()=>[prefs.order,prefs.xp[1]]),[[8,3,0,2,4,6,5,7],10])
 }
 await p.touchscreen.tap(206,776);await p.waitForFunction(()=>mode==='home'&&buttons.length>4)
 await p.touchscreen.tap(204,637);await p.waitForFunction(()=>mode==='battle'&&state.hands[0][0]===8)
 await p.touchscreen.tap(126,695);await p.touchscreen.tap(97,432)
 await p.waitForFunction(()=>state.units.some(u=>u.i===8&&u.t===0))
 console.log('summon OK',custom?'custom':'starter')
 await p.close()
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
