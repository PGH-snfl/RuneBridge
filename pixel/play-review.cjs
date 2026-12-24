const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
try{
const p=await b.newPage({viewport:{width:420,height:820},hasTouch:true})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const wait=t=>p.waitForTimeout(t),snap=async name=>{await wait(300);await p.screenshot({path:'reviews/balance/'+process.argv[2]+'-'+name+'.png'})}
await p.goto('http://127.0.0.1:8083/?portrait=1')
await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>4)
const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await wait(190)}
await snap('home');await tap(204,637);await p.waitForFunction(()=>mode==='battle')
await tap(126,695);await snap('select');await tap(110,210)
assert.equal(await p.evaluate(()=>state.units.filter(u=>!u.t).length),0)
await tap(97,432);await wait(2900);await snap('fight')
assert.equal(await p.evaluate(()=>record.moves[0].i),8)
await tap(204,690);await tap(95,464)
await wait(2900);await snap('push')
await tap(315,53);assert(await p.evaluate(()=>paused))
assert.deepEqual(errors,[])
console.log('OK',await p.evaluate(()=>[state.frame,record.moves]))
}finally{await b.close()}
})()
