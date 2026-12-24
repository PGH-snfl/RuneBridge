const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
 const out='reviews/twelve/'
 try{
 const p=await b.newPage({viewport:{width:420,height:820},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:8083/?portrait=1&deck=muradin')
 await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>10)
 const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await p.waitForTimeout(180)}
 await p.screenshot({path:out+'deck.png'})
 for(let i=9;i<12;i++){
   await tap(65+(i-8)*96,701)
   assert.equal(await p.evaluate(()=>hero),i)
   await tap(65+(i-8)*96,454)
 }
 assert.deepEqual(await p.evaluate(()=>prefs.order.slice(0,4)),[8,9,10,11])
 await p.reload()
 await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>10)
 await p.screenshot({path:out+'team.png'})
 await tap(208,775);await tap(204,636)
 for(let i=8;i<12;i++){
  await p.evaluate(()=>{while(state.energy[0]<deck[state.hands[0][0]][1]&&mode==='battle')update(.12)})
  await tap(124,690);await tap(97,432)
  await p.waitForFunction(id=>record.moves.some(m=>m.i===id),i)
 }
 await p.screenshot({path:out+'play.png'})
 console.log('PASS four deployments',await p.evaluate(()=>record.moves.map(m=>m.i)))
 await p.evaluate(()=>{
   paused=true
   const sheet=document.createElement('canvas')
   sheet.width=1200;sheet.height=1060
   const ctx=sheet.getContext('2d')
   window.poseSheet=(action,t,angle)=>{
     const saved=c;c=ctx
     rect(0,0,1200,1060,'#061328')
     txt('R U N E   B R I D G E',40,42,24,gold,0,'left')
     txt({walk:'이동',attack:'일반 공격',skill:'궁극기'}[action],1160,42,27,white,0,'right')
     for(let i=0;i<12;i++){
       const x=21+i%4*292,y=79+Math.floor(i/4)*322
       at(x,y)
       box(0,0,280,305,12,grad(0,300,'#294667','#101c32'),tones[i],2)
       c.drawImage(images.meadow,84,110,488,390,6,7,268,218)
       rect(6,7,268,218,grad(7,218,'#09162488','#061a2740','#081931ee'))
       oval(140,192,54,12,'#07112c9e')
       drawRig(i,140,193,133,angle,action,t,2)
       txt(deck[i][0],140,244,24,white,2)
       txt(skills[i][0],140,280,20,tones[i],1)
       end()
     }
     c=saved;return sheet.toDataURL('image/jpeg',.92).split(',')[1]
   }
 })
 for(const [action,t,heading,name] of [['walk',.15,4,'back'],['attack',.34,2,'wind'],['attack',.56,2,'hit'],['skill',.52,0,'cast']]){
   fs.writeFileSync(out+name+'.jpg',Buffer.from(await p.evaluate(a=>poseSheet(...a),[action,t,heading]),'base64'))
 }
 if(process.argv.includes('--video')){
 const frames=240
 for(let j=0;j<frames;j++){
   const segment=Math.floor(j/80),pos=j%80
   const action=pos<28?'walk':pos<50?'attack':'skill'
   const phase=pos<28?pos/28:pos<50?(pos-28)/22:(pos-50)/30
   const data=await p.evaluate(a=>poseSheet(...a),[action,phase,[0,2,4][segment]])
   fs.writeFileSync('/tmp/twelve-'+String(j).padStart(3,'0')+'.jpg',Buffer.from(data,'base64'))
 }
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
