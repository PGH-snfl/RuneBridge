// On-policy, clipped actor-critic updates. Each worker retains its own rollouts
// for all PPO epochs. Only gradients and diagnostics cross the thread boundary.
import {parentPort,isMainThread,Worker} from 'node:worker_threads'
import {readFileSync,writeFileSync} from 'node:fs'
import {match} from './arena.mjs'
import {scores,width} from './policy.js'

const portal=process.argv.includes('--portal')
function softmax(z){
 let high=-Infinity,total=0
 for(const a of z)high=Math.max(a,high)
 for(let j=0;j<z.length;j++)total+=(z[j]=Math.exp(z[j]-high))
 for(let j=0;j<z.length;j++)z[j]/=total
 return z
}
function state(v){
 let power=0,far=0,hp=0,ready=0
 for(const u of v.units){
  const d=u.t===v.t?1:-1
  power+=d;hp+=d*u.hp/1000
  if(u.hits%3===2)ready+=d
  if((u.t?u.y:694-u.y)>347)far+=d
 }
 const tower=j=>v.towers[3*v.t+j].hp-v.towers[3*(1-v.t)+j].hp
 const out=[1,v.energy/10,v.time/150,(tower(0)+tower(1))/950,tower(2)/1650,power/3,hp,ready/2,far/3,
  (Math.min(v.towers[3*v.t].hp,v.towers[3*v.t+1].hp)-Math.min(v.towers[3*(1-v.t)].hp,v.towers[3*(1-v.t)+1].hp))/950]
 return out
}
const estimate=(x,w)=>Math.tanh(x.reduce((s,v,i)=>s+v*w[i],0))
if(!isMainThread){
 let samples=[]
 parentPort.on('message',({op,w,critic,seed,opponents,batch,avg,sd})=>{
  if(op==='rollout'){
   samples=[]
   let points=0,played=0,sum=0,sq=0
   for(let j=0;j<batch;j++){
    const trajectory=[]
    const opponent=opponents[j%opponents.length]
    const r=match({w,temp:1},opponent,seed+j,!!(j%2),portal?4:j%6===0?(seed+j)%5:-1,false,(a,v)=>{
     const x=state(v)
     trajectory.push({x,frame:v.frame,old:softmax(a.logits)[a.index],rows:a.rows,pick:a.index,
      pred:estimate(x,critic),potential:.22*(x[3]+x[4])+.055*x[6]})
    })
    points+=(r.result+1)/2;played+=r.played
    let future=0
    for(let k=trajectory.length-1;k>=0;k--){
     const a=trajectory[k],b=trajectory[k+1]
     const dt=((b?.frame??r.steps)-a.frame)/30
     const gamma=.996**dt
     const reward=b?gamma*b.potential-a.potential:r.result+.22*Math.tanh(r.margin)-a.potential
     const delta=reward+gamma*(b?.pred??0)-a.pred
     a.adv=future=delta+gamma*.965**dt*future
     a.ret=a.pred+future
     sum+=future;sq+=future**2;samples.push(a)
    }
   }
   parentPort.postMessage({n:samples.length,sum,sq,points,played})
  }else{
   const actor=new Float64Array(width),value=new Float64Array(critic.length)
   let kl=0
   for(const a of samples){
    const p=softmax(scores(a.rows,w)),ratio=p[a.pick]/a.old
    const adv=(a.adv-avg)/sd
    kl+=ratio-1-Math.log(ratio)
    // Derivative of min(r*A, clip(r,.8,1.2)*A)
    if(!(adv>=0?ratio>1.2:ratio<.8)){
     for(let i=1;i<p.length;i++){
      const scale=ratio*adv*(Number(i===a.pick)-p[i]),x=a.rows[i]
      for(let k=0;k<width;k++)actor[k]+=scale*x[k]
     }
    }
    const pred=estimate(a.x,critic)
    for(let k=0;k<value.length;k++)value[k]+=(a.ret-pred)*(1-pred*pred)*a.x[k]
   }
   parentPort.postMessage({actor,value,kl})
  }
 })
}else{
 const evolved=JSON.parse(readFileSync('ai/evolved.json'))
 const workers=Array.from({length:Number(process.env.JOBS||8)},()=>new Worker(new URL(import.meta.url),{argv:process.argv.slice(2)}))
 const iterations=Number(process.argv[2]||80),batch=20
 const history=[],snapshots=[]
 const w=portal?JSON.parse(readFileSync("ai/ppo.json")).snapshots.at(-1).w.map(x=>x*.38):evolved.archive[0].map((_,i)=>evolved.archive.slice(0,4).reduce((s,a)=>s+a[i],0)*.62)
 const critic=new Array(10).fill(0)
 function adam(param,lr){
  const m=param.map(()=>0),v=m.slice()
  let t=0
  return (parts,key,n)=>{
   t++
   for(let k=0;k<m.length;k++){
    const g=parts.reduce((s,p)=>s+p[key][k],0)/n
    m[k]=.9*m[k]+.1*g;v[k]=.999*v[k]+.001*g*g
    param[k]+=lr*m[k]/(1-.9**t)/(Math.sqrt(v[k]/(1-.999**t))+1e-7)
   }
  }
 }
 const update=adam(w,.024),fit=adam(critic,.018)
 const dispatch=(op,it,more)=>Promise.all(workers.map((worker,i)=>new Promise((resolve,reject)=>{
  const err=e=>reject(e)
  worker.once('error',err)
  worker.once('message',data=>{worker.off('error',err);resolve(data)})
  worker.postMessage({op,w,critic,batch,seed:(portal?280000000:200000000)+it*10000+i*batch,...more})
 })))
 try{
 for(let it=0;it<iterations;it++){
  const prior=snapshots.length?snapshots[Math.floor(it*.618*snapshots.length)%snapshots.length].w:w
  const opponents=[{}, {w,temp:1},{w:prior,temp:.4},{w:evolved.archive[it%evolved.archive.length],temp:.15},{w,temp:.55}]
  const data=await dispatch('rollout',it,{opponents})
  const sum=k=>data.reduce((n,d)=>n+d[k],0),n=sum('n'),avg=sum('sum')/n
  const sd=Math.sqrt(Math.max(1e-6,sum('sq')/n-avg**2))
  let kl=0
  for(let epoch=0;epoch<4;epoch++){
   const gradients=await dispatch('learn',it,{avg,sd})
   kl=gradients.reduce((s,p)=>s+p.kl,0)/n
   if(kl>.03)break
   update(gradients,'actor',n);fit(gradients,'value',n)
  }
  history.push({it,samples:n,score:sum('points')/(workers.length*batch),kl,plays:sum('played')/(workers.length*batch)})
  if((it+1)%5===0||it===iterations-1){
   snapshots.push({it,w:w.slice()})
   const games=(it+1)*workers.length*batch
   writeFileSync(portal?'ai/portal.json':'ai/ppo.json',JSON.stringify({games,history,snapshots,critic})+'\n')
   console.log(it+1,games,history.at(-1).score,history.at(-1).plays)
  }
 }
 }finally{for(const x of workers)x.terminate()}
}
