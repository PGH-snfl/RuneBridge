const sim=require('./sim.js')
for(const size of [12,48,100]){
 const timings=[]
 for(let n=1;n<=15;n++){
 const s=sim.create(n,-1)
 for(let i=0;i<size;i++){
 let t=i%2,x=(i*77)%350+34,y=401+i*23%180
 s.energy[t]=10;s.hands[t][0]=1+i%7
 sim.step(s,[{t,p:0,x,y:t?694-y:y}])
 }
 const tick=process.hrtime.bigint()
 for(let j=0;j<30;j++)sim.step(s)
 timings.push(Number(process.hrtime.bigint()-tick)/30e6)
 }
 timings.sort((a,b)=>a-b)
 console.log(size,'spawns, 30 tick average ms: median',timings[7].toFixed(3),'max',timings.at(-1).toFixed(3))
}
