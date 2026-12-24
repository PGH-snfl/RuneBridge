const {create,step}=require('./sim.js')
const fs=require('fs'),vm=require('vm'),assert=require('assert').strict
const scene={document:{createElement(){return {getContext(){return {}}}}},performance:{now:()=>100},state:null}
vm.runInNewContext(fs.readFileSync('motion.js','utf8'),scene)
for(const rate of [30,15]){
 const s=create(6,-1,[[3,1,0,2,4,6,5,7]])
 step(s,[{t:0,p:0,x:97,y:444}])
 let before=[],after=[]
 const unit=s.units[0]
 for(let j=0;j<rate;j++){
  if(rate===30)scene.remember(s)
  else {scene.state=JSON.parse(JSON.stringify(s));scene.performance.now=()=>100+j*1000/rate}
  for(let n=0;n<30/rate;n++)step(s)
  if(rate===15)scene.receive(s)
  for(let f=0;f<60/rate;f++){
   before.push(Math.round(unit.y))
   after.push(scene.position(unit,f*rate/60).y)
  }
 }
 const still=values=>values.slice(1).filter((y,j)=>y===values[j]).length
 const intervals=after.slice(1).map((y,j)=>y-after[j])
 console.log({rate,previousStill:still(before),newStill:still(after),step:intervals[0]})
 assert.equal(still(after),0)
 assert(intervals.every(v=>Math.abs(v+require("./sim").deck[3][5]/60)<1e-7))
 assert(Math.abs(unit.y-scene.position(unit,1).y)<1e-10)
}
