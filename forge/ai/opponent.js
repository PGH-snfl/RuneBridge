import model from './model.js'
import {agent,width,rng} from './policy.js'

export const modelId=model.id
for(const w of [model.weights,model.portalWeights]){
 if(w.length!==width||!w.every(Number.isFinite))throw Error('Invalid policy weights')
}
export function opponent(deck,seed,level){
 const temperature=model.temperature[level]
 if(!(temperature>0))throw Error('Invalid AI level')
 const random=rng(seed^0x2545ab61)
 const general=agent(deck,model.weights,random,temperature)
 const portal=agent(deck,model.portalWeights,random,temperature)
 return (s,t)=>(s.variant===4?portal:general)(s,t)
}
