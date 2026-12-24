// All time here is simulation time. No animation code writes to the battle.
const clamp01=t=>Math.min(1,Math.max(0,t))
const ease=t=>{t=clamp01(t);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
const stride=[9,10,10,9,10,10,11,10,13.375,11,10,12]
// Heading numbers rotate in eighth turns from the front. Preserve the demo
// clock independently of battle interpolation, hit-stop, and replay speed.
function animateHero(i,dir,x,y,size,walk,moving,pose,progress,clock,impact=0,team=2){
 let action='idle',phase=(clock*.72+i*.13)%1
 if(pose>=2){
   action=pose>=4?'skill':'attack'
   phase=(pose%2+clamp01(progress))*.5
 }else if(impact>0){
   action='hit';phase=clamp01(1-impact/.13)
 }else if(moving){
   action=(i===0||i===4)?'run':'walk'
   phase=(walk/(2*stride[i]))%1
 }
 drawRig(i,x,y,size,dir,action,phase,team)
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
 return {...a,travelX:a.x-b.x,travelY:a.y-b.y,x:lerp(b.x,a.x,k),y:lerp(b.y,a.y,k),walk:lerp(b.walk,a.walk,k),moving:a.walk>b.walk+.001}
}
function character(a,x,y,size,dir,clock,fraction){
 const old=prior.get(a.id)
 let dx=0,dy=0
 if(a.pose>=2&&a.target!=null){
   const b=state.units.find(u=>u.id===a.target)||state.towers.find(u=>u.id===a.target)
   if(b){dx=b.x-a.x;dy=b.y-a.y}
 }else if(a.moving&&old){
   dx=a.travelX??a.x-old.x;dy=a.travelY??a.y-old.y
 }
 const angle=Math.abs(dx)+Math.abs(dy)>.01
  ?(Math.round(Math.atan2(dx,dy)*4/Math.PI)+8+4*me)%8:dir*2
 const heading=wide?(angle+6)%8:angle
 const team=a.t===me?0:1
 if(a.stun>0)return drawRig(a.i,x,y,size,heading,'stun',clock*2%1,team)
 if(a.walk<18&&a.hits===0&&a.pose<2){
   const rise=state.fx.find(f=>f.kind==='spawn'&&f.t===a.t&&f.i===a.i&&Math.hypot(f.x-a.x,f.y-a.y)<19)
   if(rise&&rise.age<.24)return drawRig(a.i,x,y,size,heading,'spawn',rise.age/.24,team)
 }
 const duration=a.pose>=4?10:a.pose===2?5:6
 const p=1-((a.wind||a.recover||0)-fraction)/duration
 animateHero(a.i,heading,x,y,size,a.walk,a.moving,a.pose,clamp01(p),clock,a.hit,team)
}
