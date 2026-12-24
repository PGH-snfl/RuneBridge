// Visual regression checkpoints from an unmodified seeded simulation.
// Advance the simulation directly, leaving the renderer on the game clock.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1360,height:840}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(!r.ok())errors.push(r.url())})
  await page.goto('http://127.0.0.1:8084/')
  await page.click('#play')
  const shot=async name=>{
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   await page.screenshot({path:'reviews/'+name+'.png'})
  }
  const destroyed=await page.evaluate(()=>{
   state=Rune.create(1,1,[[11,10,9,6,0,3,4,1]])
   while(state.frame<1800&&state.towers.every(b=>b.hp))Rune.step(state)
   for(let i=0;i<7;i++)Rune.step(state)
   return state.towers.some(b=>!b.hp)&&state.fx.some(f=>f.kind==='death'&&f.i===-1)
  })
  assert.ok(destroyed)
  await shot('shatter')
  assert.equal(await page.textContent('#red'),'1')
  const lanes=await page.evaluate(()=>state.runes)
  for(let i=0;i<2;i++)assert.equal((await page.textContent('#lane'+i))==='활성',lanes[i])
  await page.evaluate(()=>{for(let i=0;i<26;i++)Rune.step(state)})
  await shot('ruins')
  await page.click('#camera');await shot('overhead')
  await page.click('#camera');await shot('angle')
  assert.deepEqual(errors,[])
  console.log('PASS tower destruction, score, rune states, camera views')
 }finally{await browser.close()}
})()
