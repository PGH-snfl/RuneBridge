// Capture the six real gallery animations on a deterministic clock.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:700,height:850}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.install({time:new Date('2026-12-21T00:00:00Z')})
  await p.clock.pauseAt(new Date('2026-12-21T00:00:01Z'))
  await p.goto('http://127.0.0.1:8084/')
  await p.waitForFunction(()=>document.querySelector('#loading').hidden,null,{polling:80})
  await p.evaluate(async()=>{
   document.querySelector('#library').click()
   await document.fonts.ready
   const out=document.createElement('canvas')
   out.width=1460;out.height=2720
   const c=out.getContext('2d')
   c.fillStyle='#0b1130';c.fillRect(0,0,out.width,out.height)
   c.font='24px Rune';c.textAlign='center';c.fillStyle='#ccf0ff'
   document.querySelectorAll('#moves button').forEach((btn,j)=>c.fillText(btn.textContent,240+j*220,50))
   window.sample=(i,j)=>{
    c.drawImage(document.querySelector('#display'),130+j*220,70+i*220,220,220)
    if(!j)c.fillText(document.querySelector('#heroName').textContent,68,183+i*220)
   }
   window.finish=()=>out.toDataURL().split(',')[1]
  })
  for(let i=0;i<12;i++){
   await p.evaluate(i=>document.querySelectorAll('#roster button')[i].click(),i)
   for(const [j,t] of [360,442,616,780,121,710].entries()){
    await p.evaluate(j=>document.querySelectorAll('#moves button')[j].click(),j)
    const t0=j===2?await p.evaluate(i=>Math.round(120+1000*(Rune.basic[i].prepare+1.25)/18),i):t
    await p.clock.fastForward(t0)
    await p.evaluate(([i,j])=>window.sample(i,j),[i,j])
   }
  }
  fs.writeFileSync('reviews/actions.png',Buffer.from(await p.evaluate(()=>window.finish()),'base64'))
  assert.deepEqual(errors,[])
  console.log('PASS 12 heroes x 6 gallery animations')
 }finally{await b.close()}
})()
