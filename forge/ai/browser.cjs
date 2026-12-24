// Start server.cjs first. Run from forge with Playwright and Chrome.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 const results=[]
 try{
  for(const portal of [false,true]){
   const p=await browser.newPage({viewport:{width:412,height:850},hasTouch:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.clock.install({time:new Date('2026-12-21T00:00:00Z')})
   await p.clock.pauseAt(new Date('2026-12-21T00:00:01Z'))
   // Same scenery and seed, with and without the crossing rule.
   await p.addInitScript(variant=>localStorage.setItem('runebridge:forge:v1',JSON.stringify({difficulty:2,map:4,variant})),portal)
   await p.goto('http://127.0.0.1:'+(process.env.PORT||8084)+'/')
   await p.waitForFunction(()=>document.querySelector('#loading').hidden,null,{polling:80,timeout:20000})
   await p.evaluate(()=>{
    const rand=Math.random
    Math.random=()=>91/4294967296
    try{document.querySelector('#play').click()}finally{Math.random=rand}
   })
   await p.clock.fastForward(100)
   await p.touchscreen.tap(104,443)
   for(let n=0;n<68;n++)await p.clock.fastForward(200)
   const live=await p.evaluate(()=>{
    document.querySelector('#pause').click()
    const snapshot=JSON.stringify(state)
    document.querySelector('#exitBattle').click()
    return {snapshot,film:JSON.parse(localStorage.getItem('runebridge:last:v2'))}
   })
   const f=live.film
   assert.equal(f.seed,91)
   assert.equal(f.variant,portal?4:null)
   assert.equal(f.difficulty,2)
   assert.ok(f.frames>150)
   const result=await p.evaluate(async f=>{
    const {opponent,modelId}=await import('./ai/opponent.js')
    const s=Rune.create(f.seed,f.difficulty,[f.deck],f.controller)
    if(f.variant!=null)s.variant=f.variant
    const ai=opponent(Rune.deck,f.seed,f.difficulty)
    const moves=[]
    for(let frame=0;frame<f.frames;frame++){
     const cmd=ai(s,1)
     if(cmd)moves.push({...cmd,frame})
     Rune.step(s,f.actions.filter(c=>c.frame===frame))
    }
    return {modelId,moves,end:JSON.stringify(s)}
   },f)
   assert.equal(f.controller,result.modelId)
   assert.ok(result.moves.length>0)
   assert.deepEqual(result.moves,f.actions.filter(a=>a.t===1))
   assert.ok(result.end===live.snapshot,'simulation diverged')
   await p.evaluate(()=>{document.querySelector('#choose').click();document.querySelector('#watch').click()})
   for(let n=0;n<100&&!(await p.evaluate(()=>paused));n++)await p.clock.fastForward(200)
   assert.ok(await p.evaluate(live=>paused&&JSON.stringify(state)===live,live.snapshot),'replay diverged')
   assert.deepEqual(errors,[])
   results.push({portal,seed:f.seed,model:f.controller,frames:f.frames,moves:result.moves,replayMatched:true})
   await p.close()
  }
  console.log('PASS live decisions and replay',results)
  fs.writeFileSync('reviews/ai/browser.json',JSON.stringify(results,null,2)+'\n')
 }finally{await browser.close()}
})()
