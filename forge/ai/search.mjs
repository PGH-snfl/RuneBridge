// Offline PUCT search. Branch on the acting player's next two decisions.
// Opponent cards, reserves and energy are sampled, never pulled from the match.
// Use the visit distribution as a soft training target for the portable policy.
import {isMainThread,parentPort} from 'node:worker_threads'
import {readFileSync,writeFileSync} from 'node:fs'
import {game,player,pool,rng,shuffled,value} from './arena.mjs'
import {actions,view,width,scores,interval,opening} from './policy.js'
const sims=36
function probs(z,temp){
 const max=Math.max(...z)
 let total=0
 for(let i=0;i<z.length;i++)total+=(z[i]=Math.exp((z[i]-max)/temp))
 return z.map(x=>x/total)
}
function node(s,t,w){
 const {options,rows}=actions(view(s,t),game.deck)
 const prior=probs(scores(rows,w),1.8)
 return {options,rows,total:0,edges:options.map((a,j)=>({a,p:prior[j],q:0,n:0}))}
}
function pick(root){
 const c=1.4*Math.sqrt(root.total+1)
 let best=-Infinity,out
 for(const edge of root.edges){
  const score=edge.q+c*edge.p/(edge.n+1)
  if(score>best){best=score;out=edge}
 }
 return out
}
function assess(s,t){
 if(s.result!==null)return s.result===2?0:s.result===t?1:-1
 let score=value(s,t)+.11*(s.energy[t]-s.energy[1-t])
 for(const a of s.units){
  const d=game.deck[a.i],advance=(a.t?a.y:694-a.y)/694
  const mass=d[1]*(a.i===0?.5:1)*(.36+.64*a.hp/a.max)
  score+=(a.t===t?1:-1)*mass*(.11+.13*advance)
 }
 return Math.tanh(.68*score)
}
function search(s,t,w,random){
 const root=node(s,t,w)
 // Determinizations share the public root; each owns a separate subtree.
 for(let guess=0;guess<3;guess++){
  const base={...s,hands:[[],[]],energy:[0,0],seed:0}
  const mine=s.hands[t].slice(0,4)
  base.hands[t]=mine.concat(shuffled(random).filter(i=>!mine.includes(i)).slice(0,4))
  base.hands[1-t]=shuffled(random)
  base.energy[t]=s.energy[t];base.energy[1-t]=random()*7+1
  const children=new Map(),seed=Math.floor(random()*2147483647)
  for(let j=0;j<sims/3;j++){
   const copy=structuredClone(base)
   const ally=player({w,temp:.55},seed),enemy=player({w,temp:.9},seed+3)
   const first=pick(root),path=[[root,first]]
   const cmds=[null,null]
   for(let step=0;step<210&&copy.result===null;step++){
    if(step%interval===0){
     if(step===0)cmds[t]=first.a
     else if(step===60){
      if(!children.has(first))children.set(first,node(copy,t,w))
      const child=children.get(first),branch=pick(child)
      cmds[t]=branch.a;path.push([child,branch])
     }else cmds[t]=ally(copy,t)
     cmds[1-t]=enemy(copy,1-t)
     game.step(copy,cmds)
    }else game.step(copy)
   }
   const reward=assess(copy,t)
   for(const [p,e] of path){p.total++;e.q+=(reward-e.q)/++e.n}
  }
 }
 return {rows:root.rows,visits:root.edges.map(e=>e.n/sims)}
}
if(!isMainThread){
 parentPort.on('message',({seed,w,enemy})=>{
  const r=rng(seed),s=game.create(seed,-1,[shuffled(r),shuffled(r)])
  const t=seed%2,a=player({w,temp:1},seed),b=player(enemy,seed+2)
  const cmds=[null,null],out=[]
  let next=opening+Math.floor(r()*400)
  while(s.result===null&&out.length<5){
   if(s.frame>=next&&(s.frame-opening)%interval===0&&s.hands[t].slice(0,4).some(i=>s.energy[t]>=game.deck[i][1])){
    out.push(search(s,t,w,r));next=s.frame+300+Math.floor(r()*380)
   }
   cmds[t]=a(s,t);cmds[1-t]=b(s,1-t)
   game.step(s,cmds)
  }
  parentPort.postMessage(out)
 })
}else{
 const read=file=>JSON.parse(readFileSync('ai/'+file+'.json'))
 const ppo=read('ppo'),ev=read('evolved')
 const w=ppo.snapshots.at(-1).w.slice()
 const team=pool(new URL(import.meta.url))
 const games=Number(process.argv[2]||320)
 try{
 const tasks=Array.from({length:games},(_,i)=>({w,seed:330000000+i*913,enemy:[{},{w,temp:.6},{w:ev.archive[i%7],temp:.2}][i%3]}))
 const data=(await team.run(tasks)).flat()
 const snapshots=[],losses=[]
 for(let epoch=0;epoch<60;epoch++){
  const grad=new Float64Array(width)
  let loss=0
  for(const {rows,visits} of data){
   const p=probs(scores(rows,w),1)
   for(let n=0;n<p.length;n++){
    loss-=visits[n]*Math.log(p[n]+1e-12)
    if(n)for(let k=0;k<width;k++)grad[k]+=(visits[n]-p[n])*rows[n][k]
   }
  }
  losses.push(loss/data.length)
  for(let k=0;k<width;k++)w[k]+=.65*grad[k]/data.length
  if([4,19,59].includes(epoch))snapshots.push({epoch,w:w.slice()})
 }
 const meta={games,positions:data.length,simulations:data.length*sims}
 writeFileSync('ai/search.json',JSON.stringify({...meta,losses,snapshots})+'\n')
 console.log(meta,losses[0],losses.at(-1))
 }finally{team.close()}
}
