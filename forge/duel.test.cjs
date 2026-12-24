// Two independent browser profiles, isolated loopback port and temporary standings.
const {chromium}=require('playwright'),{spawn}=require('node:child_process')
const fs=require('node:fs'),assert=require('node:assert/strict')
const db=fs.mkdtempSync('/tmp/duel-')+'/standings.json'
const server=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'18084',RUNE_DB:db},stdio:'inherit'})
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const errors=[]
  async function profile(name){
   const p=await browser.newPage({viewport:{width:412,height:850},hasTouch:true})
   p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
   await p.goto('http://127.0.0.1:18084/')
   await p.click('#choose')
   await p.click('#kinds button:last-child')
   await p.fill('#nick',name);await p.click('#identity button')
   await p.waitForFunction(name=>document.querySelector('#account').textContent.includes(name),name)
   await p.click('#ready');await p.click('#play')
   return p
  }
  const a=await profile('여명'),b=await profile('황혼')
  for(const p of [a,b])await p.waitForFunction(()=>mode==='battle'&&state.difficulty===-1)
  await Promise.all([a,b].map(p=>p.touchscreen.tap(105,456)))
  for(const p of [a,b]){
   await p.waitForFunction(()=>state.units.length>=2)
   assert.ok(await p.evaluate(()=>state.units.some(u=>!u.t&&u.x<210)&&state.units.some(u=>u.t&&u.x>210)&&!state.hands[1].length))
  }
  await b.screenshot({path:'reviews/duel.png'})
  await b.click('#pause');await b.click('#exitBattle')
  await a.waitForFunction(()=>mode==='end')
  assert.equal(await a.evaluate(()=>state.result),0)
  assert.deepEqual(JSON.parse(fs.readFileSync(db)).map(([,v])=>v.rating),[1012,988])
  await a.waitForTimeout(650);await a.screenshot({path:'reviews/victory.png'})
  await a.click('#exitBattle');await a.click('#choose')
  await a.waitForFunction(()=>document.querySelectorAll('#ranks li').length===2)
  await a.screenshot({path:'reviews/ranks.png'})
  assert.deepEqual(errors,[])
  console.log('PASS two clients, mirrored deployments, hidden hands, forfeit and profile scores')
 }finally{await browser.close();server.kill()}
})().catch(e=>{server.kill();console.error(e);process.exitCode=1})
