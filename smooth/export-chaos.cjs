// Export the same renderer used by Rune Bridge. Run beside RuneBridge.html.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path')
const out=path.resolve('chaos-export')
const roster=[
 ['skeleton_swordsman','실바',1,78,24,6],
 ['royal_giant','라칸',1,90,92,12],
 ['duckxel_web_acrobat','세린',2,100,64,9],
 ['duckxel_sword_man','에단',2,90,62,9],
 ['hog_rider','이서',2,88,68,10],
 ['duckxel_muradin','오르칸',2,100,68,10],
 ['spear_goblin','네리아',1,75,42,8],
 ['duckxel_barbarian','베른',2,90,62,9],
]
const dirs=['south-east','south-west','north-east','north-west']
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
 try{
 const p=await b.newPage()
 await p.goto('file://'+process.cwd()+'/RuneBridge.html')
 await p.waitForFunction(()=>buttons.length>4)
 await p.evaluate(()=>{
 window.requestAnimationFrame=()=>0
 const sheet=document.createElement('canvas')
 window.renderClip=(i,dir,a,n,len,hit,foot)=>{
 sheet.width=sheet.height=a==='portrait'?288:160
 c=sheet.getContext('2d');c.imageSmoothingQuality='high'
 if(a==='portrait')portrait(i,0,0,288)
 else{
 const size=Math.min(95,foot-7),t=n/len
 if(a==='walk')animateHero(i,dir,80,foot,size,stride[i]*2*t,true,0,0,0)
 else{
 let pose=a==='attack'?2:4
 const active=n>=hit
 const phase=active?.19+.76*(n-hit)/(len-hit):.5+.5*n/hit
 animateHero(i,dir,80,foot,size,0,false,pose+Number(active),phase,0)
 }
 }
 return sheet.toDataURL().split(',')[1]
 }
 })
 for(let i=0;i<8;i++){
 const [key,name,hit,ms,display,shadow]=roster[i],id='rb_'+key,root=path.join(out,id)
 const foot=Math.min(152,Math.round(160*(.5+(shadow+7)/display)))
 const meta={id,key,name,foot,clips:[]}
 async function emit(file,...args){
 const data=await p.evaluate(args=>renderClip(...args),[i,...args])
 fs.mkdirSync(path.dirname(path.join(root,file)),{recursive:true})
 fs.writeFileSync(path.join(root,file),Buffer.from(data,'base64'))
 }
 await emit('portrait.png',0,'portrait')
 for(let d=0;d<4;d++){
 const direction=dirs[d]
 const impact=i===7?5:i===5?(d<2?4:3):i===2?7:4
 for(let [action,count,impactFrame,duration] of [['walk',8,null,70],['attack',hit+2,hit,ms],['skill',i===2?9:i===7?6:impact+2,impact,110]]){
 const frames=[]
 for(let n=0;n<count;n++){
 const file=id+(action==='walk'?'':'_'+action)+'/'+direction+'/frame-'+String(n).padStart(2,'0')+'.png'
 await emit(file,d,action,n,count,impactFrame,foot)
 frames.push({file,ms:duration})
 }
 meta.clips.push({direction,action,frames,...(impactFrame==null?{}:{impactFrame})})
 }
 }
 fs.writeFileSync(path.join(root,'source.json'),JSON.stringify(meta,null,2))
 console.log(id)
 }
 }finally{await b.close()}
})()
