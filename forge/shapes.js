import * as T from './vendor/three.module.min.js'
export {T}
export const PI=Math.PI,tau=2*PI
export const group=(p,x=0,y=0,z=0)=>{
 const g=new T.Group();g.position.set(x,y,z);p?.add(g);return g
}
const geometries=new Map(),materials=new Map()
function geo(k,fn){if(!geometries.has(k))geometries.set(k,fn());return geometries.get(k)}
export function mat(color){
 if(color.isMaterial)return color
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.81,flatShading:true}))
 return materials.get(color)
}
export function piece(p,g,color,x,y,z,w,h,d){
 const m=new T.Mesh(g,mat(color));p.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;return m
}
export function stone(p,c,x,y,z,w,h,d,detail=0){
 return piece(p,geo('ico'+detail,()=>new T.IcosahedronGeometry(1,detail)),c,x,y,z,w,h,d)
}
export function box(p,c,x,y,z,w,h,d,bevel=0){
 if(!bevel)return piece(p,geo('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d)
 return piece(p,geo('chamfer',()=>{
   const shape=new T.Shape()
   shape.moveTo(-.435,-.44);shape.lineTo(.435,-.44);shape.lineTo(.435,.44);shape.lineTo(-.435,.44);shape.closePath()
   return new T.ExtrudeGeometry(shape,{depth:.88,bevelThickness:.06,bevelSize:.06,bevelSegments:1}).center()
 }),c,x,y,z,w,h,d)
}
export function tube(p,c,x,y,z,r,h,top=r,n=10){
 const ratio=+(top/r).toFixed(3)
 return piece(p,geo('cy'+n+':'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),c,x,y,z,r,h,r)
}
export function ring(p,c,x,y,z,r,b){
 const s=+(b/r).toFixed(3)
 const m=piece(p,geo('t'+s,()=>new T.TorusGeometry(1,s,6,32)),c,x,y,z,r,r,r)
 m.rotation.x=PI/2;return m
}
export function strut(p,c,a,b,r,to=r,n=7){
 const from=new T.Vector3(...a),v=new T.Vector3(...b).sub(from),mid=from.clone().addScaledVector(v,.5)
 const m=tube(p,c,mid.x,mid.y,mid.z,r,v.length(),to,n)
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 return m
}
const lights=new Map()
export function bright(c){
 if(!lights.has(c))lights.set(c,new T.MeshBasicMaterial({color:c}))
 return lights.get(c)
}
export const gold='#9aa8ea',rim='#bcefff',ink='#252335',slate='#4a5067'
export const team=['#1972e8','#cc244d'],edge=['#68f5ff','#ff9673']
const shadow=new T.MeshBasicMaterial({color:'#09192d',opacity:.29,transparent:true,depthWrite:false})
export function shade(p,x,z,w,d,y=.24){
 const o=piece(p,geo('disk',()=>new T.CircleGeometry(1,20)),shadow,x,y,z,w,d,1)
 o.rotation.x=-PI/2;o.castShadow=false;return o
}
const white=mat('#ffffff')
export function batch(g){
 // Static terrain is drawn once per primitive type. No duplicated vertices.
 const bags=new Map()
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert()
 g.traverse(m=>{
   if(!m.isMesh)return
   const k=m.geometry.uuid+(m.material.isMeshStandardMaterial?'':m.material.uuid)
   if(!bags.has(k))bags.set(k,[])
   bags.get(k).push(m)
 })
 g.clear()
 for(const meshes of bags.values()){
   const first=meshes[0],colored=first.material.isMeshStandardMaterial
   const inst=new T.InstancedMesh(first.geometry,colored?white:first.material,meshes.length)
   meshes.forEach((m,j)=>{
    inst.setMatrixAt(j,new T.Matrix4().multiplyMatrices(inv,m.matrixWorld))
    if(colored)inst.setColorAt(j,m.material.color)
   })
   inst.castShadow=first.castShadow;inst.receiveShadow=true
   g.add(inst)
 }
}
