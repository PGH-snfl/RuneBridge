'use strict'
const assert=require('assert')
const {create,step,deck,skills}=require('./sim.js')
const cmd={t:0,p:0,x:97,y:402}
const idle=(s,n)=>{for(let j=0;j<n;j++)step(s)}
assert.strictEqual(deck.length,8)
assert.strictEqual(skills.length,8)
{
 const s=create(1,-1)
 step(s,[null,...[{t:2},{p:4},{x:NaN},{x:0},{y:376},{t:1},{p:2.1}].map(a=>({...cmd,...a}))])
 assert(!s.units.length)
 step(s,[cmd,cmd])
 assert.strictEqual(s.units.length,1)
 assert.strictEqual(s.hands[0][7],3)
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
for(let i=0;i<8;i++){
 const s=create(3,-1,[[i,...deck.map((_,k)=>k).filter(k=>k!==i)]])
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
console.log('PASS: commands, runes, 10 routes, 48 poses, 8 skills, missile delay, seeded AI replay, results')
// Walking and combat headings must be derived in world coordinates.
for(const [dx,dy,dir] of [[0,1,0],[1,0,1],[0,-1,2],[-1,0,3]]){
 for(let i=0;i<8;i++){
 const s=create(88,-1,[[i,...deck.map((_,k)=>k).filter(k=>k!==i)]])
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
console.log('PASS: 8 heroes x 4 attack and skill headings')
