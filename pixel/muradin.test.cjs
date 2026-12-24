const {chromium}=require('playwright'), assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
 try{
 const p=await b.newPage({viewport:{width:420,height:820},hasTouch:true})
 p.setDefaultTimeout(9000)
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 await p.goto('http://127.0.0.1:8083/?portrait=1')
 const ready=()=>p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>4)
 const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await p.waitForTimeout(190)}
 await ready()
 // Simulate saved 0.7 preferences and ensure the starter migration is one-time.
 await p.evaluate(()=>{delete prefs.rosterVersion;prefs.order=[3,1,0,2,4,6,5,7];prefs.xp=[0,0,0,23,0,0,0,0];save('prefs',prefs)})
 await p.reload();await ready()
 assert.deepEqual(await p.evaluate(()=>[prefs.order[0],prefs.xp[3],prefs.xp[8]]),[8,23,0])
 await tap(52,779)
 await p.screenshot({path:'muradin-deck.png'})
 await tap(60,699);await tap(68,458)
 await p.reload();await ready()
 assert.equal(await p.evaluate(()=>prefs.order[0]),3)
 await tap(52,779);await tap(60,699);await tap(65,458)
 await tap(212,766);await p.reload();await ready()
 assert.equal(await p.evaluate(()=>prefs.order[0]),8)
 await tap(208,633)
 await p.setViewportSize({width:420,height:747})
 await p.waitForFunction(()=>mode==='battle'&&state.hands[0][0]===8)
 await p.evaluate(()=>{
 window.murFrames=new Set()
 const original=c.drawImage
 c.drawImage=function(img,...args){
 if(img===images['Muradin-steps'])murFrames.add(args[0]+','+args[1])
 return original.call(this,img,...args)
 }
 })
 await tap(125,660);await tap(97,435)
 await p.waitForFunction(()=>state.units.some(a=>a.t===0&&a.i===8&&a.walk>7))
 assert(await p.evaluate(()=>state.energy[0]<2&&state.hands[0][7]===8))
 await p.screenshot({path:'muradin-battle.png'})
 await p.evaluate(()=>{for(let j=0;j<107;j++)drawRig(8,210,400,50,0,"walk",j/107,0)})
 assert.equal(await p.evaluate(()=>murFrames.size),16)
 console.log('PASS 16 walk frames, deck migration, swap, persistence, cost, summon, rotation')
 await p.evaluate(()=>{while(mode==='battle')update(.25)})
 assert(await p.evaluate(()=>prefs.xp[8]===1&&historyLog[0].order[0]===8))
 await p.goto('file://'+process.cwd()+'/RuneBridge.html')
 await ready()
 await p.evaluate(()=>start())
 await tap(125,660);await tap(97,418)
 await p.waitForFunction(()=>state.units.some(u=>u.i===8&&u.walk>1))
 assert.deepEqual(errors,[])
 console.log('PASS mastery, recorded order, offline HTML deployment')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
