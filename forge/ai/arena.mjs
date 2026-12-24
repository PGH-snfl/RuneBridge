import '../sim.js'
import {agent,rng} from './policy.js'
import {Worker} from 'node:worker_threads'
export const game=globalThis.Rune
export {rng} from "./policy.js"
export function shuffled(rand){
 const h=game.deck.map((_,i)=>i)
 for(let n=h.length-1;n>0;n--){const k=rand()*(n+1)|0;[h[n],h[k]]=[h[k],h[n]]}
 return h.slice(0,8)
}
export function player(conf,seed,record){
 const rand=rng(seed)
 if(!conf.w){
  const brain={seed,ai:48}
  return (s,t)=>game.decide(s,t,brain,conf.level??2)
 }
 const choose=agent(game.deck,conf.w,rand,conf.temp,record)
 return conf.every45?(s,t)=>(s.frame-48)%45?null:choose(s,t):choose
}
export function value(s,t){
 const score=b=>b.hp/b.max*(b.big?1.8:1)+(b.hp>0?(b.big?1:.45):0)
 let v=0
 for(const b of s.towers)v+=(t===b.t?1:-1)*score(b)
 return v
}
export function match(a,b,seed,swap=false,map=-1,mirror=false,record){
 const r=rng(seed),A=shuffled(r),B=mirror?A:shuffled(r),t=Number(swap)
 const s=game.create(seed,-1,t?[B,A]:[A,B])
 if(map>=0)s.variant=map
 const first=player(a,seed^0x2545ab61,record),second=player(b,seed^0xfad78331)
 const cmds=[null,null]
 let played=0
 while(s.result===null){
  cmds[t]=first(s,t);cmds[1-t]=second(s,1-t)
  if(cmds[t])played++
  game.step(s,cmds)
 }
 const result=s.result===2?0:s.result===t?1:-1
 return {result,margin:value(s,t),played,steps:s.frame}
}
export function pool(file){
 const jobs=Number(process.env.JOBS||8)
 const ws=Array.from({length:jobs},()=>new Worker(file))
 return {close(){for(const w of ws)w.terminate()},async run(tasks){
  const out=[];let i=0
  await Promise.all(ws.map(async w=>{
   while(i<tasks.length){
    const j=i++
    out[j]=await new Promise((resolve,reject)=>{
     const error=e=>reject(e)
     w.once('error',error)
     w.once('message',v=>{w.off('error',error);resolve(v)})
     w.postMessage(tasks[j])
    })
   }
  }))
  return out
 }}
}
