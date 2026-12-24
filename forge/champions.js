// One indexed skinned mesh per hero. Coordinates in the bind pose are in
// sculpt units (about 100 per body). +Z is the attack direction.
import {T,PI} from './shapes.js'
const profiles=[
// enamel, shadow, trim, light, hair, complexion
 [0x218855,0x103629,0xe7b55a,0x7aff93,0xc65c24,0xffbf87],
 [0x9d2c14,0x43192c,0xff9730,0xffda4a,0x471b24,0x9a4836],
 [0x7551bc,0x321763,0xeeae71,0xf28aff,0xded5ff,0xb17993],
 [0x3564b1,0x192550,0xffcc78,0x6bedff,0xf6cb71,0xfbb283],
 [0xb91838,0x271932,0xe88e44,0xff3861,0x241633,0xfab59b],
 [0xc67622,0x55291e,0xffd372,0xffe076,0xce6224,0x77534a],
 [0x127e8e,0x102d49,0xe1be72,0x72ffff,0xfad991,0xf9b38b],
 [0x861940,0x1c1233,0xbf9481,0xff4488,0x301a31,0xebb5ad],
 [0x2652a4,0x15213e,0xe9ac57,0x5cdcfe,0xbf4817,0xe29162],
 [0xc59225,0x211e3e,0xffdb74,0xffcb22,0x1b1835,0x282444],
 [0x4f9dc7,0x273867,0xffe4ab,0x84faff,0xeffaff,0xffd2bb],
 [0xbf5824,0x472735,0xffbd4e,0xff7124,0x854935,0x4e3740]
]
const templates=new Map(),shapes=new Map()
function shape(key,create){
 if(!shapes.has(key))shapes.set(key,create())
 return shapes.get(key)
}
function sculpt(i){
 const [cloth,shade,gold,glow,hair,skin]=profiles[i],dark=0x181428,steel=i===3||i===8?0x8faace:shade
 const woman=[0,2,4,6,10].includes(i),heavy=[5,8,11].includes(i),mage=[1,2,7,10].includes(i)
 const dwarf=i===8,robot=i===11,cat=i===9,masked=cat||robot||i===5
 const broad=dwarf?1.55:heavy?1.48:i===3?1.19:woman?.91:1.04
 const leg=dwarf?30:heavy?36:45,arm=dwarf?17:18,neck=dwarf?33:35
 const joints=[],v=[],n=[],rgb=[],idx=[],jointsAt=[],weights=[]
 function joint(name,parent,x=0,y=0,z=0){
  const origin=new T.Vector3(x,y,z)
  if(parent)origin.add(parent.origin)
  const b={name,id:joints.length,parent:parent?.id,origin,local:[x,y,z]}
  joints.push(b);return b
 }
 function add(b,c,g,x,y,z,sx,sy,sz,q){
  const offset=new T.Vector3(x,y,z).add(b.origin),start=v.length/3
  const transform=new T.Matrix4().compose(offset,q||new T.Quaternion(),new T.Vector3(sx,sy,sz))
  const normal=new T.Matrix3().getNormalMatrix(transform),p=new T.Vector3(),color=new T.Color(c)
  const pos=g.getAttribute('position')
  for(let j=0;j<pos.count;j++){
   p.fromBufferAttribute(pos,j).applyMatrix4(transform);v.push(p.x,p.y,p.z)
   p.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(normal)
   n.push(p.x,p.y,p.z)
   const l=(c===glow?1.65:1)*(.87+.13*p.y)
   rgb.push(color.r*l,color.g*l,color.b*l)
   jointsAt.push(b.id,0,0,0);weights.push(1,0,0,0)
  }
  if(g.index)for(const k of g.index.array)idx.push(start+k)
  else for(let j=0;j<pos.count;j++)idx.push(start+j)
 }
 function oval(b,c,x,y,z,w,h,d,tilt=0,fine=false){
  add(b,c,shape('s'+fine,()=>new T.SphereGeometry(1,fine?14:8,fine?10:5)),x,y,z,w,h,d,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),tilt))
 }
 function facet(b,c,x,y,z,w,h,d){
  add(b,c,shape('gem',()=>new T.OctahedronGeometry(1)),x,y,z,w,h,d)
 }
 function block(b,c,x,y,z,w,h,d){
  add(b,c,shape('b',()=>new T.BoxGeometry()),x,y,z,w,h,d)
 }
 function rod(b,c,a,e,r,end=r,sides=8,depth=1){
  const from=new T.Vector3(...a),delta=new T.Vector3(...e).sub(from),mid=from.addScaledVector(delta,.5)
  const taper=+(end/r).toFixed(3)
  const geo=shape(sides+'/'+taper,()=>new T.CylinderGeometry(taper,1,1,sides))
  const h=delta.length(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
  add(b,c,geo,mid.x,mid.y,mid.z,r,h,r*depth,q)
 }
 function band(b,c,y,h,r,top=r,depth=.68){
  rod(b,c,[0,y,0],[0,y+h,0],r,top,12,depth)
 }
 function chain(b,c,points,r){
  for(let k=1;k<points.length;k++)rod(b,c,points[k-1],points[k],r[k-1],r[k],7)
 }
 const pelvis=joint('root',null,0,leg,0),spine=joint('chest',pelvis,0,6),head=joint('head',spine,0,neck),cape=joint('mantle',spine,0,23,-6)
 const sides=[-1,1]
 // Tailored surcoat and overlapping plates
 oval(pelvis,shade,0,0,0,12*broad,8,8*broad)
 band(spine,shade,-6,28,9*broad,14*broad,.66)
 for(let j=0;j<3;j++){
  band(spine,j===2?gold:steel,2+j*4,4,10.5*broad+j,11*broad+j,.72)
  band(spine,gold,2+j*4,.86,10.8*broad+j,11.2*broad+j,.72)
 }
 oval(spine,steel,0,17,0,15.4*broad,10,10*broad)
 band(spine,shade,22,5,13*broad,8*broad)
 band(spine,gold,25,2,10*broad,9*broad)
 band(spine,skin,25,7,6,5,1)
 for(const s of sides){
  rod(spine,gold,[0,12,10*broad],[s*13*broad,22,5.5*broad],2,1.1)
  rod(spine,cloth,[0,14,10*broad],[s*11*broad,23,6*broad],2.6,1.4)
  rod(spine,gold,[0,18,10*broad],[s*9*broad,23,8*broad],1,.55)
 }
 facet(spine,gold,0,18,10*broad,5,7,2.4)
 facet(spine,glow,0,18,11*broad,3.1,4.8,2.1)
 band(pelvis,0x472537,-1,5,12.2*broad,12.1*broad,.75)
 band(pelvis,gold,2,1,12.5*broad,12.5*broad,.76)
 facet(pelvis,gold,0,1,10*broad,5,5,2);facet(pelvis,cloth,0,1,11*broad,3,3,2)
 for(const s of sides){
  rod(pelvis,cloth,[s*9*broad,0,0],[s*13*broad,-10,0],4.1,5.4,7,1.6)
  rod(pelvis,gold,[s*13*broad,-10,0],[s*13.4*broad,-11,0],5.5,5.7,7,1.6)
 }
 if(!robot){
  const length=dwarf?43:mage?63:i===4?32:55
  for(let j=-2;j<=2;j++){
   const a=[j*5*broad,0,0],e=[j*9*broad,-length+Math.abs(j)*4,-15]
   rod(cape,j%2?shade:cloth,a,e,5.6*broad,7*broad,7,.32)
   rod(cape,gold,e,[e[0],e[1]-1.4,e[2]],7*broad,7*broad,7,.35)
  }
  rod(cape,gold,[0,-4,-4],[0,-30,-12],1.7,.25)
  facet(cape,glow,0,-11,-7,4,7,2)
  // Embroidered crests stay legible from the top-down camera.
  for(const s of sides){
   chain(cape,gold,[[0,-6,-6],[s*9,-13,-8],[0,-24,-11]],[.8,1.3,.4])
   chain(cape,gold,[[s*13,-5,-5],[s*16,-17,-9],[s*12,-28,-12]],[.6,1.4,.2])
   if(!mage)rod(cape,glow,[s*5,-9,-7],[s*3,-20,-10],1,.1)
  }
  facet(cape,glow,0,-14,-9,3.3,5,1.8)
  if(i===6){
   rod(cape,shade,[9,-37,-15],[-10,-1,-9],5,6)
   for(let k=-1;k<=1;k++){
    const x=-10+3*k
    rod(cape,gold,[x,-3,-10],[x-6,9+k*2,-13],.6)
    facet(cape,glow,x-6,9+k*2,-13,1.8,4,1.7)
   }
  }
 }
 if(mage||i===3){
  // Split tabard, moving with the hips.
  for(const s of sides){
   const hem=[s*6,-(mage?30:19),11]
   rod(pelvis,cloth,[s*3,-2,9],hem,4,6,6,.35)
   rod(pelvis,gold,[s*6,-2,9.5],[s*11,hem[1],11.6],.82,.7)
   facet(pelvis,gold,s*6,hem[1]+4,13,2,4,1)
  }
 }
 if(robot){
  for(const s of sides){
   rod(spine,0x87452b,[s*14,32,-12],[s*16,40,-15],5.2,5.6)
   rod(spine,glow,[s*16,40,-15],[s*16,41,-15],4.2)
   for(const k of [-1,0,1])rod(spine,gold,[s*12,12+k*3,6],[s*17,14+k*3,3],1.2)
  }
  oval(spine,gold,0,13,14,8,8,3)
  oval(spine,shade,0,13,16,6.6,6.6,2.7)
  oval(spine,glow,0,13,18,5,5,2.2)
  facet(spine,0xfff4a1,0,13,20,2,4,1)
 }
 // Heads and headgear
 const size=dwarf?1.23:heavy?1.08:1
 oval(head,skin,0,.5,0,9.7*size,11.8,9.5*size,0,true)
 if(!masked){
  oval(head,skin,0,-4,3,8.3*size,7.5,6.7*size,0,true)
  for(const s of sides){
   oval(head,skin,s*9,-1,0,2.2,3,2)
   if([0,2,6].includes(i))rod(head,skin,[s*8,-2,0],[s*15,5,-3],2.6,0)
   oval(head,dark,s*4*size,.2,8.7*size,2.6,1.42,1,.13*s)
   oval(head,0xffefda,s*4*size,.06,9.02*size,2.3,1.08,.82,.13*s)
   oval(head,[2,7,10].includes(i)?glow:dark,s*3.85*size,0,9.61*size,1.06,1.16,.55)
   oval(head,0xffffff,s*3.72*size,.46,10.1*size,.34,.33,.2)
   oval(head,hair===0xeffaff?0x925e60:0x492331,s*4*size,2.16,9.1*size,3,.64,.7,s*.23)
  }
  oval(head,skin,0,-2.2,9.3*size,1.35,1.88,1.5)
  oval(head,0x882f33,0,-5.3,9.03*size,2.25,.51,.68)
 }
 if(cat){
  for(const s of sides){
   rod(head,gold,[s*7,5,-2],[s*9,19,-4],4,0,4)
   rod(head,shade,[s*7,6,0],[s*9,17,-2],3,0,4)
   oval(head,glow,s*4,1,8.8,2.8,1.1,.9,s*.28)
   oval(head,shade,s*2.6,-4,9,3.6,3.4,4)
   rod(head,0xffeece,[s*4,-5,11],[s*4,-10,12],1,0)
  }
  facet(head,gold,0,-2,12,3,2,2);facet(head,gold,0,8,8,3,6,2)
 }else if(masked){
  oval(head,cloth,0,2,0,12,13,11)
  oval(head,dark,0,-1,5,10,9,8)
  if(robot){
   oval(head,gold,0,0,13,6,6,2);oval(head,glow,0,0,15,4.6,4.6,2)
   oval(head,0xfff5a8,0,0,16,2,2,2)
   for(const s of sides)rod(spine,steel,[s*13,16,-10],[s*16,40,-15],4,3.5)
  }else{
   for(const s of sides)oval(head,glow,s*4,1,12,3.9,.9,1.3,s*.2)
   for(let j=0;j<9;j++){
    const a=(j-4)*.39
    rod(head,gold,[10*Math.sin(a),10*Math.cos(a),0],[22*Math.sin(a),22*Math.cos(a),-2],3.3,0,5)
   }
  }
  for(let j=-2;j<=2;j++)block(head,0xc17a42,j*2.8,-6,11.4-Math.abs(j),1.55,6,2.7)
 }else if(dwarf){
  oval(head,steel,0,7,-1,14,10,13)
  band(head,gold,3,2.8,14,14,.94)
  for(const s of sides){
   chain(head,0xffe1ae,[[s*11,7,0],[s*18,11,0],[s*20,19,-1],[s*17,24,1]],[4.8,3.8,2.1,0])
   rod(head,gold,[s*10,6,0],[s*14,8,0],5,5)
   oval(head,hair,s*7,-6,11,9,3.8,4,-s*.36)
   for(let j=0;j<4;j++){
    const p=[s*(3+j*3),-6,8+j]
    chain(head,j%2?0xaa3512:hair,[p,[s*(3+j*2),-18,15-j],[s*(1+j*2),-32+j*2,15]],[4.4,4.6,1.2])
   }
   rod(head,gold,[s*8,-16,15],[s*8,-19,15],3,3)
  }
  facet(head,gold,0,7,12,4,7,3);facet(head,glow,0,7,14,2,4,2)
 }else{
  const hood=i===0||i===2||i===6
  oval(head,hood?cloth:hair,0,6,-3,11.7,9.8,11)
  for(const s of sides){
   for(let k=0;k<4;k++){
    const len=woman?21+k*3:8+k
    chain(head,hair,[[s*(2+k*2),10,6-k*2],[s*9.8,3,6-k*3],[s*(11+k),-len,3-k*5]],[4,3.3,0])
   }
   if(hood){
    oval(head,cloth,s*10,2,-4,4.6,12,10)
    chain(head,gold,[[0,10,10],[s*9,8,8],[s*12,-7,5]],[1.5,1.1,1.2])
   }
  }
  if(!hood)for(let k=-3;k<=3;k++){
   const x=k*2.4
   chain(head,hair,[[x,7,5],[x+2,13,1],[x+4,15-Math.abs(k),-10]],[3.6,3.5,0])
  }
  if(i===4){
   chain(head,hair,[[0,10,-6],[2,18,-14],[7,9,-23],[11,-14,-31]],[4,6,5,0])
   rod(head,cloth,[0,12,-8],[1,15,-11],5,5)
  }
  if(i===1||i===7){
   oval(head,hair,0,-8,6,7,5.6,4)
   rod(head,hair,[0,-7,7],[0,-17,10],5,0)
  }
  if(hood||i===10){
   facet(head,gold,0,9,10,3.5,6,2);facet(head,glow,0,9,11,2.1,3.6,2)
   if(i===10)for(let k=-2;k<=2;k++)rod(head,steel,[k*3.7,6,8],[k*5,22-Math.abs(k)*3,6],2.7,0,5)
  }
 }

 for(const s of sides){
  const thigh=joint('thigh'+s,pelvis,s*6.8*broad,0,0),knee=joint('knee'+s,thigh,0,-leg*.47,0)
  const foot=joint('foot'+s,knee,0,-leg*.53+5,0)
  const w=heavy?7:5.3
  rod(thigh,shade,[0,0,0],[0,-leg*.47,0],w+1,w)
  band(thigh,gold,-12,2,w+.9,w+1,1)
  oval(knee,steel,0,0,0,w+.8,w+1,w+.8)
  facet(knee,gold,0,0,w,w*.89,w*1.18,2.4)
  rod(knee,steel,[0,-1,0],[0,-leg*.53+4,0],w+.72,w-.9)
  band(knee,cloth,-8,4,w+1,w+1,1)
  band(knee,gold,-6,1.3,w+1.25,w+1.25,1)
  oval(foot,steel,0,-.3,3,w+.65,5,w+5)
  oval(foot,dark,0,-3.4,3,w+.8,1.9,w+5)
  facet(foot,gold,0,.4,8,5,3,5)
  const shoulder=joint('arm'+s,spine,s*15*broad,19,0),elbow=joint('elbow'+s,shoulder,0,-arm,0)
  const grip=joint('hand'+s,elbow,0,-arm+1,0)
  const pw=heavy?14:i===3?11:mage?6.7:7.2
  rod(shoulder,shade,[0,0,0],[0,-arm,0],w+.45,w-.3)
  oval(shoulder,steel,s*1.4,0,0,pw,pw*.8,pw*.94)
  band(shoulder,gold,-3,3,pw+1,pw+1,1)
  band(shoulder,cloth,0,pw*.65,pw+.9,pw*.74,1)
  band(shoulder,gold,pw*.63,1.3,pw*.76,pw*.65,1)
  facet(shoulder,gold,0,1,pw,pw*.52,pw*.61,2)
  facet(shoulder,glow,0,1,pw+1,pw*.32,pw*.39,1.6)
  if(heavy||i===9||i===3){
   for(const j of [-1,1])rod(shoulder,gold,[s*6,5,j*4],[s*(pw+4),pw*1.15,j*7],3.8,0,5)
  }
  const gauntlet=robot?11:heavy?8:5.8
  oval(elbow,dark,0,0,0,w,w,w)
  band(elbow,steel,-15,12,gauntlet*.78,gauntlet,1)
  for(const j of [-14,-6])band(elbow,gold,j,1.9,gauntlet+.4,gauntlet+.4,1)
  oval(grip,mage?skin:shade,0,0,0,gauntlet*.86,gauntlet,gauntlet)
  if(robot||i===5){
   for(let j=-1;j<=1;j++)block(grip,cloth,j*gauntlet*.6,-2,gauntlet*.76,gauntlet*.57,gauntlet*1.48,gauntlet*.65)
   facet(grip,glow,s*gauntlet,1,0,3,6,6)
   for(let j=-1;j<=1;j++){
    const x=j*gauntlet*.6
    oval(grip,steel,x,-5,gauntlet,gauntlet*.32,gauntlet*.51,gauntlet*.39)
    facet(grip,gold,x,-3,gauntlet*1.32,2.5,3,1.6)
    facet(grip,glow,x,-3,gauntlet*1.43,1.28,1.7,1)
   }
  }else if(dwarf){
   rod(grip,shade,[0,0,-12],[0,0,25],2.7)
   for(const z of [-10,6,12])rod(grip,gold,[0,0,z],[0,0,z+2],3.1)
   block(grip,steel,0,0,22,14,22,13)
   for(const j of [-1,1]){
    block(grip,gold,0,j*9,22,15,3,14)
    block(grip,dark,0,j*12,22,16,3.5,15)
    block(grip,glow,0,j*13.7,22,12,.9,11)
    facet(grip,glow,j*7,0,22,2,7,5)
   }
  }else if(i===6&&s===1){
   for(const j of sides){
    chain(grip,gold,[[0,0,0],[0,3,12*j],[0,0,23*j],[0,-8,30*j]],[2.5,2.8,1.8,.5])
    rod(grip,glow,[0,-8,30*j],[0,-13,0],.43)
    facet(grip,glow,0,4,12*j,2,3,5)
   }
  }else if(mage){
   if(s===1&&(i===2||i===10)){
    rod(grip,gold,[0,0,-32],[0,0,32],1.56)
    for(const j of sides)chain(grip,steel,[[0,0,25],[5*j,0,33],[4*j,0,41]],[2.8,2,.1])
    facet(grip,glow,0,0,35,4,4,8)
   }else{
    facet(grip,glow,0,0,10,5,5,7)
    for(let j=0;j<4;j++)facet(grip,gold,6*Math.cos(j*1.57),6*Math.sin(j*1.57),10,1,1,3)
   }
  }else if(i===3&&s===1){
   // Elongated heater shield on the off-hand.
   for(const [c,w,h,z] of [[gold,15,24,4],[cloth,13,21,6],[steel,10,17,8],[glow,5,11,10]])
    facet(grip,c,0,0,z,w,h,4)
  }else if(i!==6){
   const len=i===3?51:cat?41:i===4?37:29
   rod(grip,dark,[0,0,-9],[0,0,8],1.7)
   facet(grip,gold,0,0,-9,2.5,2.5,4)
   for(const j of sides)rod(grip,gold,[0,0,7],[j*9,0,10],2.2,.6)
   const curve=cat?8:i===4?4:0
   chain(grip,cat?gold:0xc7dfff,[[0,0,8],[0,0,len*.64],[s*curve,0,len]],[3.8,2.86,.06])
   chain(grip,glow,[[0,3.65,8],[0,2.92,len*.64],[s*curve,.1,len]],[1,.88,0])
   facet(grip,cloth,0,0,7,3,4,4)
  }
 }
 const geometry=new T.BufferGeometry()
 for(const [name,values,count] of [['position',v,3],['normal',n,3],['color',rgb,3],['skinWeight',weights,4]])
  geometry.setAttribute(name,new T.Float32BufferAttribute(values,count))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(jointsAt,4))
 geometry.setIndex(idx)
 return {geometry,joints,leg}
}
const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.19})
export function champion(i,host,height,large){
 if(!templates.has(i))templates.set(i,sculpt(i))
 const {geometry,joints,leg}=templates.get(i)
 const rig=new T.SkinnedMesh(geometry,finish),bones={},byId=[]
 rig.frustumCulled=false
 for(const j of joints){
  const node=new T.Bone();node.name=j.name;node.position.set(...j.local)
  ;(byId[j.parent]||rig).add(node)
  byId.push(node);bones[j.name]=node
 }
 rig.bind(new T.Skeleton(byId))
 const scale=height/(leg+54)
 rig.scale.setScalar(scale)
 host.add(rig)
 const heavy=[5,8,11].includes(i),mage=[1,2,7,10].includes(i),archer=i===6
 const root=bones.root,body=bones.chest,head=bones.head
 function pose(time,angle,phase,walking,wind,hit,skill,stun,hurt,entry,death){
  // Use the final part of the wind-up to carry the arm into the strike.
  // The weapon reaches its target on the simulation's damage frame.
  if(wind>.79){
   const p=(wind-.79)/.21,s=p*p*(3-2*p)
   wind=.79*(1-s)
   hit=s
  }
  const cycle=phase*2*PI,swing=walking?Math.sin(cycle):0
  const step=walking?Math.cos(cycle):0,idle=Math.sin(time*(heavy?2.6:3.45)+i)
  const recovery=4*hit*(1-hit),force=skill?1.26:1
  const recoil=Math.sin(hurt*PI),leap=skill?Math.sin(wind*PI)*[21,6,10,5,13,4,6,5,9,9,17,12][i]:0
  const spin=i===9&&skill&&hit&&!wind?2*PI*(1-hit):0
  rig.rotation.y=angle+spin+(large?.115*Math.sin(time):0)
  rig.position.y=height*((1-entry)**3*.58-death**3*.16)
  root.position.set(swing*1.1,leg+idle*.43+step*step*1.7+leap-3*wind-heavy*3*hit-6*Math.sin(entry*PI)-death*leg*.68,hit*(heavy?10:14)-wind*4-3*recoil)
  root.rotation.set(-death*1.38,.08*swing,death*.35)
  const twist=archer?-.5-.36*wind:mage?.23*wind-.28*hit:(.72*wind-.74*hit)*force
  body.rotation.set(.05+.13*Number(walking)-.19*wind+hit*(mage?.15:.43)-.24*recoil,twist-.14*swing,stun?.13*Math.sin(time*22):swing*.058+.08*wind)
  head.rotation.set(.07-.19*hit-.22*recoil+death*.6,-twist*.56+.12*swing,.045*idle)
  bones.mantle.rotation.set(.08+.26*Number(walking)+.11*idle+wind*.28+hit*.35,.19*swing+.12*idle,.07*idle)
  for(const s of [-1,1]){
   const lift=Math.max(0,-s*step),lead=s===-1
   const thigh=bones['thigh'+s],knee=bones['knee'+s],foot=bones['foot'+s]
   thigh.rotation.set(-.13+s*swing*.57-lift*.2-s*hit*.28-wind*.25-death*.66,0,s*.145)
   knee.rotation.x=.27+lift*.76+.37*wind+death*.83
   foot.rotation.set(-thigh.rotation.x-knee.rotation.x+lift*.35,s*.15,-s*.145)
   const arm=bones['arm'+s],elbow=bones['elbow'+s],hand=bones['hand'+s]
   let raise=.02-s*swing*.4,bend=.5-.11*idle,out=.26+.05*idle,yaw=0,grip=.22
   if(mage){
    raise+=.12+wind*.48+hit*.98
    out+=.15+wind*.75
    bend+=.62+.51*wind-.69*hit
    grip=.03+wind*.23
   }else if(archer){
    raise=lead?.34+.52*wind+.18*hit:.38+1.14*(wind+hit)
    bend=lead?.78+1.23*wind:.59-.49*(wind+hit)
    yaw=lead?-.28:.38;grip=lead?.14:raise+bend-1.55
   }else if(lead||skill||i===0||i===9){
    const weight=lead||heavy?1:.62
    raise+=weight*(wind*(heavy?2.33:1.62)+hit*1.24+recovery*.42)
    bend+=weight*(.61*wind-.39*hit)
    out+=weight*(heavy?.17:.94)*wind
    yaw=-s*weight*(.48*hit-.41*wind)
    grip+=weight*(.4*wind+hit*1.32+.24*recovery)
   }else{raise+=.39*hit-.2*wind;bend+=.24*wind;out+=.32*hit}
   if(skill){
    if(i===0){out+=.78*hit;bend-=.18*hit}
    if(i===2||i===10){raise+=.78*wind;out+=.28*hit}
    if(i===4){yaw+=s*.85*hit;out+=.54*recovery}
    if(i===5||i===11){raise+=.42*wind;out+=.33*recovery}
    if(i===7){raise+=wind*.95;bend+=.21*hit}
    if(i===8){raise+=lead?.26*wind:.33*hit;out+=.32*wind}
    if(i===9){out+=1.05*hit;raise-=.81*hit}
   }
   arm.rotation.set(-raise+death*.52,yaw,s*(out+death*.44),'YXZ')
   elbow.rotation.x=-bend
   hand.rotation.set(grip,s*(.26-.24*hit),i===8?.15*s:0)
  }
 }
 return {rig,pose,dispose:()=>rig.skeleton.dispose()}
}
