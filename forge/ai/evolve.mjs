import {parentPort,isMainThread} from 'node:worker_threads'
import {rng,match,pool} from './arena.mjs'
import {width} from './policy.js'
import {writeFileSync} from 'node:fs'
const save=(p,x)=>writeFileSync(p,JSON.stringify(x)+'\n')
if(!isMainThread){
 parentPort.on('message',({w,archive,seed,n,evalOnly=false})=>{
  let fitness=0,pts=0,plays=0
  for(let j=0;j<n;j++){
   const opponent=evalOnly||!archive.length||j%3===0?{}:{w:archive[(j+seed)%archive.length]}
   const r=match({w},opponent,seed+j*7213,j%2===1,!evalOnly&&j%7===4?(seed+j)%5:-1)
   pts+=(1+r.result)/2;plays+=r.played
   fitness+=r.result+.32*Math.tanh(r.margin)
  }
  parentPort.postMessage({w,f:fitness/n,wr:pts/n,plays:plays/n})
 })
}else{
 const rand=rng(617311),gauss=()=>Math.sqrt(-2*Math.log(1-rand()))*Math.cos(6.283185*rand())
 const population=32,rounds=Number(process.argv[2]||32),n=Number(process.argv[3]||24)
 let elites=[],archive=[],history=[],best=null
 const team=pool(new URL(import.meta.url))
 try{
 for(let gen=0;gen<rounds;gen++){
  const candidate=()=>elites[Math.floor(rand()*elites.length)]?.w
  const tasks=Array.from({length:population},(_,i)=>{
   const a=candidate(),b=candidate(),sigma=!a?.65:(i%5===0?.48:.24)*(.95-.52*gen/rounds)
   const w=elites[i]?.w??Array.from({length:width},(_,k)=>{
    if(!a)return gauss()*sigma
    return (rand()<.65?a[k]:b[k])+(rand()<.56?sigma*gauss():0)
   })
   return {w,archive,seed:2719+gen*98219,n}
  })
  const ranked=(await team.run(tasks)).sort((a,b)=>b.f-a.f)
  elites=ranked.slice(0,6)
  const mean=elites[0].w.map((_,k)=>elites.reduce((s,e)=>s+e.w[k]/6,0))
  elites[5]={w:mean}
  const tests=await team.run([mean,elites[0].w].map(w=>({w,seed:50000000+gen*953,n:64,archive:[],evalOnly:true})))
  const champ=tests.sort((a,b)=>b.f-a.f)[0]
  if(!best||best.f<champ.f)best=champ
  archive=[champ.w,...archive.slice(0,6)]
  history.push({gen,fitness:ranked[0].f,hard:champ.wr,mean:tests.reduce((s,e)=>s+e.wr/2,0),plays:champ.plays})
  save('ai/evolved.json',{generation:gen,trainGames:(gen+1)*population*n,selectionGames:(gen+1)*128,best,archive,history})
  console.log(gen,Math.round(champ.wr*100),Math.round(champ.plays),Date.now())
 }
 }finally{team.close()}
}
