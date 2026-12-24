// A full match using touch input only. Read the visible hand and board,
// choose a front line and cover it with ranged troops. Optional fast mode advances the normal game clock between taps.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
try{
 const p=await b.newPage({viewport:{width:420,height:820},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const wait=t=>p.waitForTimeout(t), tap=async(x,y)=>{await p.touchscreen.tap(x,y);await wait(150)}
 const shot=name=>p.screenshot({path:'reviews/twelve/match-'+name+'.png'})
 await p.goto('http://127.0.0.1:8083/?portrait=1')
 await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>4)
 await tap(204,637);await p.waitForFunction(()=>mode==='battle')
 await tap(126,695);await tap(126,695)
 assert.equal(await p.evaluate(()=>pick),-1)
 await tap(126,695);await tap(97,432)
 let moves=1,special=false
 while(true){
   const info=await p.evaluate(()=>{
     if(mode!=='battle')return null
     const hand=state.hands[0].slice(0,4),enemy=state.units.filter(u=>u.t&&u.y>330).sort((a,b)=>b.y-a.y)[0]
     const lane=enemy?enemy.l:0
     const tank=state.units.some(u=>!u.t&&u.l===lane&&u.hp>180)
     const order=tank?[6,2,1,0,4,8,3,7,5]:enemy?[8,4,7,0,3,1,2,6,5]:[8,5,3,7,4,0,6,2,1]
     const i=order.find(i=>hand.includes(i)&&(state.energy[0]>=deck[i][1]||!enemy&&!tank))
     return {slot:hand.indexOf(i),ok:i!==undefined&&deck[i][1]<=state.energy[0],lane,range:i!==undefined&&deck[i][4]>60,skill:state.fx.some(f=>f.kind==='skill')}
   })
   if(!info)break
   if(info.skill&&!special){special=true;await shot('skill')}
   if(info.ok){
     await tap(124+81*info.slot,690);await tap(info.lane?323:97,info.range?477:406)
     if(++moves===5)await shot('mid')
   }
   if(process.argv.includes("--fast"))await p.evaluate(()=>{for(let j=0;j<6;j++)update(.2)})
   await wait(260)
 }
 await wait(500);await shot('result')
 const result=await p.evaluate(()=>({result:state.result,frame:state.frame,moves:record.moves.length,towers:state.towers.map(t=>t.hp)}))
 console.log(result)
 assert(result.moves>1)
 assert.deepEqual(errors,[])
}finally{await b.close()}
})()
