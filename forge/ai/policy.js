// Shared by the browser, self-play workers and the evaluation harness.
// Input is a player's own hand and publicly observable combat information.
export const slots=5
export const width=92
export const interval=15
export const opening=48
export function view(s,t){
 return {t,hand:s.hands[t].slice(0,4),energy:s.energy[t],units:s.units,towers:s.towers,
  runes:s.runes,time:s.time,frame:s.frame,map:s.variant??-1}
}
export function actions(v,deck){
 const {t,hand,energy,units,towers,runes,time,frame,map}=v
 const options=[null],rows=[null] // Waiting is the reference logit (0).
 const late=+(time<=45),energy01=energy/10
 const own=t*3,other=(1-t)*3
 const lead=(towers[own].hp+towers[own+1].hp-towers[other].hp-towers[other+1].hp)/1900
 for(let lane=0;lane<2;lane++){
  const x=lane?323:97
  const a=towers[own+lane],b=towers[other+lane]
  let ally=0,foe=0,melee=0,ranged=0,count=0,siege=0,near=0,front=0,back=0,hot=0
  let hostile=0,escort=0,allyReady=0,slow=0,closest=null
  for(const u of units){
   if(u.l!==lane||u.hp<=0)continue
   const y=t?694-u.y:u.y,life=u.hp/700,d=deck[u.i]
   if(u.t===t){
    ally+=life;escort++
    if(d[4]>60)back++;else front++
    if(u.hits%3===2)allyReady++
   }else{
    count++;foe+=life
    if(d[4]>60)ranged++;else melee++
    if(u.i===5)siege++
    if(y>318)hostile++
    if(u.hits%3===2)hot++
    if(u.stun>0||u.root>0||u.slow>0)slow++
    if(y>near){near=y;closest=u}
   }
  }
  const threat=Math.max(0,Math.min(1,(near-258)/175))
  const crystal=+runes[lane],hurt=1-b.hp/b.max
  const lp=[
   1,energy01,late,lead,Math.min(1,time/25),+(energy>9),+(energy>=6),+(frame<150),
   crystal,crystal*energy01,+(frame%750>=660),hurt,+(b.hp===0),1-a.hp/a.max,+(a.hp===0),
   hurt*late,1-towers[other+2].hp/1650,1-towers[own+2].hp/1650,
   Math.min(2,ally),Math.min(2,foe),+!!escort,+!!count,Math.min(2,hostile),threat,
   +!!front,+!!back,+!!ranged,+!!melee,+!!siege,+!!hot,+!!allyReady,+!!slow,
   +(count>=2),+(escort>=2),threat*late,threat*energy01,crystal*threat
  ]
  for(let p=0;p<4;p++){
   const i=hand[p],d=deck[i],cost=d[1]
   if(cost>energy)continue
   const range=+(d[4]>60),tank=+(d[2]>500),fast=d[5]/60,life=d[2]/900
   const common=[...lp,cost/5,(energy-cost)/10,range,tank,fast,life,+!!front*range,+!!back*tank,
    +!!front*tank,threat*range,threat*tank,threat*cost/5,crystal*fast,crystal*range,
    +!!ranged*tank,+!!melee*range,+(count>=2)*Number([1,2,8,10,11].includes(i)),
    late*cost/5,late*range,life*energy01,range*energy01,+(i===5)*threat,+(i===5)*hurt]
   for(let j=0;j<slots;j++){
    let y=[377,423,510,587,0][j],px=x
    if(j===4){
     if(!closest||near<320)continue
     px=Math.max(24,Math.min(396,closest.x))
     y=Math.max(377,Math.min(605,near+Math.min(d[4]*.78,80)))
    }
    const depth=(y-377)/210
    const f=new Float32Array(width)
    f.set(common)
    f[60+i]=1
    f[72+j]=1
    f.set([depth*range,depth*tank,depth*fast,depth*threat,depth*crystal,depth*late,depth*energy01,
     depth*Number(!!front),+(Math.abs(y-near)<=d[4]),+(Math.abs(y-near)<=35),+(y<near),depth*Number(!!ranged),
     +(map===1)*life,+(map===4)*threat,+(map===0)*crystal],77)
    options.push({t,p,x:px,y:t?694-y:y});rows.push(f)
   }
  }
 }
 return {options,rows}
}
export function dot(w,x){
 let z=0
 for(let k=0;k<width;k++)z+=x[k]*w[k]
 return z
}
export function scores(rows,w){
 const logits=new Float64Array(rows.length)
 for(let n=1;n<rows.length;n++)logits[n]=dot(w,rows[n])
 return logits
}
export function choose(logits,rand,temp=0){
 let best=-Infinity,pick=0
 for(let n=0;n<logits.length;n++){
  const z=logits[n]-(temp?temp*Math.log(-Math.log(Math.max(1e-12,rand()))):0)
  if(z>best){best=z;pick=n}
 }
 return pick
}
export function infer(v,deck,weights,rand,temp=0,record){
 const {options,rows}=actions(v,deck)
 const logits=scores(rows,weights)
 const index=choose(logits,rand,temp)
 if(record)record({rows,index,logits},v)
 return options[index]
}
export function agent(deck,weights,rand,temp=0,record){
 return (s,t)=>{
  if(s.frame<opening||((s.frame-opening)%interval))return
  const h=s.hands[t],e=s.energy[t]
  if(e<Math.min(deck[h[0]][1],deck[h[1]][1],deck[h[2]][1],deck[h[3]][1]))return
  return infer(view(s,t),deck,weights,rand,temp,record)
 }
}

export function rng(seed){
 return ()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed)
 t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}
}
