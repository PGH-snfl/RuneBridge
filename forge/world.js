import {T,PI,tau,group,tube,ring,stone,box,strut,shade,batch,bright,piece} from './shapes.js'

const iron='#1a1838',steel='#434070',silver='#a6b9ed',bronze='#845138',gold='#f5bc68'
const courts=[
 {deep:'#132979',shell:'#2263de',edge:'#53edff',light:'#edffff',glow:'#238dff',gem:['#1235c1','#2694ff','#44eaff','#eaffff']},
 {deep:'#731740',shell:'#ca1e4d',edge:'#ff7966',light:'#fff2c9',glow:'#ff214a',gem:['#990d49','#ff2451','#ff8662','#ffffbe']},
 {edge:'#d383ff',light:'#fff5ff',glow:'#9e40ff',gem:['#431f9c','#913bff','#e583ff','#f9feff']}
]
const halo=document.createElement('canvas');halo.width=halo.height=128
const pen=halo.getContext('2d'),gradient=pen.createRadialGradient(64,64,0,64,64,64)
for(const [r,a] of [[0,1],[.07,.8],[.21,.46],[.48,.15],[1,0]])gradient.addColorStop(r,'rgba(255,255,255,'+a+')')
pen.fillStyle=gradient;pen.fillRect(0,0,128,128)
const soft=new T.CanvasTexture(halo),lights=new Map()
export function radiance(parent,color,x,y,z,r){
 if(!lights.has(color))lights.set(color,new T.SpriteMaterial({map:soft,color,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false}))
 const sprite=new T.Sprite(lights.get(color))
 sprite.position.set(x,y,z);sprite.scale.set(r,r,1);parent.add(sprite)
 return sprite
}
// A single pointed crystal with differently lit internal facets. Colour is
// baked into the vertices so the dark faces survive the arena's strong fill.
const jewels=new Map(),glass=new T.MeshBasicMaterial({vertexColors:true})
function jewel(parent,c,x,y,z,w,h){
 if(!jewels.has(c)){
  const verts=[],colors=[],pal=c.gem.map(v=>new T.Color(v))
  const rim=(i,r,y)=>[Math.sin(i*PI/3)*r,y,Math.cos(i*PI/3)*r]
  function tri(a,b,d,j,k,l){
   verts.push(...a,...b,...d)
   for(const n of [j,k,l])colors.push(...pal[n].toArray())
  }
  for(let i=0;i<6;i++){
   const l=rim(i,.74,-.45),r=rim(i+1,.74,-.45),L=rim(i,1,.21),R=rim(i+1,1,.21)
   const n=[1,0,1,2,0,2][i]
   tri([0,-1,0],r,l,2,n,0)
   tri(l,r,R,0,n,n+1);tri(l,R,L,n,2,n+1)
   tri(L,R,[0,1,0],n,n+1,3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  jewels.set(c,geo)
 }
 const m=piece(parent,jewels.get(c),glass,x,y,z,w,h,w)
 m.castShadow=false
 return m
}
// Forged pointed fins, with raised central ridge and two bevels.
const wing=new T.BufferGeometry()
{
 const contour=[[0,-.18,0],[.5,.18,0],[.33,.52,0],[0,1,0],[-.33,.52,0],[-.5,.18,0]]
 const v=[]
 for(let i=0;i<6;i++){
  const a=contour[i],b=contour[(i+1)%6]
  v.push(...a,...b,0,.24,.45,...b,...a,0,.32,-.36)
 }
 wing.setAttribute('position',new T.Float32BufferAttribute(v,3));wing.computeVertexNormals()
}
function fin(p,c,x,y,z,w,h,lean=0){
 const m=piece(p,wing,c,x,y,z,w,h,w*.72)
 m.rotation.z=lean;return m
}
function crown(p,c,role){
 for(const s of [-1,1]){
  const lean=-s*(role?.44:.58)
  fin(p,bronze,s*14,3,1,12,role?29:23,lean)
  fin(p,gold,s*14,4,2,10,role?29:23,lean)
  fin(p,c.deep,s*14,4,4,8,role?26:21,lean)
  fin(p,bright(c.edge),s*15,6,6,3,role?21:15,lean)
  fin(p,silver,s*12,1,8,10,17,-s*.29)
 }
}
export function fort(scene,b){
 const large=b.big,c=courts[b.t],g=group(scene,b.x,0,b.y)
 const base=group(g),head=group(g,0,34,0)
 g.scale.setScalar(large?1.18:.94)
 shade(base,1,-2,37,33,.57)
 for(const [y,r,h,r2,color] of [[2,31,4,29,iron],[5,29,3,27,bronze],[7,27,2,26,gold],[10,26,5,23,steel],[15,23,7,19,c.deep],[22,19,9,21,c.shell],[26,22,2,22,iron],[28,22,2,23,gold],[31,23,4,20,c.deep],[33,20,2,18,c.edge]]){
  tube(base,color===c.edge?bright(c.edge):color,0,y,0,r,h,r2,8).rotation.y=PI/8
 }
 for(let i=0;i<8;i++){
  const p=group(base);p.rotation.y=i*PI/4
  fin(p,steel,0,7,24,13,24).rotation.x=-.22
  fin(p,silver,0,7,25,10,21).rotation.x=-.22
  fin(p,c.deep,0,8,25.6,7,16).rotation.x=-.22
  fin(p,bright(c.edge),0,8,26,3.4,13).rotation.x=-.22
  if(i%2)continue
  const crest=group(p,0,26,21)
  fin(crest,gold,0,-5,0,11,17)
  jewel(crest,c,0,0,3,3,6)
 }
 tube(head,iron,0,0,0,18,4,15,12)
 ring(head,bright(c.edge),0,2,0,14,.9)
 if(large){
  crown(head,c,true)
  for(const s of [-1,1]){
   fin(head,gold,s*14,2,-8,14,35,-s*.12)
   fin(head,c.shell,s*14,3,-6,11,31,-s*.12)
   fin(head,bright(c.light),s*14,8,-3,2,20,-s*.12)
  }
  for(const s of [-1,1])strut(head,gold,[s*15,3,11],[0,11,17],2.4,1.2)
 }else{
  crown(head,c,false)
  // A forked focus turns toward the nearest target.
  for(const s of [-1,1]){
   strut(head,gold,[s*10,3,3],[s*6,14,24],4,0,5)
   strut(head,bright(c.light),[s*9,6,5],[s*6,14,22],1.8,0,5)
  }
  head.rotation.y=b.t?0:PI
 }
 batch(base);batch(head)
 const socket=group(head,0,large?21:13,large?0:3)
 jewel(socket,c,0,0,0,large?12:8.5,large?24:15)
 const orbit=group(socket)
 const orbitSize=large?16:11
 ring(orbit,gold,0,0,0,orbitSize,.92).castShadow=false
 for(const s of [-1,1])jewel(orbit,c,orbitSize*s,0,0,1.9,3.3)
 const blaze=radiance(socket,c.glow,0,4,6,large?90:60)
 const flash=radiance(socket,c.light,0,4,10,19)
 const wounds=group(g)
 for(let j=0;j<4;j++){
  const a=j*PI/2+.6
  const plume=group(wounds,Math.cos(a)*18,21,Math.sin(a)*18)
  jewel(plume,courts[1],0,0,0,3,9)
  radiance(plume,'#ff5423',0,0,1,27)
  for(let k=0;k<3;k++)stone(plume,k%2?'#392444':'#543045',0,k*6,0,3,4,3).castShadow=false
 }
 return {g,head,animate(time,recoil,b){
  wounds.visible=b.hp<b.max*.55
  if(wounds.visible)wounds.children.forEach((p,j)=>{
   p.visible=j<2||b.hp<b.max*.24
   p.scale.y=1+.18*Math.sin(time*9+j)
   for(let k=2;k<5;k++){
    const ash=p.children[k],age=(time*.85+k/3+j*.25)%1
    ash.position.set(age*(6+j),age*34+5,Math.sin(time+k)*3)
    ash.scale.setScalar(4*Math.sin(PI*age))
   }
  })
  const phase=time*1.7+b.x*.02+b.t
  socket.position.y=(large?21:13)+1.9*Math.sin(phase)
  socket.rotation.y=time*.59+b.x
  orbit.rotation.z=Math.sin(phase*.7)*.49
  orbit.rotation.x=.36
  blaze.scale.setScalar((large?63:38)+6*Math.sin(phase)+recoil*24)
  flash.scale.setScalar(7+recoil*45+b.hit*165)
 }}
}

// Stone and gold cantilevers lock into either shore. The central rune is
// independent of the bridge so the energy pickup can disappear on capture.
function gateway(stage,x){
 const deck=group(stage,x,0,347)
 box(deck,iron,0,-2,0,46,7,69,1)
 for(let j=-4;j<=4;j++){
  const y=2.55-j*j*.09
  box(deck,j%2?'#6878ac':'#8395bb',0,y,j*7.6,38,2,7.44,1)
  for(const s of [-1,1]){
   box(deck,gold,s*14,y+1,j*7.6,1.3,.36,7.5)
   if(Math.abs(j)>=2)box(deck,bright('#bce6ff'),s*4.35,y+1.1,j*7.6,9.9,.3,1.4).rotation.y=-Math.sign(j)*s*.4
  }
 }
 for(const s of [-1,1]){
  box(deck,bronze,21*s,2,0,5,7,66,1)
  box(deck,gold,21*s,5,0,5,1.5,63)
  box(deck,bright('#74e6ff'),21*s,6,0,2,.8,63)
  for(const k of [-1,1]){
   const post=group(deck,s*22,0,k*29)
   tube(post,iron,0,5,0,6,12,5,6)
   tube(post,gold,0,11,0,6,3,4,6)
   jewel(post,courts[2],0,17,0,4,9)
  }
 }
 tube(deck,iron,0,4,0,14,1,14,8)
 ring(deck,gold,0,5,0,13,1.1)
 ring(deck,bright('#9edbff'),0,5,0,10,.57)
}

function constellation(scene,rand){
 const p=[],col=[]
 for(let i=0;i<440;i++){
  const x=rand()*1360-680,z=rand()*960-480,dim=Math.abs(x)<180&&Math.abs(z)>31?.4:1
  p.push(210+x,5+rand()*48,347+z)
  col.push(.64*dim,(.55+rand()*.45)*dim,dim)
 }
 const field=new T.BufferGeometry()
 field.setAttribute('position',new T.Float32BufferAttribute(p,3))
 field.setAttribute('color',new T.Float32BufferAttribute(col,3))
 const dust=new T.Points(field,new T.PointsMaterial({size:6,map:soft,depthWrite:false,transparent:true,blending:T.AdditiveBlending,vertexColors:true}))
 scene.add(dust)
 return time=>{
  dust.position.set(Math.sin(time*.35)*10,Math.sin(time*.53)*9,0)
  dust.material.opacity=.57+.24*Math.sin(time*2)
 }
}

// The road and foundation anchors use simulation coordinates at every camera
// angle. UV rows follow the engraved plinths on the original 1024x1536 painting.
function sanctuary(scene,art){
 const rows=[[0,20],[275,150],[426,218],[727,320],[807,374],[1108,476],[1258,544],[1536,674]]
 const geo=new T.PlaneGeometry(490,654,1,rows.length-1)
 for(let i=0;i<rows.length;i++)for(let j=0;j<2;j++){
  const k=i*2+j
  geo.attributes.position.setXYZ(k,j?455:-35,0,rows[i][1])
  geo.attributes.uv.setXY(k,j,1-rows[i][0]/1536)
 }
 geo.computeVertexNormals()
 const floor=new T.Mesh(geo,new T.ShaderMaterial({
  uniforms:{art:{value:art},astral:{value:true}},
  vertexShader:`varying vec2 st;
   void main(){ st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform sampler2D art;uniform bool astral;varying vec2 st;
   void main(){
    vec3 c=texture2D(art,st).rgb;
    vec2 d=min(st,1.-st);
    float edge=min(d.x,d.y*1.5);
    float dark=astral?smoothstep(.009,.046,c.g):smoothstep(.003,.025,max(max(c.r,c.g),c.b));
    float voidColor=(1.-dark)*(1.-smoothstep(.11,.21,edge));
    float mask=smoothstep(0.,.019,edge)*(1.-voidColor*.93);
    mask*=mix(1.,smoothstep(.01,.18,d.x),1.-smoothstep(.017,.031,abs(st.y-.5)));
    c=c*vec3(.81,.86,.99)+vec3(.004,.004,.02);
    gl_FragColor=vec4(c,mask);
    #include <colorspace_fragment>
   }`,
  transparent:true
 }))
 floor.renderOrder=-10;scene.add(floor)
 const shadow=new T.Mesh(geo,new T.ShadowMaterial({opacity:.42,color:0x0b082b,depthWrite:false}))
 shadow.renderOrder=-9;shadow.position.y=.08;shadow.receiveShadow=true;scene.add(shadow)
 return floor.material.uniforms
}

export async function arena(scene){
 const loader=new T.TextureLoader()
 const [sky,art]=await Promise.all(['void','sanctum'].map(k=>loader.loadAsync('art/'+k+'.png')))
 sky.colorSpace=art.colorSpace=T.SRGBColorSpace
 art.anisotropy=4
 scene.background=sky
 const surface=sanctuary(scene,art)
 const stage=group(scene)
 let seed=864
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const drift=constellation(scene,rand)
 const runes=[97,323].map(x=>{
  gateway(stage,x)
  const g=group(scene,x,19,347)
  jewel(g,courts[0],0,0,0,6.5,11)
  ring(g,bright('#deffff'),0,0,0,10,.84).rotation.x=.38
  radiance(g,'#42dcff',0,0,3,56)
  return g
 })
 const embers=[]
 for(const s of [-1,1]){
  // Crystals raised above the cliff rim, outside the playable lanes.
  for(const dz of [-246,-100,100,246]){
   const c=courts[2],x=210+s*(Math.abs(dz)>120?199:212)
   const clump=group(stage,x,0,347+dz)
   for(let k=-1;k<=1;k++){
    const h=9+rand()*11
    jewel(clump,c,k*8,h*.6,rand()*7,h*.41,h).rotation.z=-k*.49
   }
   embers.push(radiance(scene,c.glow,x,17,347+dz,75))
  }
 }
 for(const side of [-1,1]){
  const c=courts[side<0?1:0]
  for(const x of [97,210,323]){
   const z=347+side*(x===210?304:295)
   embers.push(radiance(scene,c.glow,x,9,z,74))
  }
 }
 batch(stage)
 // The split in the floor breathes, then briefly flares under each pickup.
 // Keep the veil parallel to the rift. A billboard would intersect the floor
 // half way up at an oblique camera angle.
 const veil=new T.PlaneGeometry(1,1)
 const mist=['#9944e5','#572acb'].map(color=>new T.MeshBasicMaterial({
  map:soft,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false
 }))
 const wisps=Array.from({length:9},(_,i)=>{
  const w=new T.Mesh(veil,mist[i%2])
  w.position.y=1;w.rotation.x=-PI/2;scene.add(w)
  return w
 })
 const animate=(time,state)=>{
  drift(time)
  runes.forEach((g,i)=>{
   g.visible=state.runes[i];g.rotation.y=time*1.45;g.position.y=19+Math.sin(time*3+i)*2.8
  })
  embers.forEach((g,i)=>g.scale.setScalar(70+13*Math.sin(time*1.7+i)))
  wisps.forEach((g,i)=>{
   const t=time*.72+i*1.4
   g.position.x=210+56*(i-4)+Math.sin(t)*20
   g.position.z=347+Math.sin(t*.91)*6
   g.scale.set(64+22*Math.cos(t),25+12*Math.sin(t),1)
  })
 }
 let current=0,version=0
 const palettes=[['#9944e5','#572acb'],['#ff6c18','#da3414'],['#8bfaff','#256dff'],['#55df95','#ff7dae'],['#05e3df','#174cc8']]
 animate.change=async id=>{
  const request=++version
  if(id===current)return
  const texture=id?await loader.loadAsync('art/'+['sanctum','ember','frost','grove','deep'][id]+'.png'):art
  if(request!==version){if(id)texture.dispose();return}
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  if(current)surface.art.value.dispose()
  current=id;surface.art.value=texture;surface.astral.value=id===0
  const palette=palettes[id]
  scene.fog.color.set(['#3d3579','#663130','#478cb2','#235444','#0c4976'][id])
  scene.backgroundIntensity=1
  mist.forEach((m,j)=>m.color.set(palette[j]))
  for(const e of embers.slice(0,4)){
   if(!lights.has(palette[0]))lights.set(palette[0],new T.SpriteMaterial({map:soft,color:palette[0],transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
   e.material=lights.get(palette[0])
  }
 }
 return animate
}

// A scaled-down version of the core plinth for the gallery and battle portrait.
export function dais(scene){
 const pad=group(scene)
 tube(pad,iron,0,-3,0,14,5,20,12)
 tube(pad,bronze,0,-1.6,0,19.5,1.1,20,12)
 tube(pad,gold,0,-1,0,20,.46,20,12)
 tube(pad,steel,0,-.55,0,19.8,.84,18.8,12)
 tube(pad,'#2a3057',0,-.1,0,18.8,.52,18.8,12)
 ring(pad,gold,0,.19,0,17.8,.36)
 ring(pad,bright('#61d4ff'),0,.2,0,14.9,.24)
 ring(pad,gold,0,.2,0,12.8,.19)
 for(let i=0;i<12;i++){
  const spoke=group(pad);spoke.rotation.y=i*PI/6
  fin(spoke,gold,0,-2.8,18.1,3.6,2.1).rotation.x=.6
  jewel(spoke,courts[0],0,-1.6,19.5,1.15,1.3)
  box(spoke,bright('#fff7dc'),0,.3,16.4,1.2,.2,1.2).rotation.y=PI/4
 }
 batch(pad)
 radiance(pad,'#337fff',0,-6,0,29)
 return pad
}
