'use strict'
const assert=require('node:assert/strict')
const current=require('./sim')
const {v10,deck,combat,create,step}=current
assert.deepEqual(v10.deck,require('./reviews/twelve/final.json').deck)
assert.deepEqual(current.v9.deck,require('./reviews/balance/final.json').deck)
for(let i=0;i<12;i++){
 const d=deck[i]
 assert.equal(d[1],v10.deck[i][1])
 assert.equal(d[5],v10.deck[i][5])
 assert.equal(d[6],v10.deck[i][6])
 assert(!/undefined|NaN/.test(current.heroicText(i)))
 const order=[i,...deck.map((_,j)=>j).filter(j=>i!==j).slice(0,7)]
 for(const [sim,third] of [[current,true],[current,false],[v10,true]]){
   const s=sim.create(30,-1,[order])
   sim.step(s,[{t:0,p:0,x:210,y:420}])
   const a=s.units[0]
   s.units=[a];s.towers.forEach(t=>t.cd=500)
   assert.equal(a.hp,sim.deck[i][2])
   const tower=s.towers[5]
   tower.x=a.x+34;tower.y=a.y
   a.cd=0;a.hits=third?2:0
   const hp=tower.hp
   sim.step(s)
   assert.equal(a.pose,third?4:2)
   for(let n=0;n<20&&tower.hp===hp;n++)sim.step(s)
   const amount=third?Math.round(sim.deck[i][3]*sim.combat.multiplier[i]):sim.deck[i][3]
   assert.equal(hp-tower.hp,amount,'initial damage '+d[0])
 }
}
assert.equal(combat.collision,72)
assert.equal(v10.combat.collision,65)
console.log('PASS 36 basic, heroic and archived damage cases')
