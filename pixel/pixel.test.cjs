const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 await p.goto('http://127.0.0.1:8083/?portrait=1')
 await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>4,null,{timeout:8000})
 const test=await p.evaluate(()=>{
 if(wide)throw Error('portrait expected')
 const save=c,layer=document.createElement('canvas')
 layer.width=layer.height=200
 c=layer.getContext('2d',{willReadFrequently:true})
 let frames=0,empty=0,clipped=0
 try{
 for(let id=0;id<12;id++)for(let direction=0;direction<8;direction++)for(let move of ['idle','walk','run','attack','skill','death','stun','hit','spawn','victory'])for(let time of [.1,.3,.55,.8]){
 c.clearRect(0,0,200,200);drawRig(id,100,118,60,direction,move,time,2)
 const pixels=c.getImageData(0,0,200,200).data
 let count=0
 for(let a=3;a<pixels.length;a+=4)if(pixels[a]>15){
 const j=a>>2
 if(j<200||j>=39800||j%200===0||j%200===199)clipped++
 count++
 }
 if(count<100)empty++
 frames++
 }
 }finally{c=save}
 return {frames,empty,clipped}
 })
 console.log(test);assert.deepEqual(test,{frames:3840,empty:0,clipped:0})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
