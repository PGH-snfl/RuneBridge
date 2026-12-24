// Browser smoke matches. Only the game clock is fast-forwarded between taps.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
 const out='reviews/v11/'
 try{
 const results=[]
 for(const level of [1,2]){
 const p=await b.newPage({viewport:{width:420,height:820},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const wait=t=>p.waitForTimeout(t)
 const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await wait(105)}
 const shot=name=>p.screenshot({path:out+name+level+'.png'})
 await p.goto('http://127.0.0.1:8083/?portrait=1')
 await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>4)
 assert.equal(await p.evaluate(()=>JSON.stringify(deck)),JSON.stringify(require('./sim').deck))
 await tap(52,779)
 await wait(230)
 await shot('deck')
 if(level===2){
  // Bench cards change order after each swap. Select by hero id.
  for(const [slot,id] of [9,10,11,3].entries()){
    const idx=await p.evaluate(id=>deck.map((_,j)=>j).filter(j=>!prefs.order.includes(j)).indexOf(id),id)
    assert(idx>=0)
    await tap(65+idx*96,701)
    await tap(65+slot*96,454)
  }
  assert.deepEqual(await p.evaluate(()=>prefs.order.slice(0,4)),[9,10,11,3])
  await shot('reserve')
 }
 await tap(208,775);await tap(158+96*level,566);await tap(204,637)
 await p.waitForFunction(()=>mode==='battle')
 const start=await p.evaluate(()=>[state.difficulty,record.rules])
 assert.deepEqual(start,[level,11])
 await tap(125,695);await tap(97,432)
 let n=0
 while(await p.evaluate(()=>mode==='battle')){
   const play=await p.evaluate(()=>{
     const hand=state.hands[0].slice(0,4)
     const danger=state.units.filter(u=>u.t&&u.y>340).sort((a,b)=>b.y-a.y)[0]
     const lane=danger?.l??(state.towers[3].hp===0?0:state.towers[4].hp<state.towers[3].hp?1:0)
     const cover=state.units.some(u=>!u.t&&u.l===lane&&u.hp>165)
     const priority=cover?[10,6,1,2,4,0,7,9,8,11,3,5]:danger?[8,9,4,11,7,3,0,2,1,10,6,5]:[5,8,11,3,9,7,4,0,2,1,6,10]
     const i=priority.find(i=>hand.includes(i)&&(!danger&&!cover||deck[i][1]<=state.energy[0]))
     if(i==null||deck[i][1]>state.energy[0])return null
     return [hand.indexOf(i),lane,deck[i][4]>60]
   })
   if(play){
     await tap(124+81*play[0],690)
     await tap(play[1]?323:97,play[2]?475:405)
   }
   await p.evaluate(()=>{for(let j=0;j<5;j++)update(.2)})
   await wait(55)
   if(++n===9)await shot('combat')
   assert(n<185)
 }
 await wait(300);await shot('result')
 const summary=await p.evaluate(()=>{
   const saved=JSON.stringify(state),log=historyLog[0]
   start(log)
   while(mode==='battle')update(.2)
   return {log,remaining:state.towers.map(u=>u.hp),identical:JSON.stringify(state)===saved}
 })
 assert(summary.identical&&summary.log.moves.length>1)
 assert.deepEqual(errors,[])
 results.push(summary)
 console.log(level,summary.log.result,summary.log.moves.length,summary.remaining)
 await p.close()
 }
 fs.writeFileSync(out+'browser.json',JSON.stringify(results,null,2))
 }finally{await b.close()}
})()
