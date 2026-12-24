'use strict'
import assert from "node:assert";import "./sim.js"
const {create,step,deck,skills,combat}=globalThis.Rune
const cmd={t:0,p:0,x:97,y:402}
const idle=(s,n)=>{for(let j=0;j<n;j++)step(s)}
assert.strictEqual(deck.length,12)
assert.strictEqual(skills.length,12)
{
 const s=create(1,-1)
 step(s,[null,...[{t:2},{p:4},{x:NaN},{x:0},{y:376},{t:1},{p:2.1}].map(a=>({...cmd,...a}))])
 assert(!s.units.length)
 step(s,[cmd,cmd])
 assert.strictEqual(s.units.length,1)
 assert.strictEqual(s.hands[0][7],8)
 assert(s.energy[0]<2)
 idle(s,448)
 assert(!s.runes[0])
 idle(s,300)
 assert(s.runes[0])
}
for(const t of [0,1])for(const x of [24,97,210,323,396]){
 const s=create(2,-1,[[3,1,0,2,4,6,5,7],[3,1,0,2,4,6,5,7]])
 step(s,[{t,p:0,x,y:t?89:605}])
 for(let j=0;j<800;j++){
   step(s)
   for(const a of s.units){
     if(Math.abs(a.y-347)<19)assert(Math.abs(a.x-[97,323][a.l])<=16)
   }
 }
 assert(s.towers.some(a=>a.t!==t&&a.hp<a.max),'route '+x+' team '+t)
}
for(let i=0;i<deck.length;i++){
 const s=create(3,-1,[[i,...deck.map((_,k)=>k).filter(k=>k!==i).slice(0,7)]])
 const seen=new Set()
 step(s,[cmd])
 for(const a of s.units)a.hp=a.max=2000
 let projectile=false,skill=false
 for(let n=0;n<500;n++){
   step(s)
   for(const a of s.units)seen.add(a.pose)
   if(!projectile&&s.fx.some(f=>f.kind==='shot'&&f.i===i)){
     assert.strictEqual(s.towers[3].hp,950)
     projectile=true
   }
   if(s.fx.some(f=>f.kind==='skill'&&f.i===i))skill=true
 }
 assert.strictEqual(seen.size,6,'poses '+i+' '+[...seen])
 assert(skill)
 assert.strictEqual(projectile,deck[i][4]>60)
 assert(s.towers[3].hp<950)
}
for(const level of [0,1,2]){
 const a=create(123,level),b=create(123,level)
 for(let j=0;j<4500;j++){
   const cmds=j%75===0?[{...cmd,p:(j/75)%4}]:[]
   step(a,cmds);step(b,cmds)
   if(j%75===0)assert.deepStrictEqual(a,b)
 }
 assert.deepStrictEqual(a,b)
 assert.notStrictEqual(a.result,null)
}
const tie=create(4,-1)
idle(tie,4600)
assert.strictEqual(tie.result,2)
assert.strictEqual(tie.frame,4500)
const win=create(4,-1)
win.towers[5].hp=0
step(win)
assert.strictEqual(win.result,0)
console.log('PASS: commands, runes, 10 routes, 72 poses, 12 skills, missile delay, seeded AI replay, results')
// Walking and combat headings must be derived in world coordinates.
for(const [dx,dy,dir] of [[0,1,0],[1,0,1],[0,-1,2],[-1,0,3]]){
 for(let i=0;i<deck.length;i++){
 const s=create(88,-1,[[i,...deck.map((_,k)=>k).filter(k=>k!==i).slice(0,7)]])
 step(s,[{t:0,p:0,x:195,y:427}])
 const u=s.units[0]
 s.units=[u];u.cd=0
 const target=s.towers[3]
 target.x=u.x+dx*32;target.y=u.y+dy*32;target.hp=9000
 for(let hit=0;hit<3;hit++){
 u.cd=0;u.recover=0
 step(s)
 assert.strictEqual(u.facing,dir)
 assert.strictEqual(u.pose,hit===2?4:2)
 idle(s,u.wind)
 assert.strictEqual(u.pose,hit===2?5:3)
 assert.strictEqual(u.facing,dir)
 }
 }
}
console.log('PASS: 12 heroes x 4 attack and skill headings')
// Third hit catches a nearby unit but not its tower or a friendly unit.
{
 const s=create(8,-1)
 step(s,[cmd])
 const m=s.units[0]
 assert.equal(m.i,8)
 const enemy={...m,id:1001,t:1,x:m.x+26,cd:50}
 const second={...enemy,id:1002,x:enemy.x+44}
 const friend={...second,id:1003,t:0,x:m.x}
 const far={...enemy,id:1004,x:m.x+120}
 s.units.push(enemy,second,friend,far)
 m.hits=2;m.wind=1;m.pose=4;m.target=enemy.id
 step(s)
 assert.equal(enemy.hp,enemy.max-Math.round(deck[8][3]*combat.multiplier[8]))
 assert.equal(enemy.stun,.55)
 idle(s,6)
 assert(enemy.x>m.x+48)
 assert.equal(second.hp,second.max-combat.collision)

 assert(second.stun>0)
 assert.equal(friend.stun,0)
 assert.equal(far.stun,0)
 assert(s.fx.some(f=>f.label==='초강타'))
 idle(s,25)
 assert.equal(enemy.stun,0)
 console.log('PASS Muradin third hit, knockback collision and timed stun')
}
// Every reserve slot must rotate, and defenders must save for expensive units.
const seenReserves=new Set()
for(let seed=0;seed<60;seed++){
 const s=create(seed,1)
 assert(globalThis.Rune.validOrder(s.hands[1]))
 for(let i=0;i<12;i++)if(!s.hands[1].includes(i))seenReserves.add(i)
}
assert.equal(seenReserves.size,12)
for(let t=0;t<2;t++){
 const s=create(52,-1),brain={seed:75,ai:1,plan:{l:0,p:0,defense:false}}
 s.hands[t]=[5,0,1,2,3,4,6,7]
 s.energy[t]=3
 const {decide}=globalThis.Rune
 for(let n=0;n<260;n++)step(s,[decide(s,t,brain,1)])
 assert(s.units.some(u=>u.i===5&&u.t===t))
}
console.log('PASS reserve rotation and planned spending for either side')
// Isolated target and witness. Neither can attack during each observation.
for(const i of [0,1,2,3,4,5,6,7,9,10,11]){
 const s=create(8,-1,[[i,...deck.map((_,j)=>j).filter(j=>j!==i).slice(0,7)]])
 step(s,[{...cmd,x:210,y:425}])
 const a=s.units[0]
 s.towers.forEach(t=>t.cd=300)
 s.units=[a]
 a.hp-=110;a.hits=2;a.wind=1;a.pose=4;a.cd=120
 const enemy={...a,id:501,i:4,t:1,x:a.x+25,hp:500,max:600,wind:0,cd:120}
 const witness={...enemy,id:502,y:a.y+34}
 s.units.push(enemy,witness)
 if(i===3||i===5){
   s.towers[3].x=enemy.x;s.towers[3].y=enemy.y;s.towers[3].cd=1
   s.units.splice(1,1);a.target=s.towers[3].id
 }else a.target=enemy.id
 const hp=a.hp
 step(s)
 if(i===3)assert(s.towers[3].cd>=16)
 if(i===5)assert(witness.y>a.y+40)
 if(i===0)assert(witness.stun>0)
 if(i===7){idle(s,18);assert.equal(a.hp,hp+combat.heal)}
 if(i===4){idle(s,18);assert.equal(enemy.hp,500-45-73)}
 if(i===2){idle(s,19);assert(witness.stun>0)}
 if(i===10){idle(s,30);assert(witness.root>0&&!enemy.root)}
 if(i===6||i===1){idle(s,23);assert(witness.hp<500)}
 if(i===9||i===11){
   idle(s,i===9?21:49)
   assert.equal(witness.hp,500-3*(i===9?combat.spin:combat.quake))
   if(i===11)assert(witness.slow>0)
 }
}
console.log('PASS delayed, radial, healing and multi-hit heroics')
for(let id=0;id<5;id++){
 const s=create(7,-1)
 s.variant=id
 step(s,[{p:0,x:97,y:377,t:0}])
 const u=s.units[0];u.hp=500;u.y=350
 step(s)
 assert.ok([s.energy[0]>3.99,u.hp===478,u.slow===1.2,u.hp===545,u.l===1][id])
 step(s)
 assert.ok(u.crossed)
 if(id===4)assert.equal(u.l,1)
 if(id===1)assert.equal(u.hp,478)
}
{
 const trial=(variant,withAlly)=>{
  const s=create(7,-1,[[3,0,4,6,5,1,7,2],[4,0,3,6,2,5,1,7]])
  if(variant)s.variant=0
  step(s,[{p:0,x:97,y:394,t:0},{p:0,x:97,y:304,t:1}])
  const [a,b]=s.units
  a.y=361;b.y=333;a.wind=1;a.target=b.id
  if(withAlly)s.units.push({...a,id:s.next++,i:6,wind:0,cd:40,y:389})
  const hp=b.hp;step(s);return hp-b.hp
 }
 assert.equal(trial(false,true),deck[3][3])
 assert.equal(trial(true,false),Math.round(deck[3][3]*1.1))
 assert.equal(trial(true,true),Math.round(deck[3][3]*1.15))
}
console.log('PASS all five map options, matchups and synergy')

// One real tower per hero. Verify both normal strikes, exactly one ultimate,
// actual damage time vs. projectile travel, and rearming for the next attack.
for(let i=0;i<deck.length;i++){
 const s=create(17,-1,[[i,...deck.map((_,j)=>j).filter(j=>j!==i).slice(0,7)]])
 step(s,[cmd])
 const a=s.units[0],b=s.towers[3]
 s.units=[a]
 for(const t of s.towers)t.cd=999
 b.x=a.x;b.y=a.y-deck[i][4];b.hp=b.max=10000
 a.cd=0
 const releases=[],specials=new Set()
 const profile=Rune.basic[i]
 assert.equal(!!profile.speed,deck[i][4]>60)
 while(a.hits<4&&s.frame<260){
  const hits=a.hits,hp=b.hp
  step(s)
  if(a.hits===hits){
   if(hits===0)assert.equal(b.hp,hp)
   continue
  }
  releases.push(s.frame)
  const ult=a.hits===3
  assert.equal(a.pose,ult?5:3)
  assert.equal(a.recover,Rune.timing(i,ult).recover)
  for(const f of s.fx)if(f.kind==='skill'){
   assert.equal(f.label,skills[i][0]);specials.add(f.id)
  }
  if(a.hits<=2){
   if(profile.speed){
    const ticks=Math.max(3,Math.ceil(deck[i][4]/profile.speed))
    const shot=s.fx.find(f=>f.kind==='shot'&&f.target===b.id)
    assert.equal(shot.end-s.frame,ticks)
    idle(s,ticks-1);assert.equal(b.hp,hp);step(s)
   }
   assert.equal(hp-b.hp,deck[i][3],deck[i][0])
  }
 }
 const cadence=Math.round(deck[i][6]*30)
 assert.deepEqual(releases,[0,1,2,3].map(n=>2+cadence*n+Rune.timing(i,n===2).prepare))
 assert.equal(specials.size,1)
}
console.log('PASS 12 heroes, normal-normal-ultimate-normal, contact times and projectile travel')
