// Round robin: seven shared cards, one unique card per side. Swap teams,
// keeping each deck's shuffle and decision stream. A draw counts as half.
const {Worker,isMainThread,workerData,parentPort}=require('node:worker_threads')
const rules=require('./sim')
const {deck,create,step,decide,combat}=process.env.RB_RULES==='10'?rules.v10:rules
const rounds=Number(process.argv[2]||10),offset=Number(process.argv[3]||0)
const patches=JSON.parse(process.argv[4]||'{}')
for(const [i,stats] of Object.entries(patches))deck[i].splice(2,stats.length,...stats)
const ids=deck.map((_,i)=>i)
const jobs=Math.max(1,Math.min(10,parseInt(process.env.BALANCE_JOBS,10)||4))
if(isMainThread){
 Promise.all(Array.from({length:jobs},(_,i)=>new Promise((resolve,reject)=>{
  new Worker(__filename,{workerData:i,argv:process.argv.slice(2)}).on('message',resolve).on('error',reject)
 }))).then(parts=>{
 const sum=k=>parts.reduce((v,a)=>v+a[k],0),matrix=ids.map(i=>ids.map(j=>parts.reduce((v,a)=>v+a.matrix[i][j],0)))
 const n=rounds*(ids.length-1)*2
 const rates=matrix.map(row=>+(100*row.reduce((a,b)=>a+b)/n).toFixed(2))
 const modes=['normal','hard'].map((name,k)=>{
   const count=Math.floor((rounds+1-((offset+k)%2))/2)*2*(ids.length-1)
   return {name,count,rates:ids.map(i=>count?+(100*parts.reduce((a,p)=>a+p.points[k][i],0)/count).toFixed(2):null)}
 })
 const spread=ids.map(i=>{
   const variance=ids.reduce((v,j)=>i===j?v:v+parts.reduce((a,p)=>a+p.squares[i][j],0)-matrix[i][j]**2/rounds,0)
   return rounds>1?+(196*Math.sqrt(Math.max(0,variance)*rounds/(rounds-1))/n).toFixed(2):null
 })
 const data={modes,margin95:spread,combat,rounds,offset,games:ids.length*n/2,draws:sum('draws'),seat0:sum('seat0'),n,rates,deck,matrix}
 console.error(data.games,data.draws,data.seat0,rates.join(' '))
 console.log(JSON.stringify(data,null,2))
 })
}else{
 const out={points:[ids.map(()=>0),ids.map(()=>0)],squares:ids.map(()=>ids.map(()=>0)),matrix:ids.map(()=>ids.map(()=>0)),draws:0,seat0:0}
 let job=0
 for(let r=offset;r<offset+rounds;r++)for(const a of ids)for(const b of ids){
   if(a>=b||job++%jobs!==workerData)continue
   let seed=(r*157+12*a+b+1)>>>0
   function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed}
   const pool=ids.filter(i=>i!==a&&i!==b)
   while(pool.length>7)pool.splice(Math.floor(rand()/4294967296*pool.length),1)
   const orders=[a,b].map(unique=>{
     const h=[...pool,unique]
     for(let j=7;j>0;j--){const k=Math.floor(rand()/4294967296*(j+1));[h[j],h[k]]=[h[k],h[j]]}
     return h
   })
   const seeds=[rand(),rand()]
   let pair=0
   for(const side of [0,1]){
     const s=create(1,-1,[orders[side],orders[1-side]])
     const brains=[side,1-side].map(i=>({seed:seeds[i],ai:48}))
     while(s.result===null)step(s,[decide(s,0,brains[0],1+r%2),decide(s,1,brains[1],1+r%2)])
     const value=s.result===2?.5:Number(s.result===side)
     pair+=value
     out.matrix[a][b]+=value;out.matrix[b][a]+=1-value
     if(s.result===2)out.draws++
     if(s.result===0)out.seat0++
   }
   out.points[r%2][a]+=pair;out.points[r%2][b]+=2-pair
   out.squares[a][b]+=pair*pair;out.squares[b][a]+=(2-pair)**2
 }
 parentPort.postMessage(out)
}
