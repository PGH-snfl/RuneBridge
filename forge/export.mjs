// Export the same indexed, skinned models and sampled game motion for DCC tools.
import fs from 'node:fs'
import {champion} from './champions.js'
import {T} from './shapes.js'
import './sim.js'
fs.mkdirSync('models',{recursive:true})
const names=['Silva','Rakan','Serin','Ethan','Iseo','Orkan','Neria','Vern','Muradin','Kair','Seola','Bolt']
for(const [id,name] of names.entries()){
 const {rig,pose}=champion(id,new T.Group(),1.8,false)
 const g=rig.geometry,bones=rig.skeleton.bones
 const nodes=[{name,children:[1,2],scale:rig.scale.toArray()},{name:'Body',mesh:0,skin:0}]
 for(const b of bones){
  const node={name:b.name,translation:b.position.toArray()}
  if(b.children.length)node.children=b.children.map(c=>bones.indexOf(c)+2)
  nodes.push(node)
 }
 const doc={asset:{version:'2.0',generator:'RuneBridge'},scene:0,scenes:[{nodes:[0]}],nodes,
  materials:[{pbrMetallicRoughness:{roughnessFactor:.57,metallicFactor:.19}}],
  accessors:[],bufferViews:[],animations:[]}
 const parts=[]
 let offset=0
 function buffer(arr,size,minmax=false){
  const raw=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),pad=(4-raw.length%4)%4
  const view=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:raw.length})-1
  parts.push(raw,Buffer.alloc(pad));offset+=raw.length+pad
  const acc={bufferView:view,componentType:arr instanceof Float32Array?5126:arr instanceof Uint32Array?5125:5123,count:arr.length/size,type:({1:'SCALAR',3:'VEC3',4:'VEC4',16:'MAT4'})[size]}
  if(minmax){
   acc.min=Array(size).fill(Infinity);acc.max=Array(size).fill(-Infinity)
   arr.forEach((v,k)=>{const j=k%size;acc.min[j]=Math.min(acc.min[j],v);acc.max[j]=Math.max(acc.max[j],v)})
  }
  return doc.accessors.push(acc)-1
 }
 const attrs={}
 for(const [attr,symbol] of Object.entries({position:'POSITION',normal:'NORMAL',color:'COLOR_0',skinIndex:'JOINTS_0',skinWeight:'WEIGHTS_0'})){
  const a=g.attributes[attr]
  attrs[symbol]=buffer(attr==='color'?a.array.map(v=>Math.min(1,v)):a.array,a.itemSize,attr==='position')
 }
 doc.meshes=[{primitives:[{attributes:attrs,indices:buffer(g.index.array,1),material:0}]}]
 doc.skins=[{joints:bones.map((_,i)=>i+2),skeleton:2,inverseBindMatrices:buffer(new Float32Array(rig.skeleton.boneInverses.flatMap(m=>m.toArray())),16)}]
 for(const action of ['Idle','Walk','Attack','Ultimate','Hurt','Death']){
  const anim={name:action,samplers:[],channels:[]},tracks=bones.map(()=>[])
  const duration={Idle:2,Walk:.8,Attack:.68,Ultimate:1.1,Hurt:.36,Death:.64}[action]
  const steps=Math.round(duration*30),times=[],root=[]
  for(let frame=0;frame<=steps;frame++){
   const p=frame/steps,t=duration*p,hit=action==='Attack'||action==='Ultimate'
   const smooth=x=>x*x*(3-2*x)
   times.push(t)
   pose(t,0,p,action==='Walk',hit&&p<.45?smooth(p/.45):0,hit&&p>=.45?smooth((1-p)/.55):0,action==='Ultimate',false,action==='Hurt'?p:0,1,action==='Death'?p:0)
   const q=rig.quaternion.clone().multiply(bones[0].quaternion)
   const pos=bones[0].position.clone().applyQuaternion(rig.quaternion)
   pos.y+=rig.position.y/rig.scale.y
   root.push(...pos.toArray())
   bones.forEach((b,k)=>tracks[k].push(...(k===0?q:b.quaternion).toArray()))
  }
  const input=buffer(Float32Array.from(times),1,true)
  function track(node,path,values,size){
   const output=buffer(Float32Array.from(values),size)
   const sampler=anim.samplers.push({input,output,interpolation:'LINEAR'})-1
   anim.channels.push({sampler,target:{node,path}})
  }
  tracks.forEach((v,k)=>track(k+2,'rotation',v,4));track(2,'translation',root,3)
  doc.animations.push(anim)
 }
 doc.buffers=[{byteLength:offset}]
 const json=Buffer.from(JSON.stringify(doc))
 const pad=Buffer.alloc((4-json.length%4)%4,32),len=json.length+pad.length
 const header=Buffer.alloc(20),bin=Buffer.alloc(8)
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+len+offset,8)
 header.writeUInt32LE(len,12);header.write('JSON',16)
 bin.writeUInt32LE(offset);bin.write('BIN',4)
 fs.writeFileSync('models/'+name+'.glb',Buffer.concat([header,json,pad,bin,...parts]))
}
