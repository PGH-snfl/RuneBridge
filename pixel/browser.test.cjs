const {chromium}=require('playwright'), assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
try{
const opts={viewport:{width:420,height:820},hasTouch:true}
const url='http://127.0.0.1:8083/'
const errors=[]
async function open(path=url){
 const p=await b.newPage(opts)
 p.setDefaultTimeout(5500)
 p.on('pageerror',e=>{errors.push(e);console.error(e.message)})
 await p.goto(path);await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>4)
 return p
}
let p=await open(),tap=async(x,y)=>{await p.touchscreen.tap(x,y);await p.waitForTimeout(130)}
await p.screenshot({path:'preview.png'})
for (const [x,y,screen] of [[155,449,'deck'],[265,783,'log'],[366,784,'guide'],[382,32,'settings']]){
 await tap(x,y);assert.equal(await p.evaluate(()=>mode),screen)
 await tap(35,36);assert.equal(await p.evaluate(()=>mode),'home')
}
await tap(50,777);await tap(64,469);await p.screenshot({path:'deck.png'});await tap(64,469);await tap(162,467);for(let d=1;d<=8;d++){await tap(375,153);assert.equal(await p.evaluate(()=>viewDir),d%8)};for(let action=1;action<=11;action++){await tap(214,157);assert.equal(await p.evaluate(()=>motionIndex),action%11)}
await tap(64,469)
await tap(216,764);await tap(204,624);await p.screenshot({path:'arena.png'})
await p.mouse.move(286,694);await p.mouse.down();await p.mouse.move(100,403,{steps:8});await p.screenshot({path:'deploy.png'});await p.mouse.up()
await p.waitForFunction(()=>state?.units.length===2)
await tap(120,693);assert.equal(await p.evaluate(()=>pick),0);await tap(99,435)
await tap(371,695);assert(await p.evaluate(()=>pick===-1 && toast.includes('부족')))
await p.waitForTimeout(2150);await p.screenshot({path:'battle.png'})
await tap(317,56);assert(await p.evaluate(()=>paused));await tap(204,464)
assert.equal(true,await p.evaluate(()=>{while(mode==='battle')update(.22);let a=JSON.stringify(state);start(historyLog[0]);while(mode==='battle')update(.22);return a===JSON.stringify(state)}))
await p.waitForTimeout(400);await p.screenshot({path:'result.png'})
await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.context().setOffline(true);await p.reload();await p.waitForFunction(()=>buttons.length>4);await p.context().setOffline(false)
const q=await open();await tap(260,711);await q.touchscreen.tap(260,711)
for(const tab of [p,q]){await tab.waitForFunction(()=>mode==='battle');await tab.touchscreen.tap(120,692);await tab.touchscreen.tap(95,435)}
await p.waitForFunction(()=>state.units.length>=2)
console.log('pvp',await p.evaluate(()=>state.units.map(a=>[a.t,a.x,a.y])))
await q.close();await p.waitForFunction(()=>mode==='end')
// Synthetic losing and tied snapshots with no private opponent hand.
await p.evaluate(()=>{state.units=[];state.forfeit=false;state.result=1-me;draw();state.result=2;draw()})
const offline=await open('file://'+process.cwd()+'/RuneBridge.html')
console.log('offline',await offline.title())
assert.equal(errors.length,0)
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
