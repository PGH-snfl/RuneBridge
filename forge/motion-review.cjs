// Reuse the actual hero renderer at a fixed presentation cadence. This is a
// lineup demonstration, not an AI match. No writes to the game simulation.
const {chromium}=require('playwright')
const fs=require('node:fs'),{spawnSync}=require('node:child_process')
;(async()=>{
 const dir=fs.mkdtempSync('/tmp/rune-motion-')
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const page=await b.newPage()
 await page.route('**/motion-review.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><script src="sim.js"></script>'}))
 await page.goto('http://127.0.0.1:8084/motion-review.html')
 await page.evaluate(async()=>{
  const {hero,loadArt,icon,stride,tones}=await import('./units.js'),{T}=await import('./shapes.js')
  await loadArt()
  const font=await new FontFace('Rune','url(art/NanumSquareB.ttf)').load()
  document.fonts.add(font)
  const icons=await Promise.all(Rune.deck.map(async(_,i)=>{const pic=new Image();pic.src=icon(i);await pic.decode();return pic}))
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
  renderer.setSize(1152,864)
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-144,144,108,-108,1,350)
  cam.position.set(0,30,180);cam.lookAt(0,0,0)
  const key=new T.DirectionalLight('#edeaff',2.32);key.position.set(-28,44,39)
  const fill=new T.DirectionalLight('#8de9ff',1.1);fill.position.set(2,1,-3)
  scene.add(key,fill,new T.HemisphereLight('#edeeff','#9e78d1',1.23))
  const out=document.createElement('canvas');out.width=1152;out.height=864
  const g=out.getContext('2d'),start=[8,0,4]
  let actors=[],part=-1
  window.capture=(frame,still)=>{
   const segment=Math.floor(frame/96),frameInGroup=frame%96,time=frameInGroup/20
   if(segment!==part){
    part=segment
    for(const m of actors){scene.remove(m.root);m.dispose()}
    actors=[]
    for(let r=0;r<4;r++)for(let c=0;c<3;c++){
     const m=hero(start[part]+r,0,true)
     m.root.position.set(-40+67*c,(432-240-196*r)/3.946,0)
     scene.add(m.root);actors.push(m)
    }
   }
   const bg=g.createLinearGradient(0,0,1152,864)
   bg.addColorStop(0,'#1c2e52');bg.addColorStop(1,'#080b24')
   g.fillStyle=bg;g.fillRect(0,0,1152,864)
   g.textBaseline='middle';g.textAlign='left';g.fillStyle='#e9f5ff';g.font='bold 26px Georgia';g.fillText('RUNEBRIDGE',34,39)
   g.fillStyle='#98e7ff';g.font='21px Rune';g.textAlign='center'
   ;['걷기','일반 공격','궁극기'].forEach((s,k)=>g.fillText(s,416+268*k,39))
   const dir=still?1:[1,2,4,0][Math.floor(frameInGroup/24)],p=(frameInGroup%24)/24
   for(let r=0;r<4;r++){
    const i=start[part]+r,y=78+r*196,base=y+162
    g.fillStyle='#a3baff40';g.fillRect(28,y-2,1096,1)
    g.fillStyle='#0b163169';g.fillRect(28,y,248,192)
    g.drawImage(icons[i],42,y+45,102,102)
    g.strokeStyle=tones[i];g.strokeRect(42,y+45,102,102)
    g.textAlign='left';g.font='25px Rune';g.fillStyle='#ffffff';g.fillText(Rune.deck[i][0],158,y+80)
    g.font='16px Rune';g.fillStyle=tones[i];g.fillText(Rune.skills[i][0],158,y+112)
    for(let c=0;c<3;c++){
     const m=actors[r*3+c]
     m.heading=(c===0?dir:dir===4?1:dir)*Math.PI/4
     const profile=Rune.timing(i,c===2)
     // Synchronize release while retaining each weapon's anticipation and recovery.
     const ticks=still?1.65:(p-.5)*24
     const pre=c&&ticks<0?Math.max(0,1+ticks/profile.prepare):0
     const hit=c&&ticks>=0?Math.max(0,1-ticks/profile.recover):0
     m.pose(time,c===0?time*stride[i]*2.5:null,pre,hit,c===2,false,.17,0,1,0,Math.floor(frameInGroup/24)%2)
     g.beginPath();g.ellipse(416+268*c,base,58,9,0,0,2*Math.PI);g.fillStyle='#02072099';g.fill()
    }
   }
   renderer.render(scene,cam);g.drawImage(renderer.domElement,0,0)
   return out.toDataURL(still?'image/png':'image/jpeg',.95).split(',')[1]
  }
 })
 const snap=async(j,still)=>Buffer.from(await page.evaluate(([n,s])=>window.capture(n,s),[j,still]),'base64')
 for(let j=0;j<288;j++){
  if(j%96===0)fs.writeFileSync('reviews/motion-'+(j/96)+'.png',await snap(j+14,true))
  fs.writeFileSync(dir+'/'+j+'.jpg',await snap(j,false))
  if(j%48===0)console.log('frames',j)
 }
 const enc=spawnSync('ffmpeg',['-loglevel','error','-y','-framerate','20','-i',dir+'/%d.jpg','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart','reviews/heroes.mp4'])
 if(enc.status)throw Error(String(enc.stderr))
 }finally{await b.close()}
})()
