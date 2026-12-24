// Rune Bridge. No wall clock, DOM, network or shared random state.
// All locations refer to the feet of the actor. One step is 1/30 second.
;(function(){
'use strict'
function rules(version=12){
const legacy=version===8,modern=version>=10
// name, cost, health, damage, reach, speed, attack interval, description
const deck=[
 ['실바',2,119,24,27,51,.72,'쌍둥이 사냥꾼이 함께 돌진'],
 ['라칸',3,158,47,99,33,1.2,'화염으로 주변까지 공격'],
 ['세린',4,184,40,104,32,1.1,'적의 움직임을 늦춤'],
 ['에단',5,716,77,34,25,1.25,'아군을 지키는 중갑 기사'],
 ['이서',3,253,45,29,65,.7,'빠른 근접 연속 공격'],
 ['오르칸',6,1106,129,36,31,1.42,'타워만 노리는 거인'],
 ['네리아',3,136,33,116,37,.88,'먼 거리에서 정밀 사격'],
 ['베른',4,318,49,32,42,.95,'공격할 때마다 체력 회복'],
 ['무라딘',5,710,76,34,25,1.2,'두 망치로 적진을 흔드는 전위 전사']]
// Preserve the exact 0.8 stats and decision stream for saved battles.
if(version===9){
 ;[125,154,184,734,265,1106,139,304,653].forEach((hp,i)=>deck[i][2]=hp)
 deck[3][3]=78;deck[8][3]=72
}
if(legacy){
 const stats=[[125, 24, 27, 51, 0.72], [173, 53, 99, 33, 1.2], [220, 46, 116, 32, 1.1], [680, 75, 33, 23, 1.25], [264, 45, 29, 65, 0.7], [820, 112, 34, 21, 1.42], [154, 38, 128, 37, 0.88], [295, 49, 32, 42, 0.95], [640, 72, 34, 25, 1.2]]
 stats.forEach((values,i)=>deck[i].splice(2,5,...values))
}
const skills=[
 ['잎바람','주변 적에게 회오리 피해'],
 ['불꽃 폭풍','폭발 범위와 피해 증가'],
 ['별의 봉인','주변 적을 1초간 기절'],
 ['빙결 참격','주변 적을 2초간 둔화'],
 ['홍련 섬광','단일 적에게 2.5배 피해'],
 ['지각 붕괴','타워 강타와 주변 충격파'],
 ['해일 화살','최대 세 대상에게 연쇄 피해'],
 ['핏빛 달','강화 공격 후 체력 95 회복'],
 ['천둥 강타','주변 적에게 피해와 0.8초 기절']
]
if(modern){
 deck.push(
   ['카이르',4,412,58,32,46,.92,'곡도로 적진을 파고드는 표범 검사'],
   ['설아',4,217,49,113,33,1.12,'지팡이로 빙결 마법을 쏘는 예언자'],
   ['볼트',5,665,78,35,26,1.25,'강철 주먹으로 전열을 지키는 골렘'])
 skills[0]=['낙엽 도약','도약 타격과 주변 0.35초 기절']
 skills[1]=['화염 운석','거대 화염구로 광역 폭발']
 skills[2]=['별의 봉인','잠시 후 적 발밑에서 폭발과 기절']
 skills[3]=['빙결 참격','주변 둔화와 타워 공격 일시 정지']
 skills[4]=['붉은 선고','잠시 후 잃은 체력에 비례한 피해']
 skills[5]=['균열 강타','타워 강타와 주변 적 밀쳐내기']
 skills[6]=['별빛 난사','추가 화살 세 발을 차례로 발사']
 skills[7]=['핏빛 구원','잠시 후 가장 다친 아군을 치유']
 skills[8]=['초강타','적을 밀쳐 경로의 적까지 타격']
 skills.push(['사막 회오리','주변에 세 번의 회전 참격'],['서리 고리','잠시 후 고리 위의 적을 1.4초 속박'],['대지 진동','세 번의 지진으로 적을 둔화'])
}
// Heroic coefficients are independent of attack damage. Older replays
// use the exact cooldowns, multipliers and effects recorded at the time.
const combat={
 multiplier:[1.4,1.65,1.2,1.4,2.5,1.8,1.55,1.6,1.5,1.15,1.25,1.3],
 leapStun:.35,sealDamage:26,towerLock:18,executeCap:90,volleyDamage:13,
 heal:95,collision:65,spin:19,frost:61,quake:18
}
if(version>=11){
 // Health, power and reach. Keep costs, movement and attack cadence stable.
 deck[0][2]=114;deck[0][3]=23
 deck[1][2]=159
 deck[2][2]=185
 deck[3][2]=721
 deck[4][2]=258
 deck[5][2]=1135;deck[5][3]=133
 deck[6][3]=32;deck[6][4]=114
 deck[8][2]=719
 deck[7][2]=322
 deck[9][2]=409
 deck[11][2]=664
 combat.leapStun=.24
 skills[0][1]='도약 타격과 주변 '+combat.leapStun+'초 기절'
 combat.multiplier[1]=1.72
 combat.volleyDamage=12
 combat.heal=99
 combat.collision=72
 combat.multiplier[8]=1.55
 combat.spin=18
 combat.frost=65
}
if(version>=12){
 // Both members of the pair benefit from the quicker opener.
 deck[0][2]=111;deck[0][3]=22
 deck[3][2]=731
 deck[4][2]=255
 deck[5][2]=1142
 deck[7][2]=327
 deck[11][2]=675
}
// At 30 Hz, prepare ends exactly when damage is dealt or a projectile leaves.
// These are original timing profiles. No additional ability or cooldown.
const basic=[
 ['교차 베기',    4, 6, 0],
 ['화염탄',       6, 7,12],
 ['별빛 구체',    5, 7,15],
 ['대검 휘두르기',8,10, 0],
 ['쌍검 속공',    3, 5, 0],
 ['공성 내려찍기',9,11, 0],
 ['정밀 사격',    4, 6,22],
 ['갈퀴 베기',    6, 7, 0],
 ['망치 강타',    7, 9, 0],
 ['곡도 횡베기',  5, 8, 0],
 ['얼음 파편',    6, 8,17],
 ['강철 주먹',    8, 9, 0]
].map(([name,prepare,recover,speed])=>Object.freeze(version>=12?
 {name,prepare,recover,speed}:{name,prepare:5,recover:6,speed:speed?13:0}))
const heroic=Object.freeze({prepare:10,recover:10,speed:13})
function timing(i,special){return special?heroic:basic[i]}
function heroicText(i){
 const power=deck[i][3],hit=Math.round(power*combat.multiplier[i])
 switch(i){
 case 0:return '한 명당 피해 '+hit+' · 기절 '+combat.leapStun+'초'
 case 1:return '직격 '+hit+' · 주변 피해 '+Math.round(hit*.6)
 case 2:return '직격 '+hit+' · 폭발 '+combat.sealDamage+' · 기절 1초'
 case 3:return '피해 '+hit+' · 둔화 2초 · 타워 대기 최소 '+combat.towerLock/30+'초'
 case 4:return '영웅 '+power+' + 잃은 체력의 50% (최대 +'+combat.executeCap+') · 타워 '+hit
 case 5:return '타워 '+hit+' · 주변 피해 '+Math.round(hit*.6)
 case 6:return '직격 '+hit+' · 추가 화살 '+combat.volleyDamage+' × 3'
 case 7:return '피해 '+hit+' · 0.6초 후 체력 '+combat.heal+' 회복'
 case 8:return '직격 '+hit+' · 충돌 '+combat.collision+' · 충돌 기절 0.4초'
 case 9:return '직격 '+hit+' · 회전 피해 '+combat.spin+' × 3'
 case 10:return '직격 '+hit+' · 0.9초 후 고리 피해 '+combat.frost
 case 11:return '직격 '+hit+' · 진동 피해 '+combat.quake+' × 3'
 }
}
const defaultOrder=Object.freeze([8,1,0,2,4,6,5,7])
function validOrder(h){
 return Array.isArray(h)&&h.length===8&&new Set(h).size===8&&h.every(i=>Number.isInteger(i)&&i>=0&&i<deck.length)
}
const lanes=[97,323], hz=30, mid=347, duration=150*hz
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const dist=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2)
const random=s=>(s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296
function create(seed=1,difficulty=1,orders=[],controller=null){
 const s={seed:seed>>>0,difficulty,units:[],towers:[],energy:[6,difficulty===0?5:6],
   hands:[],runes:[true,true],frame:0,time:150,result:null,fx:[],next:1,ai:48}
 // With a learned controller both players submit commands before the step.
 // Replays supply both recorded streams. Unmarked v11/v12 saves use the old bot.
 if(controller){s.controller=controller;s.energy[1]=6}
 for(let t=0;t<2;t++){
   let h=orders&&orders[t]
   if(!validOrder(h)){
     h=defaultOrder
     if(t&&legacy)h=[0,1,2,3,4,5,6,7]
     else if(t&&difficulty>=0)h=deck.map((_,i)=>i).filter(i=>modern||i!==s.seed%deck.length)
   }
   if(h.length>8){
     // Uniform sampling without replacement before dealing a hand.
     while(h.length>8)h.splice(Math.floor(random(s)*h.length),1)
   }
   s.hands.push(h.slice())
   if(t&&difficulty>=0)for(let i=7;i>0;i--){
     const j=Math.floor(random(s)*(i+1)),cards=s.hands[1]
     ;[cards[i],cards[j]]=[cards[j],cards[i]]
   }
   for(let l=0;l<3;l++){
     const big=l===2,hp=big?1650:950,y=big?544:476
     s.towers.push({id:s.next++,x:big?210:lanes[l],y:t?2*mid-y:y,t,l,big,hp,max:hp,
       cd:0,hit:0,slow:0,stun:0,tower:true,i:-1})
   }
 }
 return s
}
function fx(s,a,kind,ticks,label='',b=a){
 const f={id:s.next++,kind,x:a.x,y:a.y,u:b.x,v:b.y,t:a.t,i:a.i,age:0,life:ticks/hz,label,
          end:s.frame+ticks}
 s.fx.push(f)
 return f
}
function deploy(s,cmd){
 if(!cmd)return
 const {t,p,x,y}=cmd
 if((t!==0&&t!==1)||!Number.isInteger(p)||p<0||p>3||!Number.isFinite(x)||!Number.isFinite(y))return
 const localY=t?2*mid-y:y
 if(x<24||x>396||localY<377||localY>605)return
 const h=s.hands[t],i=h[p],d=deck[i]
 if(s.energy[t]<d[1])return
 s.energy[t]-=d[1];h.push(h.splice(p,1)[0])
 for(const offset of i===0?[-12,12]:[0]){
   const u={id:s.next++,x:x+offset,y,t,l:x<210?0:1,i,hp:d[2],max:d[2],cd:6,slow:0,stun:0,
      hit:0,hits:0,pose:0,facing:t?0:2,walk:0,wind:0,recover:0,root:0,push:null,target:null}
   s.units.push(u);fx(s,u,'spawn',14)
 }
}
function legacyBot(s){
 if(--s.ai>0)return
 const level=s.difficulty,h=s.hands[1]
 const choices=[0,1,2,3].filter(p=>deck[h[p]][1]<=s.energy[1])
 if(!choices.length){s.ai=10;return}
 let p=choices[Math.floor(random(s)*choices.length)]
 const threats=s.units.filter(u=>!u.t&&u.y<mid+level*27).sort((a,b)=>a.y-b.y)
 const danger=level&&threats.length>0
 let l=danger?threats[0].l:Math.floor(random(s)*2)
 if(level===2){
   if(!danger&&s.towers[0].hp!==s.towers[1].hp)l=s.towers[0].hp<s.towers[1].hp?0:1
   const front=s.units.some(u=>u.t&&u.l===l&&u.hp>200)
   const preference=threats.length>1?[1,3,2,7]:danger?[6,4,7,2]:front?[6,1,2,4]:[5,3,7,4]
   for(const i of preference)if(choices.includes(h.indexOf(i))){p=h.indexOf(i);break}
 }
 const ranged=deck[h[p]][4]>60
 const y=danger?(ranged?173:255):level===2?(ranged?247:306):250+random(s)*48
 deploy(s,{t:1,p,x:lanes[l]+random(s)*34-17,y})
 s.ai=[125,74,34][level]+Math.floor(random(s)*32)
}
// Both seats use the same policy in headless matches. Keep a planned
// purchase until it is affordable so cheap cards cannot starve the hand.
function decide(s,t,brain,level){
 if(--brain.ai>0)return
 const h=s.hands[t],enemy=1-t
 const depth=u=>t?u.y:2*mid-u.y
 const threats=s.units.filter(u=>u.t===enemy&&depth(u)<mid+level*27).sort((a,b)=>depth(a)-depth(b))
 const danger=level>0&&threats.length>0
 if(!brain.plan||danger&&!brain.plan.defense){
   let l=danger?threats[0].l:Math.floor(random(brain)*2)
   const towers=s.towers.slice(3*enemy,3*enemy+2)
   if(level===2&&!danger&&towers[0].hp!==towers[1].hp)l=towers[0].hp<towers[1].hp?0:1
   const front=s.units.some(u=>u.t===t&&u.l===l&&u.hp>200)
   let best=-1,p=0
   for(let j=0;j<4;j++){
     const i=h[j],d=deck[i],ranged=d[4]>60
     let score=random(brain)
     if(danger&&d[1]<=s.energy[t])score+=1
     if(level===2){
       if(danger&&i===5)score-=.85
       if(danger&&threats.length>1&&[1,2,8].includes(i))score+=.35
       if(front?ranged:d[2]>=400)score+=.32
     }
     if(score>best){best=score;p=j}
   }
   brain.plan={l,p,defense:danger}
 }
 const {p,l}=brain.plan
 if(deck[h[p]][1]>s.energy[t]){brain.ai=9;return}
 const ranged=deck[h[p]][4]>60
 const y=danger?(ranged?173:255):level===2?(ranged?247:306):250+random(brain)*48
 brain.plan=null
 brain.ai=[125,74,34][level]+Math.floor(random(brain)*32)
 return {t,p,x:lanes[l]+random(brain)*34-17,y:t?y:2*mid-y}
}
// Optional presentation observer. No event consumes a simulation ID or random number.
const observers=new WeakMap()
function observe(s,fn){observers.set(s,fn)}
function restore(s,b,n,a){
 const before=b.hp
 b.hp=Math.min(b.max,b.hp+n)
 if(b.hp>before)observers.get(s)?.(b,a,b.hp-before)
}
function hurt(s,b,n,a){
 if(!b.hp)return
 const before=b.hp
 b.hp=Math.max(0,b.hp-n);b.hit=.13
 if(b.hp<before)observers.get(s)?.(b,a,b.hp-before)
 if(!b.hp)fx(s,b,'death',20,b.tower?'파괴!':'')
}
// Short-lived effects live in the authoritative timeline. Delayed attacks
// do not depend on the caster still being on the battlefield.
function launch(s,a,b){
 if(b.tower||!b.hp)return
 const len=dist(a,b)||1,dx=(b.x-a.x)/len,dy=(b.y-a.y)/len
 b.push={dx,dy,left:9,hit:[],team:a.t}
 b.stun=Math.max(b.stun,.55)
 fx(s,a,'blast',10,'',b)
}
function push(s,u){
 const p=u.push,step=p.left*.98
 u.x+=p.dx*step;u.y+=p.dy*step
 for(const v of s.units){
   if(!v.hp||v===u||v.t===p.team||p.hit.includes(v.id)||dist(u,v)>26)continue
   p.hit.push(v.id)
   hurt(s,v,combat.collision,{t:p.team,i:8});v.stun=Math.max(v.stun,.4)
   const side=(v.x-u.x)*p.dy-(v.y-u.y)*p.dx<0?-1:1
   v.x+=side*p.dy*12;v.y-=side*p.dx*12
   fx(s,v,'impact',8).i=8
 }
 if(!--p.left)u.push=null
}
function pulse(s,f,all){
 const ice=f.kind==='frost',quake=f.kind==='quake'
 const radius=ice?58:quake?72:54
 for(const v of all){
   if(!v.hp||v.t===f.t)continue
   const r=dist(v,f)
   if(r>radius||ice&&r<18)continue
   hurt(s,v,ice?combat.frost:quake?combat.quake:combat.spin,f)
   if(!v.tower){
     if(ice)v.root=1.4
     else if(quake)v.slow=Math.max(v.slow,1.1)
   }
   fx(s,v,'impact',7).i=f.i
 }
 const ring=fx(s,f,'wave',12)
 ring.radius=radius
}
function resolveHeroic(s,f,all){
 const owner=all.find(u=>u.id===f.owner&&u.hp)
 if(f.kind==='seal'){
   for(const u of all)if(u.t!==f.t&&u.hp&&!u.tower&&dist(u,f)<=49){
     hurt(s,u,combat.sealDamage,f);u.stun=Math.max(u.stun,1)
   }
   fx(s,f,'wave',12).radius=49
 }else if(f.kind==='doom'&&owner){
   hurt(s,owner,Math.min(combat.executeCap,Math.round((owner.max-owner.hp)*.5)),f)
   fx(s,owner,'impact',10).i=f.i
 }else if(f.kind==='heal'&&owner){
   restore(s,owner,combat.heal,f)
   fx(s,owner,'wave',12).radius=28
 }else if(f.kind==='volley'&&owner){
   const nearby=all.filter(v=>v.hp&&v.t!==f.t&&dist(v,owner)<140)
   if(nearby.length){
     const victim=nearby[(f.end-s.frame)/6%nearby.length]
     Object.assign(fx(s,owner,'shot',5,'',victim),{target:victim.id,power:combat.volleyDamage,special:false})
   }
 }
}
// Opt-in solo variant. No changes to the default rules or bot decisions.
function role(i){return deck[i][4]>60?2:deck[i][2]>500?0:1}
function cross(s,a){
 if(a.crossed||Math.abs(a.y-mid)>=14||Math.abs(a.x-lanes[a.l])>18)return
 a.crossed=true
 const source={i:-2,t:a.t}
 switch(s.variant){
  case 1:
   fx(s,a,'wave',18,'용암 −22').i=1
   hurt(s,a,22,{i:-2,t:1-a.t})
   break
  case 2:
   fx(s,a,'wave',21,'빙결').i=10
   a.slow=Math.max(a.slow,1.2)
   break
  case 3:
   restore(s,a,45,source)
   fx(s,a,'wave',18,'회복의 샘').i=0
   break
  case 4:
   fx(s,a,'wave',18).i=2
   a.l=1-a.l;a.x=420-a.x
   fx(s,a,'spawn',18,'차원 이동').i=2
   break
 }
}
function impact(s,all,a,b,power,special){
 if(!b||!b.hp)return
 const i=a.i
 if(s.variant!=null&&i>=0&&!b.tower){
  const advantage=(role(i)+1)%3===role(b.i)
  const support=s.units.some(u=>u.t===a.t&&u.hp&&role(u.i)!==role(i)&&dist(u,b)<80)
  power=Math.round(power*(1+(advantage?.10:0)+(support?.05:0)))
 }
 const mark=fx(s,b,'impact',10)
 mark.t=a.t;mark.i=i;mark.special=special
 const damage=special?Math.round(power*combat.multiplier[i]):power
 const execute=modern&&special&&i===4&&!b.tower
 hurt(s,b,execute?power:damage,a)
 if(modern&&special){
   if(i===2){
     const seal=fx(s,b,'seal',16)
     seal.t=a.t;seal.i=i
     if(!b.tower)b.slow=1.7
     return
   }
   if(execute){fx(s,a,'doom',18,'',b).owner=b.id;return}
   if(i===6){fx(s,a,'volley',13).owner=a.caster;return}
   if(i===7){
     const allies=s.units.filter(u=>u.t===a.t&&u.hp)
     const patient=allies.reduce((v,u)=>u.max-u.hp>v.max-v.hp?u:v,a)
     fx(s,a,'heal',18,'',patient).owner=patient.id
     return
   }
   if(i===8){launch(s,a,b);return}
   if(i===9||i===11){
     const field=fx(s,a,i===9?'spin':'quake',i===9?21:49)
     field.period=i===9?10:24
     return
   }
   if(i===10){
     const ring=fx(s,b,'frost',27)
     ring.i=i;ring.t=a.t
     return
   }
 }
 if(!b.tower&&i===2)b.slow=1.7
 if(i===7&&a.hp)restore(s,a,special?95:22,a)
 if(i!==1&&!special)return
 const radius=special?[49,65,49,58,0,70,90,0,56][i]:43
 if(!radius)return
 let count=0
 for(const u of all){
   if(u.t===a.t||u.hp<=0||dist(u,b)>radius)continue
   if(modern&&special&&i===3&&u.tower)u.cd=Math.max(u.cd,combat.towerLock)
   if(special&&!u.tower){
     if(modern&&i===0)u.stun=Math.max(u.stun,combat.leapStun)
     if(modern&&i===5){
       const len=dist(u,b)||1
       u.x+=(u.x-b.x)*15/len;u.y+=(u.y-b.y)*15/len
     }
     if(i===2)u.stun=1
     if(i===8)u.stun=Math.max(u.stun,.8)
     if(i===3)u.slow=2
   }
   if(u===b)continue
   if(i===6){
     if(count++===2)break
     fx(s,b,'shot',4,'',u).i=i
   }
   hurt(s,u,Math.round(damage*.6),a)
 }
}
function release(s,all,a,b){
 if(!a.tower)turn(a,b.x-a.x,b.y-a.y)
 const power=a.tower?(a.big?53:36):deck[a.i][3]
 const special=!a.tower&&++a.hits%3===0
 if(!a.tower){
   a.pose=special?5:3;a.recover=timing(a.i,special).recover
   if(special)fx(s,a,'skill',22,skills[a.i][0],b)
 }
 if(a.tower||deck[a.i][4]>60){
   const speed=a.tower?13:timing(a.i,special).speed
   const f=fx(s,a,'shot',Math.max(3,Math.ceil(dist(a,b)/speed)),'',b)
   Object.assign(f,{target:b.id,power,special})
   if(modern&&special&&a.i===6)f.caster=a.id
 }else impact(s,all,a,b,power,special)
}
// Clockwise from the viewer's perspective: front, right, back, left.
// A narrow dead band prevents oscillation on diagonal paths.
function turn(a,dx,dy){
 const x=Math.abs(dx),y=Math.abs(dy)
 if(x+y<.01)return
 const sideways=x>y*1.08||(x>=y*.92&&a.facing%2===1)
 a.facing=sideways?(dx>0?1:3):(dy>0?0:2)
}
function walk(s,a,goal){
 let x=goal.x,y=goal.y
 const dir=Math.sign(y-a.y),bridge=lanes[a.l]
 // Approach the near bank first, then cross inside the selected bridge.
 if((a.y-mid)*dir<20&&(y-mid)*dir>-20){
   if((a.y-mid)*dir<=-20&&Math.abs(a.x-bridge)>13){
     x=bridge;y=mid-dir*24
   }else if((y-mid)*dir>=20){
     x=bridge;y=mid+dir*24
   }
 }
 // A direct heading into a friendly tower can pin a unit against its wall.
 // Steer around its edge if the path ahead intersects the tower footprint.
 for(const obstacle of s.towers){
   if(!obstacle.hp||obstacle===goal)continue
   const r=obstacle.big?36:26
   if(dist(a,obstacle)>r+6)continue
   const rx=obstacle.x-a.x,ry=obstacle.y-a.y
   const vx=x-a.x,vy=y-a.y,d=Math.sqrt(vx*vx+vy*vy)
   if(!d||rx*vx+ry*vy<=0)continue
   const cross=(rx*vy-ry*vx)/d
   if(Math.abs(cross)>=r)continue
   const sign=Math.sign(cross)||1
   x=obstacle.x-sign*ry;y=obstacle.y+sign*rx
   break
 }
 const speed=deck[a.i][5]*(a.slow>0?.48:1)/hz
 const dx=x-a.x,dy=y-a.y,len=Math.max(speed,Math.sqrt(dx*dx+dy*dy))
 a.x+=dx*speed/len;a.y+=dy*speed/len
 turn(a,dx,dy)
 a.walk+=speed;a.pose=Math.floor(a.walk/6)%2
}
function act(s,a,all){
 if(!a.hp)return
 if(a.stun>0){a.wind=0;a.pose=0;return}
 if(a.cd>0)a.cd--
 if(a.tower&&a.cd>0)return
 if(a.recover>0){a.recover--;return}
 const d=deck[a.i],range=a.tower?149:d[4]
 if(a.wind){
   if(--a.wind===0){
     const target=all.find(b=>b.id===a.target)
     if(target&&target.hp&&dist(a,target)<=range+18+(target.tower?17:0))release(s,all,a,target)
     else{a.pose=0;a.cd=3}
   }
   return
 }
 let enemy,near=Infinity
 for(const b of (a.tower?s.units:all)){
   if(!b.hp||a.t===b.t||(a.tower&&b.tower)||(a.i===5&&!b.tower))continue
   const r=dist(a,b)-(b.tower?17:0)
   if(r<near&&r<=Math.max(85,range)){near=r;enemy=b}
 }
 if(near<=range){
   if(!a.tower)turn(a,enemy.x-a.x,enemy.y-a.y)
   if(!a.tower)a.pose=0
   if(!a.cd){
     a.cd=a.tower?28:Math.round(d[6]*hz)
     if(a.tower)release(s,all,a,enemy)
     else{
       const charge=a.hits%3===2
       a.target=enemy.id;a.pose=charge?4:2;a.wind=timing(a.i,charge).prepare
     }
   }
 }else if(!a.tower){
   const base=(1-a.t)*3,lane=s.towers[base+a.l]
   if(a.root>0){a.pose=0;return}
   walk(s,a,enemy||(lane.hp?lane:s.towers[base+2]))
 }
}
function settle(s){
 const units=s.units
 for(let i=0;i<units.length;i++){
   const a=units[i]
   for(let j=i+1;j<units.length;j++){
     const b=units[j],d=dist(a,b)
     if(d>=22)continue
     const force=Math.min(1,(22-d)/2)
     const dx=d?(a.x-b.x)*force/d:1,dy=d?(a.y-b.y)*force/d:0
     a.x+=dx;a.y+=dy;b.x-=dx;b.y-=dy
   }
   for(const tower of s.towers){
     if(!tower.hp)continue
     const d=dist(a,tower),r=tower.big?36:26
     if(d<r){
       a.x=tower.x+(d?(a.x-tower.x)/d:1)*r
       a.y=tower.y+(d?(a.y-tower.y)/d:0)*r
     }
   }
   a.x=clamp(a.x,24,396);a.y=clamp(a.y,89,605)
   const bridge=lanes[a.l]
   if(Math.abs(a.y-mid)<19)a.x=clamp(a.x,bridge-16,bridge+16)
   if(s.runes[a.l]&&Math.abs(a.y-mid)<14&&Math.abs(a.x-bridge)<18){
     s.runes[a.l]=false
     const gain=s.variant===0?3:2
     s.energy[a.t]=Math.min(10,s.energy[a.t]+gain);fx(s,a,'rune',24,'+'+gain)
   }
 }
}
function score(s,t){
 return s.towers.reduce((n,b)=>b.t===t&&b.hp?n+b.hp+4000+(b.big?20000:0):n,0)
}
function step(s,commands=[]){
 if(s.result!==null)return s
 s.frame++;s.time=(duration-s.frame)/hz
 for(const cmd of commands)deploy(s,cmd)
 if(s.frame%750===0)s.runes=[true,true]
 for(let t=0;t<2;t++){
   const rate=t&&!s.controller&&s.difficulty>=0?[.72,.9,1][s.difficulty]:1
   s.energy[t]=Math.min(10,s.energy[t]+rate/(hz*(s.time<=45?1.22:2.44)))
 }
 if(!s.controller&&s.difficulty>=0){
   if(legacy)legacyBot(s)
   else deploy(s,decide(s,1,s,s.difficulty))
 }
 const all=s.units.concat(s.towers)
 for(const u of all){
   if(u.root>0)u.root=Math.max(0,u.root-1/hz)
   if(u.push&&u.hp)push(s,u)
   u.hit=Math.max(0,u.hit-1/hz);u.stun=Math.max(0,u.stun-1/hz);u.slow=Math.max(0,u.slow-1/hz)
 }
 for(const f of s.fx){
   f.age=f.life-(f.end-s.frame)/hz
   const remaining=f.end-s.frame
   if(modern&&(f.owner||f.kind==='seal')&&(f.kind==='volley'?remaining%6===0:!remaining))resolveHeroic(s,f,all)
   if((f.kind==='frost'&&!remaining)||(f.period&&remaining%f.period===0))pulse(s,f,all)
   if(f.target){
     const b=all.find(u=>u.id===f.target)
     if(b){f.u=b.x;f.v=b.y}
     if(f.end===s.frame)impact(s,all,f,b,f.power,f.special)
   }
 }
 s.fx=s.fx.filter(f=>f.end>s.frame)
 for(const a of all)act(s,a,all)
 if(s.variant!=null)for(const a of s.units)if(a.hp)cross(s,a)
 s.units=s.units.filter(u=>u.hp>0)
 settle(s)
 if(s.time<=0||!s.towers[2].hp||!s.towers[5].hp){
   const delta=score(s,0)-score(s,1)
   s.result=delta===0?2:delta>0?0:1
 }
 return s
}
return {version,basic,timing,observe,combat,heroicText,decide,create,step,deck,skills,defaultOrder,validOrder}
}
globalThis.Rune=rules()
globalThis.Rune.legacy=rules(8)
globalThis.Rune.v9=rules(9)
globalThis.Rune.v10=rules(10)
globalThis.Rune.v11=rules(11)
if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.Rune
})()
