// All time here is simulation time. No animation code writes to the battle.
const blendLayer=document.createElement('canvas')
blendLayer.width=blendLayer.height=448
const blendCtx=blendLayer.getContext('2d')
const clamp01=t=>Math.min(1,Math.max(0,t))
const ease=t=>{t=clamp01(t);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
const stride=[9,10,10,9,10,10,11,10]
function layer(ctx,i,p,dir,x,y,size){
 const row=dir===3?1:dir
 const [sx,sy,w,h,cx,base,visible]=p===6?passing[i>>2][row][i%4]:frames[i][row][p]
 const scale=size/visible
 ctx.save()
 ctx.translate(x,y)
 if(dir===3)ctx.scale(-1,1)
 ctx.drawImage(images[p===6?'pass'+(i&4):'unit'+i],sx,sy,w,h,-cx*scale,-base*scale,w*scale,h*scale)
 ctx.restore()
}
// Composite the two exposures offscreen, so the background cannot bleed
// through opaque regions when a pose changes.
function mixPose(i,from,to,k,dir,x,y,size){
 if(k<=.001||k>=.999||from===to){
   layer(c,i,k<.5?from:to,dir,x,y,size);return
 }
 const b=blendCtx,n=Math.min(448,Math.ceil(size*2.6)),ax=n/2,ay=size*1.13
 b.clearRect(0,0,n,n)
 b.save()
 b.globalAlpha=1-k
 layer(b,i,from,dir,ax,ay,size)
 b.globalCompositeOperation='lighter'
 b.globalAlpha=k
 layer(b,i,to,dir,ax,ay,size)
 b.restore()
 c.drawImage(blendLayer,0,0,n,n,x-ax,y-ay,n,n)
}
function animateHero(i,dir,x,y,size,walk,moving,pose,progress,clock,impact=0){
 let from=0,to=0,k=0,lift=0,side=0,forward=0
 const range=deck[i][4]>60
 if(pose<2&&moving){
   const phase=walk/stride[i],step=Math.floor(phase),u=phase-step
   const contact=step%2
   from=contact;to=6
   k=ease(1-Math.abs(u-.5)*2)
   lift=.029*Math.sin(Math.PI*u)**2
   side=.013*Math.sin(Math.PI*phase)
 }else if(pose>=2){
   const skill=pose>=4,release=pose%2===1
   const reach=range?.052:skill?.125:.102
   if(!release){
     to=pose;k=ease(progress*2.25)
     forward=-.032*ease(progress*1.5)
     lift=skill?.035*ease(progress):-.013*Math.sin(PI*progress)
   }else{
     const thrust=ease(progress*5),returning=ease((progress-.32)/.68)
     from=progress<.32?pose-1:pose
     to=progress<.32?pose:0
     k=progress<.32?ease(.38+progress*5):ease((progress-.66)/.34)
     forward=lerp(-.032,reach,thrust)*(1-returning)
     lift=skill?.035*(1-returning):.011*Math.sin(PI*progress)
   }
 }else lift=.006*(1+Math.sin(clock*4+i))
 forward-=.035*Math.sin(PI*clamp01(impact/.13))
 x+=size*(side+[0,1,0,-1][dir]*forward)
 y+=size*([1,0,-1,0][dir]*forward*.64-lift)
 mixPose(i,from,to,k,dir,x,y,size)
}
function demoPose(t){
 const f=t%4
 if(f<1.6)return [0,f/1.6*6,0]
 if(f<1.92)return [2,0,(f-1.6)/.32]
 if(f<2.32)return [3,0,(f-1.92)/.4]
 if(f<2.55)return [0,0,0]
 if(f<3.15)return [4,0,(f-2.55)/.6]
 if(f<3.75)return [5,0,(f-3.15)/.6]
 return [0,0,0]
}
function demoHero(i,dir,x,y,size,t){
 const [pose,steps,p]=demoPose(t)
 animateHero(i,dir,x,y,size,steps*stride[i],steps>0,pose,p,t)
 return pose
}
// Retain the previous tick locally, and the previous pair of authoritative
// snapshots online. Position and walk phase use the same interpolation clock.
let prior=new Map(),packetAt=0,packetSpan=0
function remember(s){
 prior.clear()
 if(s)for(const a of s.units)prior.set(a.id,{x:a.x,y:a.y,walk:a.walk})
}
function receive(s){
 if(!state||s.frame<=state.frame||s.frame-state.frame>6){remember();packetSpan=0}
 else{
   const time=performance.now()/1000
   const k=packetSpan?clamp01((time-packetAt)/packetSpan):1
   const units=state.units.map(u=>position(u,k))
   remember({units})
   packetAt=time;packetSpan=(s.frame-state.frame)/30
 }
}
function position(a,k){
 const b=prior.get(a.id)
 if(!b)return {...a,moving:a.walk>0&&a.pose<2}
 return {...a,x:lerp(b.x,a.x,k),y:lerp(b.y,a.y,k),walk:lerp(b.walk,a.walk,k),moving:a.walk>b.walk+.001}
}
function character(a,x,y,size,dir,clock,fraction){
 let duration=a.pose>=4?10:a.pose===2?5:6
 const p=1-((a.wind||a.recover||0)-fraction)/duration
 animateHero(a.i,dir,x,y,size,a.walk,a.moving&&!a.stun,a.pose,clamp01(p),clock,a.hit)
}
