const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:8084/')
 await p.waitForFunction(()=>document.getElementById('loading').hidden)
 await p.evaluate(()=>document.fonts.ready)
 for(const [width,height] of [[320,568],[360,740],[390,844],[412,850],[768,1024],[850,412],[1024,640],[1360,840]]){
  await p.setViewportSize({width,height})
  for(const tab of ['home','deck','settings']){
   await p.click('[data-tab='+tab+']')
   await p.waitForTimeout(290)
   const info=await p.evaluate(t=>{
    const area=document.querySelector('.lobbyScroll'),nav=document.querySelector('nav').getBoundingClientRect()
    const page=document.querySelector('#'+t+'Page'),bottom=page.getBoundingClientRect().bottom
    const overflow=Array.from(page.querySelectorAll('button')).some(btn=>btn.getBoundingClientRect().right>innerWidth+1||btn.getBoundingClientRect().left<0)
    return [overflow,Math.round(bottom-nav.top),area.scrollHeight-area.clientHeight]
   },tab)
   assert.equal(info[0],false)
   if(tab==='home')assert.ok(info[1]<=1,JSON.stringify({width,height,info}))
   if(info[1]>1)assert.ok(info[2]>=info[1]-1)
  }
  console.log(width,height,'PASS')
 }
 }finally{await b.close()}
})()
