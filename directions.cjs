const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
 try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:8080/')
 await p.waitForFunction(()=>buttons.length>4)
 await p.evaluate(()=>{
 window.requestAnimationFrame=()=>0
 canvas.width=1440;canvas.height=900;c.scale(1.5,1.5)
 window.showMotion=f=>{
 rect(0,0,960,600,'#0a1628')
 const dir=Math.floor(f/72)%4,k=f%72,pose=k<24?Math.floor(k/4)%2:k<30?2:k<38?3:k<44?0:k<55?4:k<68?5:0
 txt('룬브릿지',108,43,29,gold)
 txt(['정면','오른쪽','후면','왼쪽'][dir]+'   /   '+['걷기','걷기','공격 준비','일반 공격','스킬 충전','스킬 발동'][pose],480,44,22,white)
 txt('HEROES     01 — 08',818,46,16,light)
 for(let i=0;i<8;i++){
 let x=124+i%4*237,y=88+(i>>2)*250
 slab(x-110,y,220,230,grad(y,230,'#172842','#455e78','#132236'),'#7a96b2')
 oval(x,y+175,61,11,'#06122888')
 sprite(i,pose,x,y+178-(pose===1?3:0),163,dir)
 txt(deck[i][0],x,y+206,18,white,3)
 }
 return canvas.toDataURL('image/jpeg',.94).split(',')[1]
 }
 })
 for(let f=0;f<288;f++){
 let data=await p.evaluate(n=>showMotion(n),f)
 if(f===3)fs.writeFileSync('heroes.jpg',Buffer.from(data,'base64'))
 if(!process.stdout.write(Buffer.from(data,'base64')))await new Promise(done=>process.stdout.once('drain',done))
 }
 }finally{await b.close()}
})()
