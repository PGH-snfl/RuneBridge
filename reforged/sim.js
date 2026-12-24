// Rune Bridge. No wall clock, DOM, network or shared random state.
// All locations refer to the feet of the actor. One step is 1/30 second.
;(function(){
'use strict'
// name, cost, health, damage, reach, speed, attack interval, description
const deck=[
 ['실바',2,125,24,27,51,.72,'쌍둥이 사냥꾼이 함께 돌진'],
 ['라칸',3,173,53,99,33,1.2,'화염으로 주변까지 공격'],
 ['세린',4,220,46,116,32,1.1,'적의 움직임을 늦춤'],
 ['에단',5,680,75,33,23,1.25,'아군을 지키는 중갑 기사'],
 ['이서',3,264,45,29,65,.7,'빠른 근접 연속 공격'],
 ['오르칸',6,820,112,34,21,1.42,'타워만 노리는 거인'],
 ['네리아',3,154,38,128,37,.88,'먼 거리에서 정밀 사격'],
 ['베른',4,295,49,32,42,.95,'공격할 때마다 체력 회복']]
const skills=[
 ['잎바람','주변 적에게 회오리 피해'],
 ['불꽃 폭풍','폭발 범위와 피해 증가'],
 ['별의 봉인','주변 적을 1초간 기절'],
 ['빙결 참격','주변 적을 2초간 둔화'],
 ['홍련 섬광','단일 적에게 2.5배 피해'],
 ['지각 붕괴','타워 강타와 주변 충격파'],
 ['해일 화살','최대 세 대상에게 연쇄 피해'],
 ['핏빛 달','강화 공격 후 체력 95 회복']
]
const lanes=[97,323], hz=30, mid=347, duration=150*hz
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
const dist=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2)
const random=s=>(s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296
function create(seed=1,difficulty=1,orders=[]){
 const s={seed:seed>>>0,difficulty,units:[],towers:[],energy:[6,difficulty===0?5:6],
   hands:[],runes:[true,true],frame:0,time:150,result:null,fx:[],next:1,ai:48}
 for(let t=0;t<2;t++){
   let h=orders&&orders[t]
   if(!Array.isArray(h)||h.length!==8||new Set(h).size!==8||!h.every(i=>Number.isInteger(i)&&i>=0&&i<8))
     h=t?[0,1,2,3,4,5,6,7]:[3,1,0,2,4,6,5,7]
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
      hit:0,hits:0,pose:0,facing:t?0:2,walk:0,wind:0,recover:0}
   s.units.push(u);fx(s,u,'spawn',14)
 }
}
function bot(s){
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
function hurt(s,b,n){
 if(!b.hp)return
 b.hp=Math.max(0,b.hp-n);b.hit=.13
 if(!b.hp)fx(s,b,'death',20,b.tower?'파괴!':'')
}
function impact(s,all,a,b,power,special){
 if(!b||!b.hp)return
 const i=a.i
 const mark=fx(s,b,'impact',10)
 mark.t=a.t;mark.i=i;mark.special=special
 const damage=special?Math.round(power*[1.4,1.65,1.2,1.4,2.5,1.8,1.55,1.6][i]):power
 hurt(s,b,damage)
 if(!b.tower&&i===2)b.slow=1.7
 if(i===7&&a.hp)a.hp=Math.min(a.max,a.hp+(special?95:22))
 if(i!==1&&!special)return
 const radius=special?[49,65,49,58,0,70,90,0][i]:43
 if(!radius)return
 let count=0
 for(const u of all){
   if(u.t===a.t||u.hp<=0||dist(u,b)>radius)continue
   if(special&&!u.tower){
     if(i===2)u.stun=1
     if(i===3)u.slow=2
   }
   if(u===b)continue
   if(i===6){
     if(count++===2)break
     fx(s,b,'shot',4,'',u).i=i
   }
   hurt(s,u,Math.round(damage*.6))
 }
}
function release(s,all,a,b){
 if(!a.tower)turn(a,b.x-a.x,b.y-a.y)
 const power=a.tower?(a.big?53:36):deck[a.i][3]
 const special=!a.tower&&++a.hits%3===0
 if(!a.tower){
   a.pose=special?5:3;a.recover=special?10:6
   if(special)fx(s,a,'skill',22,skills[a.i][0],b)
 }
 if(a.tower||deck[a.i][4]>60){
   const f=fx(s,a,'shot',Math.max(3,Math.ceil(dist(a,b)/13)),'',b)
   Object.assign(f,{target:b.id,power,special})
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
 for(const b of all){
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
       a.target=enemy.id;a.pose=charge?4:2;a.wind=charge?10:5
     }
   }
 }else if(!a.tower){
   const base=(1-a.t)*3,lane=s.towers[base+a.l]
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
     s.energy[a.t]=Math.min(10,s.energy[a.t]+2);fx(s,a,'rune',24,'+2')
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
   const rate=t&&s.difficulty>=0?[.72,.9,1][s.difficulty]:1
   s.energy[t]=Math.min(10,s.energy[t]+rate/(hz*(s.time<=45?1.22:2.44)))
 }
 if(s.difficulty>=0)bot(s)
 const all=s.units.concat(s.towers)
 for(const u of all){
   u.hit=Math.max(0,u.hit-1/hz);u.stun=Math.max(0,u.stun-1/hz);u.slow=Math.max(0,u.slow-1/hz)
 }
 for(const f of s.fx){
   f.age=f.life-(f.end-s.frame)/hz
   if(f.target){
     const b=all.find(u=>u.id===f.target)
     if(b){f.u=b.x;f.v=b.y}
     if(f.end===s.frame)impact(s,all,f,b,f.power,f.special)
   }
 }
 s.fx=s.fx.filter(f=>f.end>s.frame)
 for(const a of all)act(s,a,all)
 s.units=s.units.filter(u=>u.hp>0)
 settle(s)
 if(s.time<=0||!s.towers[2].hp||!s.towers[5].hp){
   const delta=score(s,0)-score(s,1)
   s.result=delta===0?2:delta>0?0:1
 }
 return s
}
globalThis.Rune={create,step,deck,skills}
if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.Rune
})()
