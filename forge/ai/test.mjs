import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {game,shuffled} from './arena.mjs'
import {view,actions,scores,rng,agent} from './policy.js'
import {opponent,modelId} from './opponent.js'
import model from './model.js'

const deck=game.deck
const guard=(items,limit)=>new Proxy(items,{get(arr,k){
 if(Number(k)>=limit)throw Error('read hidden information')
 return arr[k]
}})
const test=game.create(1,2,[],modelId)
test.frame=498;test.time=150-test.frame/30
test.hands[1]=[11,10,9,6,0,3,4,1]
test.hands[1]=guard(test.hands[1],4)
for(const array of [test.hands,test.energy]){
 Object.defineProperty(array,0,{get(){throw Error('read enemy secrets')}})
}
const scenarios=['clear','enemyLeft','enemyRight','allyLeft','allyRight','runeLeft','runeRight']
const examples=[]
for(const [k,scenario] of scenarios.entries()){
 const l=(k-1)%2
 test.units=k>=1&&k<=4?[{i:5,x:l?323:97,y:k>2?374:291,l,t:+(k>2),hp:980,hits:2}]:[]
 test.runes=[k===5,k===6]
 const cmd=opponent(deck,1,2)(test,1)
 examples.push({scenario,card:cmd?deck[test.hands[1][cmd.p]][0]:null,command:cmd})
}
assert.equal(examples[0].command,null)
for(let i=1;i<7;i++)assert.equal(examples[i].command.x,i%2?97:323)
assert.notEqual(examples[1].card,examples[3].card)
assert.notEqual(examples[1].command.y,examples[3].command.y)
const seen=new Set(),random=rng(3729)
let tested=0
for(let i=0;i<600;i++){
 const s=game.create(i,-1,[shuffled(random),shuffled(random)])
 s.frame=48+15*i;s.time=Math.max(1,150-s.frame/30)
 const t=i%2,level=i%3
 if(i%6===0||i%6===1)s.variant=4
 s.energy[t]=random()*10
 s.units=[0,1].map(l=>({l,i:i%12,x:l?323:97,y:t?280:414,hp:120,hits:i%3,t:1-t}))
 const v=view(s,t),{options,rows}=actions(v,deck)
 const w=s.variant===4?model.portalWeights:model.weights
 assert.ok(scores(rows,w).every(Number.isFinite))
 const actual=opponent(deck,i,level)(s,t)
 const expected=agent(deck,w,rng(i^0x2545ab61),model.temperature[level])(s,t)
 assert.deepEqual(actual,expected)
 for(const a of options.slice(1)){
  const y=t?694-a.y:a.y
  assert.ok(a.t===t&&a.p>=0&&a.p<4&&a.x>=24&&a.x<=396&&y>=377&&y<=605)
  const card=v.hand[a.p]
  assert.ok(deck[card][1]<=v.energy)
  seen.add(card);tested++
 }
}
assert.equal(seen.size,12)
const report={model:modelId,seat:1,seed:1,frame:test.frame,energy:test.energy[1],hand:test.hands[1].slice(0,4).map(i=>deck[i][0]),examples,tested,heroes:seen.size}
writeFileSync('reviews/ai/behavior.json',JSON.stringify(report,null,2)+'\n')
console.log('PASS',tested,'legal actions, 12 heroes, guarded inputs, situational decisions')
