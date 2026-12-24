const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1360,height:840},hasTouch:true}),errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await p.goto('http://127.0.0.1:8084/')
 await p.click('#play')
 await p.waitForFunction(()=>document.querySelector('#loading').hidden)
 const shot=async name=>{await p.waitForTimeout(480);await p.screenshot({path:'reviews/'+name+'.png'})}
 await p.click('#book')
 await shot('gallery')
 await p.setViewportSize({width:412,height:850})
 await p.getByRole('button',{name:'무라딘',exact:true}).click()
 await shot('muradin')
 await p.click('#moves button:nth-child(2)')
 await p.waitForTimeout(1000)
 await p.click('#nextDir')
 await p.click('#lead')
 assert.equal(await p.locator('.card').first().getAttribute('data-hero'),'8')
 await p.touchscreen.tap(105,467)
 await p.waitForFunction(()=>state.units.some(a=>a.i===8&&!a.t))
 await shot('hammer')
 assert.deepEqual(errors,[]);console.log('gallery PASS')
 }finally{await b.close()}
})()
