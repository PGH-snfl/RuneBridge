const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const errors=[],p=await browser.newPage({viewport:{width:412,height:850},hasTouch:true})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
  const click=s=>p.click(s),shot=async name=>{
   await p.waitForTimeout(400);await p.screenshot({path:'reviews/'+name+'.png'})
  }
  await p.addInitScript(()=>localStorage.setItem('runebridge:forge:v1',JSON.stringify({model:0})))
  await p.goto('http://127.0.0.1:8084/')
  await click('#lineup')
  const a=await p.locator('[data-unit="8"]').boundingBox(),b=await p.locator('[data-unit="11"]').boundingBox()
  await p.mouse.move(a.x+15,a.y+15);await p.mouse.down()
  await p.mouse.move(b.x+24,b.y+24,{steps:9});await p.mouse.up()
  assert.equal(await p.locator('#activeSlots .slot').first().getAttribute('data-unit'),'8')
  await click('#doneDeck')
  for(let id=1;id<=4;id++){
   await click('#choose')
   await click('#places button:nth-child('+(id+1)+')')
   await click('#kinds button:nth-child('+[0,2,3,2,1][id]+')')
   if(id===1){await click('#variant');await shot('modes')}
   if(id===3)await click('#variant')
   await click('#ready');await click('#play')
   await shot('field-'+id)
   assert.equal(await p.evaluate(()=>state.variant??null),id===1?id:null)
   await p.touchscreen.tap(105,446)
   await p.waitForFunction(()=>state.units.some(a=>a.i===8&&!a.t))
   assert.equal(await p.evaluate(()=>state.difficulty),[0,-1,0,-1,1][id])
   await p.waitForFunction(()=>state.frame>45)
   await click('#pause');await click('#exitBattle')
  }
  await click('#choose');await click('#watch')
  await p.waitForFunction(()=>paused&&state.frame>45)
  const actual=await p.evaluate(()=>{
   const f=JSON.parse(localStorage.getItem('runebridge:last:v2')),s=Rune.create(f.seed,f.difficulty,[f.deck],f.controller)
   for(let j=0;j<f.frames;j++)Rune.step(s,f.actions.filter(c=>c.frame===j))
   return f.version===Rune.version&&JSON.stringify(s)===JSON.stringify(state)
  })
  assert.ok(actual)
  await click('#exitBattle')
  // Unversioned saves predate individual weapon timings.
  await p.evaluate(()=>{
   const k='runebridge:last:v2',f=JSON.parse(localStorage.getItem(k))
   delete f.version;delete f.controller;f.actions=f.actions.filter(c=>c.t===0);f.frames=205;localStorage.setItem(k,JSON.stringify(f))
  })
  await click('#choose');await click('#watch')
  await p.waitForFunction(()=>paused&&state.frame===205)
  assert.ok(await p.evaluate(()=>{
   const f=JSON.parse(localStorage.getItem('runebridge:last:v2')),old=Rune.v11
   const s=old.create(f.seed,f.difficulty,[f.deck])
   if(f.variant!=null)s.variant=f.variant
   for(let j=0;j<f.frames;j++)old.step(s,f.actions.filter(c=>c.frame===j))
   return JSON.stringify(s)===JSON.stringify(state)
  }))
  await click('#exitBattle');await click('[data-tab=settings]')
  assert.equal(await p.locator('#model').count(),0);await click('#settingsDone')
  await click('#library');await shot('classic')
  for(let n=1;n<=6;n++){
   const id='#moves button:nth-child('+n+')'
   await click(id);assert.equal(await p.getAttribute(id,'aria-pressed'),'true')
   if(n===3)assert.match(await p.innerText('#heroSkill'),/^기본 공격/)
   if(n===4)assert.ok(await p.evaluate(()=>Rune.skills.some(s=>s[0]===document.querySelector('#heroSkill').textContent)))
  }
  await click('#heroDesc');assert.ok(await p.isVisible('#heroData'))
  await click('#closeBook')
  assert.deepEqual(errors,[])
  console.log('PASS drag, maps, practice, training, AI replay equality, classic gallery')
 }finally{await browser.close()}
})()
