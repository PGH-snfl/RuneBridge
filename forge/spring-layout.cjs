const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:8084/')
 await p.click('#play')
 await p.waitForFunction(()=>document.querySelector('#loading').hidden)
 for(const [width,height] of [[320,568],[360,740],[390,844],[412,850],[768,1024],[850,412],[1024,640],[1360,840]]){
  await p.setViewportSize({width,height})
  const checks=await p.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect()
   const clock=rect('#clock'),tools=rect('#tools'),dock=rect('#dock')
   return [clock.right<=tools.left,dock.bottom<=innerHeight,dock.left>=0,dock.right<=innerWidth,rect('.card').width>40]
  })
  console.log(width,checks)
  assert.ok(checks.every(Boolean))
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
