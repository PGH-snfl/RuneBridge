const {chromium}=require('playwright'), fs=require('fs')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
 try{
 const p=await b.newPage({viewport:{width:420,height:820},hasTouch:true})
 await p.goto('http://127.0.0.1:8081/')
 await p.waitForFunction(()=>buttons.length>4)
 for(let size of [512,192]){
 const icon=await p.evaluate(w=>{let im=document.createElement('canvas');im.width=im.height=w
 let ctx=im.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(images.faces,1336,6,430,430,0,0,w,w);return im.toDataURL().split(',')[1]},size)
 fs.writeFileSync(size===512?'icon.png':'small.png',Buffer.from(icon,'base64'))}
 await p.touchscreen.tap(135,555)
 await p.evaluate(()=>{
 const dest=context.createMediaStreamDestination()
 const orig=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(node,...args){if(node===context.destination)orig.call(this,dest);return orig.call(this,node,...args)}
 const stream=canvas.captureStream(30);stream.addTrack(dest.stream.getAudioTracks()[0])
 const r=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus'}),parts=[]
 r.ondataavailable=e=>parts.push(e.data)
 window.stopClip=()=>new Promise(done=>{r.onstop=()=>{let rd=new FileReader;rd.onload=()=>done(rd.result.split(',')[1]);rd.readAsDataURL(new Blob(parts))};r.stop()})
 r.start()
 })
 const tap=async(x,y)=>{await p.touchscreen.tap(x,y);await p.waitForTimeout(200)}
 await p.waitForTimeout(800);await tap(210,625)
 await tap(218,715);await tap(100,404);await tap(131,720);await tap(109,450)
 await p.waitForTimeout(4300)
 await tap(51,715);await tap(93,390)
 await p.waitForTimeout(2200)
 for(let i=0;i<4;i++){
 let slot=await p.evaluate(()=>state.hands[0].slice(0,4).findIndex(i=>deck[i][1]<=state.energy[0]))
 if(slot!==-1){await tap(51+slot*87,714);await tap(100,400)}
 await p.waitForTimeout(1800)
 }
 fs.writeFileSync('/tmp/rb5.webm',Buffer.from(await p.evaluate(()=>stopClip()),'base64'))
 console.log(await p.evaluate(async()=>{
 let t=performance.now(),times=[]
 for(let j=0;j<120;j++){await new Promise(requestAnimationFrame);let n=performance.now();times.push(n-t);t=n}
 return {fps:120000/times.reduce((a,b)=>a+b),p95:times.sort((a,b)=>a-b)[113],units:state.units.length}
 }))
 }finally{await b.close()}
})()
