import {T,group,PI,stone,bright,ring,strut} from './shapes.js'
import {frames,passing,diagonal} from './atlas.js'
const images={},cache=new Map()
const closeups=[]
function retain(key,result,large){
 cache.set(key,result)
 if(!large)return
 closeups.push(key)
 if(closeups.length<=50)return
 const old=closeups.shift(),item=cache.get(old)
 item.geo.dispose();item.material.map.dispose();item.material.dispose()
 cache.delete(old)
}
export const stride=[9,10,10,9,10,10,11,10,13.375,11,10,12]
const sizes=[43,50,50,54,48,58,49,50,48,54,53,56]
export const tones=['#60d7a5','#ff693b','#cc80ff','#70baff','#ff4962','#ffbd40','#52eeda','#e53665','#56baff','#ffcc39','#8befff','#ff8337']
export async function loadArt(){
 const names=['faces','portraits','transit',...Array.from({length:12},(_,i)=>(i<8?'unit':'actor')+i),'pass0','pass4','diag0','diag2','diag4','diag6']
 await Promise.all(names.map(async name=>{
  const img=images[name]=new Image()
  img.src='art/'+name+(/^(portraits|transit|actor)/.test(name)?'.png':'.webp')
  await img.decode()
 }))
}
function canvas(w,h){
 const el=document.createElement('canvas');el.width=w;el.height=h;return el
}
export function icon(i){
 const el=canvas(240,240),c=el.getContext('2d')
 const pitch=i<8?443.5:627,cols=i<8?4:2,index=i<8?i:i-8
 c.imageSmoothingQuality='high'
 c.drawImage(i<8?images.faces:images.portraits,index%cols*pitch+5,Math.floor(index/cols)*pitch+5,pitch-10,pitch-10,0,0,240,240)
 return el.toDataURL('image/webp',.97)
}
// Four directional rows per character. Each tuple anchors the torso over the
// supporting foot, independently of the weapon's reach and VFX bounds.
const rows=[
 [0,256,511,766,1024],[0,256,500,761,1024],[0,256,494,749,1024],[0,255,512,768,1024]
]
const anchors=[
 [[143,132,125,119,123,119],[124,118,122,119,114,126],[137,129,118,115,123,111],[130,121,116,111,102,127]],
 [[141,137,132,133,130,118],[127,122,111,104,109,112],[138,137,114,117,115,124],[130,127,107,97,92,113]],
 [[133,130,125,100,125,124],[115,113,113,83,106,110],[127,124,125,97,126,127],[115,112,117,90,113,125]],
 [[127,129,140,114,132,130],[127,127,138,119,132,116],[127,125,110,113,128,130],[129,130,133,112,131,127]]
]
const heights=[[228,215,227,226],[227,204,230,229],[232,201,223,235],[231,229,236,233]]
const passingY=[0,292,607,905,1254]
const passingX=[0,313,627,940,1254]
const hips=[[160,142,152,154],[157,149,155,154],[158,135,158,147],[154,153,155,158]]
function source(i,dir,p){
 if(i<8){
  if(dir%2)return [images['diag'+(i&6)],...diagonal[i>>1][(i%2)*2+(dir>>1)][[0,1,2,3,2,4,0][p]]]
  if(p===6)return [images['pass'+(i&4)],...passing[i>>2][dir>>1][i%4]]
  return [images['unit'+i],...frames[i][dir>>1][p]]
 }
 const id=i-8,r=[0,3,1,2,2][dir]
 if(p===6)return [images.transit,passingX[r],passingY[id],passingX[r+1]-passingX[r],passingY[id+1]-passingY[id],hips[id][r],0,[265,290,274,319][id]]
 const ys=rows[id],xs=[0,256,512,768,1024,1280,1536]
 if(id===0&&r)xs[3]=764
 if(r===3&&id!==3)xs[5]=1269
 return [images['actor'+i],xs[p],ys[r],xs[p+1]-xs[p],ys[r+1]-ys[r],anchors[id][r][p],0,heights[id][r]]
}
// Joint heights in the original foot-relative coordinates, never image bounds.
// The short hammer fighter and broad golem carry their weight lower.
const joints=sizes.map((_,i)=>i===8?[0,.29,.49,.68]:i===11?[0,.33,.55,.76]:[0,.41,.62,.81])
const smooth=x=>x*x*(3-2*x)
const ease=(a,b,x)=>smooth(Math.min(1,Math.max(0,(x-a)/(b-a))))
function weightRelief(geo,levels){
 const pos=geo.attributes.position
 const indices=new Uint16Array(pos.count*4),weights=new Float32Array(indices.length)
 for(let j=0;j<pos.count;j++){
  const y=pos.getY(j)
  let k=0
  while(k<2&&y>levels[k+1]+.075)k++
  const blend=ease(levels[k+1]-.075,levels[k+1]+.075,y)
  indices[j*4]=k;indices[j*4+1]=k+1
  weights[j*4]=1-blend;weights[j*4+1]=blend
 }
 geo.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
 geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
}
function rig(base,levels){
 const mesh=new T.SkinnedMesh(base.geo,base.material)
 const bones=levels.map(()=>new T.Bone())
 bones.forEach((bone,j)=>{
  if(j)bone.position.y=levels[j]-levels[j-1]
  ;(j?bones[j-1]:mesh).add(bone)
 })
 mesh.bind(new T.Skeleton(bones))
 // The bound changes as we switch authored weapon and body poses.
 mesh.frustumCulled=false
 return mesh
}
// Distance from the silhouette controls relief depth. Each authored action
// gets its own mesh and UVs. No scaling of a single pose into a different pose.
function relief(i,dir,p,large){
 const key=[i,dir,p,+large].join('/')
 if(cache.has(key))return cache.get(key)
 const [img,x,y,w,h,px,py,H]=source(i,dir,p)
 const k=Math.min(1,(large?350:122)/H), W=Math.round(w*k),L=Math.round(h*k)
 const tile=canvas(W,L),ctx=tile.getContext('2d')
 ctx.imageSmoothingQuality='high';ctx.drawImage(img,x,y,w,h,0,0,W,L)
 const pixels=ctx.getImageData(0,0,W,L),data=pixels.data
 // Remove residual low-coverage matte in the generated sheets before mipmapping.
 if(i>=8){
   const cutoff=p===6?100:[216,110,148,210][i-8]
   for(let j=3;j<data.length;j+=4)data[j]=Math.min(255,Math.max(0,(data[j]-cutoff)*255/(244-cutoff)))
   ctx.putImageData(pixels,0,0)
 }
 let foot=py*k
 if(!py)for(let row=L-1;row>0;row--){
   let count=0
   for(let col=0;col<W;col++)if(data[(row*W+col)*4+3]>105)count++
   if(count>W*.065){foot=row;break}
 }
 const nx=large?64:20,ny=Math.round(nx*h/w),stride=nx+1
 const geo=new T.PlaneGeometry(W,L,nx,ny),v=geo.attributes.position
 const dist=new Float32Array(v.count)
 for(let j=0;j<v.count;j++){
   const a=j%stride,b=Math.floor(j/stride)
   const ix=Math.min(W-1,Math.round(a*W/nx)),iy=Math.min(L-1,Math.round(b*L/ny))
   if(a&&b&&a<nx&&b<ny&&data[(iy*W+ix)*4+3]>104)
    dist[j]=1+Math.min(dist[j-1],dist[j-stride])
 }
 for(let j=v.count-1;j>=0;j--){
   if(dist[j])dist[j]=Math.min(dist[j],1+dist[j+1],1+dist[j+stride])
   const d=Math.min(1,dist[j]*5/nx)
   v.setXYZ(j,v.getX(j)+W*.5-px*k,v.getY(j)+foot-L*.5,W*.095*Math.sqrt(d*(2-d)))
 }
 geo.scale(1/(H*k),1/(H*k),1/(H*k));geo.computeVertexNormals()
 weightRelief(geo,joints[i])
 const tex=new T.CanvasTexture(tile);tex.colorSpace=T.SRGBColorSpace
 const material=new T.MeshStandardMaterial({map:tex,alphaTest:.32,roughness:.85,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.57,color:0xaaaaaa,side:T.DoubleSide})
 const result={geo,material}
 retain(key,result,large);return result
}
// Sweep ribbons are shared by every instance of an attack. Local +Z points
// at the simulation target, so camera elevation never changes the strike.
const ribbons=new Map(),inks=new Map()
function arc(id,vertical){
 if(!ribbons.has(vertical)){
  const v=[],c=[],tri=[]
  for(let j=0;j<=32;j++){
   const t=j/32,a=(t-.5)*(vertical?1.85:2.6)
   const thickness=Math.sin(t*PI)**.7
   for(const k of [0,1,2]){
    const r=.5-[.105,.027,0][k]*thickness,x=Math.sin(a)*r,z=Math.cos(a)*r
    v.push(...(vertical?[.09,-x,z]:[x,x*.22,z]))
    const b=[.14,1,.6][k]
    c.push(b,b,b,[0,.86,0][k]*thickness)
    if(k&&j){const p=j*3+k;tri.push(p-4,p-3,p,p-4,p,p-1)}
   }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(c,4))
  geometry.setIndex(tri);ribbons.set(vertical,geometry)
 }
 if(!inks.has(id))inks.set(id,new T.MeshBasicMaterial({color:tones[id],side:T.DoubleSide,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 return new T.Mesh(ribbons.get(vertical),inks.get(id))
}
// Tilt of the cutting plane, start of acceleration, return to guard,
// shoulder twist on the return stroke, and how much the torso follows.
const strokes=[
 [.52,.53,.63,-1,.12],  // paired blades
 [.00,.61,.76,.80,.05], // fire
 [.00,.51,.69,-1,.02],  // astral bolt
 [.36,.48,.87,-.84,.16],// greatsword
 [-.69,.42,.51,-1,.11], // quick reverse cut
 [.04,.66,.92,.80,.26], // siege
 [.00,.72,.46,-1,.04],  // bow
 [-.19,.56,.72,-1,.07], // claw
 [.24,.52,.83,-1,.23],  // hammer
 [.12,.42,.84,-.9,.09], // scimitar
 [.00,.62,.72,.72,.05], // staff
 [.00,.67,.77,-1,.18]   // gauntlet
]
// Local +Z follows the velocity. The gallery and arena use the same missiles.
export function missile(i){
 const g=group(),ink=bright(tones[i]),white=bright('#f3ffff')
 if(i===6){
  strut(g,white,[0,0,-12],[0,0,4],.63)
  strut(g,ink,[0,0,2],[0,0,9],2.45,.03)
  for(const sign of [-1,1])strut(g,ink,[0,0,-6],[sign*2.4,0,-12],1,.32)
 }else if(i===10){
  strut(g,ink,[0,0,-5],[0,0,9],3.4,.01,5)
  for(const sign of [-1,1])strut(g,white,[sign*2,0,-7],[0,0,5],1.15,.05,4)
 }else if(i===2){
  stone(g,white,0,0,0,3.4,3.4,3.4,1)
  for(const sign of [-1,1])ring(g,ink,0,0,0,5.8,.58).rotation.x=sign*.7
 }else{
  stone(g,bright('#ffb340'),0,0,0,4.8,4.8,5.7,1)
  stone(g,white,0,0,2,3,3,4.2)
  for(let j=0;j<5;j++){
   const a=j*2*PI/5
   strut(g,ink,[Math.sin(a)*3,Math.cos(a)*3,0],[0,0,-11-j*1.7],2,.08)
  }
 }
 g.traverse(o=>{o.castShadow=o.receiveShadow=false})
 return g
}
export function flight(g,i,t,dx,dz,dy){
 const arc=i===1?12:i===2?7:i===6?1:4
 const travel=Math.hypot(dx,dz)
 g.position.set(dx*t,dy*t+4*arc*t*(1-t),dz*t)
 g.rotation.set(-Math.atan2(dy+4*arc*(1-2*t),travel),Math.atan2(dx,dz),i===6?0:t*PI,'YXZ')
}
function combatMotion(root,i,h){
 const slam=[5,8,11].includes(i),magic=[1,2,10].includes(i),pierce=i===6
 const slash=group(root),flow=group(slash)
 const trails=[arc(i,slam),arc(i,slam)]
 flow.add(...trails)
 const core=stone(slash,bright('#f6ffff'),0,0,0,1,1,1)
 const dust=Array.from({length:7},()=>stone(slash,bright(tones[i]),0,0,0,1,1,1))
 return (angle,wind,hit,skill,hand,prep,elapsed)=>{
  slash.visible=!!(wind||hit)
  if(!slash.visible)return
  slash.rotation.y=angle
  slash.scale.setScalar(h)
  const t=1-hit,charge=wind||hit
  const power=skill?1.15:1
  const side=hand&&!skill?-1:1,cut=strokes[i]
  const sweep=wind?ease(cut[1],1.42,prep):ease(cut[1],1.42,1+elapsed)
  flow.visible=!magic&&!pierce&&(skill?hit>0:i!==11&&sweep>0&&(wind>0||elapsed<.64))
  if(flow.visible){
   const track=skill?t:sweep
   const end=skill?1:wind?Math.sqrt(sweep*1.8):1-ease(.32,.64,elapsed)
   flow.scale.setScalar((.84+.22*Math.sin(track*PI))*power*end)
   flow.position.set(slam?side*.06:0,slam?.63-.36*track:.47,.08)
   const a=(track-.45)*(slam?1.14:1.72)
   flow.rotation.set(slam?a:0,slam?0:a*side,skill?0:side*cut[0],'ZXY')
   trails[1].visible=skill||i===0||i===7
   trails[1].position.set(slam?-.21:0,i===7?.046:.075,0)
   trails[1].rotation.y=slam?0:-side*.18
  }
  core.visible=magic||pierce||!!hit
  const y=magic?.66:pierce?.62:i===11?.49:slam?.24:.46
  core.position.set(side*(i===11?.15:0),y,wind?.27:.42+.14*t)
  core.scale.setScalar((magic?.044:.025)*charge*power)
  for(let j=0;j<dust.length;j++){
   const m=dust[j],a=j*2.4+charge*2
   const radius=hit?.08+t*.29:.025+(1-wind)*.23
   m.visible=magic||!!hit||skill
   m.position.set(Math.sin(a)*radius+core.position.x,y+Math.cos(a)*radius,wind?.28:.43+t*.13)
   m.rotation.set(-a*.18,a,-a)
   m.scale.setScalar(charge*(magic?.016:.012)*power)
   m.scale.y*=magic?1.6:3.5
  }
 }
}

export function hero(i,t=0,large=false){
 const root=group(),pivot=group(root),mesh=rig(relief(i,t?4:0,0,large),joints[i])
 const [,hipsBone,chest,neck]=mesh.skeleton.bones
 pivot.add(mesh)
 const h=large?([33,36,36,35][i-8]||35):sizes[i]
 mesh.scale.setScalar(h)
 // Soft contact crescent and directional flecks rotate with the unit.
 const footwork=group(root)
 if(!large){
  const tint=bright(t?'#ff7891':'#68faff')
  ring(footwork,tint,0,1,0,h*.277,.8)
  for(let j=-1;j<=1;j++){
   const gem=stone(footwork,tint,j*4.5,1,h*.31-Math.abs(j)*1.3,1.65,.7,j?1.6:3)
   gem.rotation.y=j*.27
  }
 }
 const strike=combatMotion(root,i,h)
 const preview=large&&[1,2,6,10].includes(i)?missile(i):null
 if(preview)root.add(preview)
 // The halo follows the ground, while impact particles follow the strike direction.
 const cast=group(root),spark=bright(tones[i]),flash=bright('#ffefc4')
 const aura=ring(cast,spark,0,1.5,0,h*.38,h*.013)
 const motes=Array.from({length:12},(_,j)=>stone(cast,j%3?spark:flash,0,0,0,1,1,1))
 const model={root,height:h,heading:t?0:PI,pose,dispose:()=>mesh.skeleton.dispose()}
 const heavy=[5,8,11].includes(i),caster=[1,2,6,10].includes(i)
 const drive=[.17,.045,.038,.14,.2,.12,.035,.15,.16,.13,.037,.13][i]
 const twist=[.21,.13,-.14,.24,-.29,.11,.19,-.22,.15,.28,-.12,.16][i]
 function pose(time,walk,wind=0,hit=0,skill=false,stun=false,elevation=.17,hurt=0,entry=1,death=0,hand=0){
  if(stun||death){wind=hit=0;walk=null;skill=false}
  if(wind||hit)walk=null
  const prep=wind,elapsed=1-hit
  wind=ease(0,1,wind);hit=ease(0,1,hit)
  const drop=ease(.12,.87,death),land=ease(.55,.8,entry)*(1-ease(.8,1,entry))
  const phase=walk==null?0:(walk/(2*stride[i]))%1
  const angle=model.heading+(i===9&&skill&&hit?2*PI*(1-hit):0)
  footwork.visible=!death
  footwork.rotation.y=model.heading
  strike(angle,wind,hit,skill,hand,prep,elapsed)
  if(preview){
   preview.visible=!skill&&hit>0&&elapsed<.74
   if(preview.visible){
    const t=elapsed/.74
    flight(preview,i,t,Math.sin(angle)*h*.45,Math.cos(angle)*h*.45,-4)
    preview.position.y+=h*.63
    preview.position.x+=Math.sin(angle)*h*.29
    preview.position.z+=Math.cos(angle)*h*.29
    preview.scale.setScalar(.56*(1-ease(.68,1,t)))
   }
  }
  cast.visible=!!(skill&&(wind||hit))
  if(cast.visible){
   const release=hit>0,progress=release?1-hit:wind
   cast.rotation.y=angle
   aura.scale.setScalar(h*.38*(release?1+progress*.26:.58+.42*wind))
   for(const [j,m] of motes.entries()){
    const a=j*2.4+progress*2,r=h*(release?.19+progress*.37:.46-wind*.17)
    m.position.set(r*Math.cos(a),h*(.11+j%4*.12+progress*.37),r*Math.sin(a)+(release?progress*h*.28:0))
    m.scale.setScalar(h*(release?hit:wind)*.028);m.scale.y*=1.8
   }
  }
  const heading=(Math.round(angle*4/PI)%8+8)%8,dir=Math.min(heading,8-heading)
  let p=0
  if(wind>0)p=skill&&prep>.33?4:2
  else if(hit>0)p=elapsed<(skill?.78:strokes[i][2])?(skill?5:3):0
  else if(walk!=null)p=i<8&&dir%2?+(phase>=.5):[0,6,1,6][Math.floor(phase*4)]
  const frame=relief(i,dir,p,large)
  mesh.geometry=frame.geo;mesh.material=frame.material
  mesh.scale.x=heading>4?-h:h
  // Travel drives the walk cycle. Start the forward stroke before the hit
  // tick, then brake under load and unwind more slowly than the swing.
  const q=Math.sin(phase*2*PI),sway=q*(heavy?.043:.026)
  const [,start,finish,reverse,bend]=strokes[i]
  const load=skill?.66:start
  const impact=ease(load,1.06,wind?prep:hit?1+elapsed:0)
  const brace=ease(0,load,prep)*(1-impact)
  const thrust=impact*(wind?1:1-ease(.12,skill?.88:finish,elapsed))
  const recoil=ease(0,.22,1-hurt)*ease(0,.78,hurt)
  const kick=caster&&!skill&&hit?Math.sin(PI*ease(0,.55,elapsed)):0
  const step=h*(drive*thrust-brace*(caster?.02:heavy?.078:.054)-recoil*.06-kick*.048)
  const lean=(brace*.13-thrust*.115)*(caster?.48:1)+recoil*.12
  const side=heading>4?-1:1
  pivot.position.set(Math.sin(angle)*step-(large?side*h*drop*.39:0),large?1.2:2,Math.cos(angle)*step)
  pivot.rotation.x=-elevation
  const breath=Math.sin(time*(heavy?2.15:2.8))*(1-drop)
  const pitch=land*.16+drop*.19+thrust*(skill?.12:bend)-brace*(heavy?.14:.07)-recoil*.13-kick*.09
  const turn=twist*(hand&&!skill?reverse:1)*(brace-thrust)+q*.086
  hipsBone.rotation.set(pitch,turn*.35,lean*.56+sway)
  chest.rotation.set(pitch*.4+breath*.016,turn*.65,lean*.44-sway*.65)
  neck.rotation.set(-pitch*.86,-turn*.57,-lean*.6-sway*.25)
  mesh.rotation.set(0,large?Math.sin(time*1.15)*.14*(1-drop):0,
   side*((stun?.046*Math.sin(time*23):0)+.11*Math.sin(PI*death)-drop*1.46))
  const lift=walk==null?0:(heavy?.019:.032)*q*q
  const rise=skill?(caster?.078*wind+.065*hit:heavy?.047*brace:.034*brace):0
  const jump=skill&&i===0?.16*Math.sin(PI*wind):0
  mesh.position.y=h*(lift+rise+jump+(1-entry)**3*.41+drop*.14)
 }
 return model
}
