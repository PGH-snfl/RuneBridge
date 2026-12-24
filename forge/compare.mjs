// Run from the workspace alongside the archived pixel project.
import assert from 'node:assert/strict'
import './sim.js'
const current=globalThis.Rune.v11
await import('../pixel/sim.js')
const baseline=globalThis.Rune
for(let seed=0;seed<36;seed++){
 const a=baseline.create(seed,seed%3),b=current.create(seed,seed%3)
 current.observe(b,(v,s,n)=>assert.ok(Number.isInteger(n)&&s.t>=0))
 for(let frame=0;frame<4500&&a.result===null;frame++){
  const inputs=frame%24?[]:[{t:0,p:(frame/24)%4,x:frame%48?97:323,y:404}]
  baseline.step(a,inputs);current.step(b,inputs)
  if(frame%30===0)assert.deepEqual(a,b)
 }
 assert.deepEqual(a,b)
}
console.log('PASS preserved v11 replay engine, 36 seeded matches against the previous engine, all 3 difficulty levels')
