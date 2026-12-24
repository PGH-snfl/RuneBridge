const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1360,height:840},hasTouch:true})
 p.on('pageerror',e=>console.log('ERR',e.message))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,130))})
 await p.goto('http://127.0.0.1:8084/')
 await p.click('#play')
 await p.waitForFunction(()=>document.querySelector('#loading').hidden);const shot=async name=>{await p.waitForTimeout(850);await p.screenshot({path:'reviews/'+name+'.png'})}
 await shot('desktop')
 await p.setViewportSize({width:412,height:850});await shot('mobile')
 await p.touchscreen.tap(105,467);await shot('fight')
 console.log(await p.evaluate(()=>[state?.frame,state?.units?.map(u=>u.i)]))
 }finally{await b.close()}
})()
