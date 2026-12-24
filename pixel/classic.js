// Rune Bridge articulated characters. Orthographic software renderer for WebViews:
// each bone carries analytic ellipsoids. Intersect the camera ray with each
// transformed quadric, sharing a z buffer and shaded normal field per sprite.
// All dimensions in model units (boot 0, head ~100). +z points forward.
const drawClassic=(()=>{
 const {sin,cos,sqrt,min,max,PI}=Math, tau=2*PI
 const cache=new Map(),buffers=new Map()
 let depth,data,side,scale,cacheBytes=0
 const budget=16*1024*1024
 const dot=(v,k,x,y,z)=>v[k]*x+v[k+1]*y+v[k+2]*z
 function joint(p,x=0,y=0,z=0,pitch=0,yaw=0,roll=0){
  const a=cos(pitch),b=sin(pitch),d=cos(yaw),e=sin(yaw),g=cos(roll),h=sin(roll)
  const r=[d*g+e*b*h,-d*h+e*b*g,e*a,a*h,a*g,-b,-e*g+d*b*h,e*h+d*b*g,d*a]
  if(!p)return r.concat([x,y,z])
  const m=new Float64Array(12)
  for(let k=0;k<9;k+=3){
   for(let j=0;j<3;j++)m[k+j]=dot(p,k,r[j],r[j+3],r[j+6])
   m[9+k/3]=p[9+k/3]+dot(p,k,x,y,z)
  }
  return m
 }
 function shell(p,x,y,z,a,b,d,color,metal=0){
  const cx=p[9]+dot(p,0,x,y,z),cy=p[10]+dot(p,3,x,y,z),cz=p[11]+dot(p,6,x,y,z)
  const ox=side/2+scale*cx-.5,oy=side*.73-scale*cy-.5
  const rx=1/(a*a),ry=1/(b*b),rz=1/(d*d)
  const metric=(i,j)=>p[i]*p[j]*rx+p[i+1]*p[j+1]*ry+p[i+2]*p[j+2]*rz
  const zz=metric(6,6),zx=metric(0,6)/zz,zy=metric(3,6)/zz
  const xx=metric(0,0)-zx*zx*zz,xy=metric(0,3)-zx*zy*zz,yy=metric(3,3)-zy*zy*zz
  const vv=yy-xy*xy/xx,hy=scale/sqrt(vv)
  const r=color>>16,g=(color>>8)&255,blue=color&255
  for(let j=max(0,Math.ceil(oy-hy)),end=min(side-1,oy+hy);j<=end;j++){
   const v=(oy-j)/scale,mid=ox-scale*xy*v/xx,hx=scale*sqrt(max(0,(1-v*v*vv)/xx))
   for(let i=max(0,Math.ceil(mid-hx)),last=min(side-1,mid+hx);i<=last;i++){
    const u=(i-ox)/scale,k=j*side+i
    const s=sqrt(max(0,(1-u*u*xx-2*u*v*xy-v*v*yy)/zz))
    const height=cz-zx*u-zy*v+s
    if(depth[k]>=height)continue
    depth[k]=height
    let nz=zz*s,nx=u*xx+v*xy+zx*nz,ny=u*xy+v*yy+zy*nz
    const t=1/sqrt(nx*nx+ny*ny+nz*nz)
    nx*=t;ny*=t;nz*=t
    const l=-nx*.5+ny*.69+nz*.52
    const value=.53+.43*max(0,l)+.11*min(1,max(0,(l+.23)*6))+.11*ny
    const h=max(0,-nx*.28+ny*.4+nz*.872)
    const spec=h*h*h*h,shine=spec*spec*spec*spec*(metal?104:27)
    const edge=max(0,nx*.9+ny*.36-nz*.75)*68
    const o=k<<2
    data[o]=r*value+shine+edge
    data[o+1]=g*value+shine*.9+edge+4
    data[o+2]=blue*(value+.06)+shine*.8+edge+14
    data[o+3]=255
   }
  }
 }
 function rod(p,x,y,z,X,Y,Z,r,col,metal=0){
  const a=X-x,b=Y-y,d=Z-z
  const m=joint(p,(x+X)/2,(y+Y)/2,(z+Z)/2,Math.atan2(Math.hypot(a,d),b),Math.atan2(a,d))
  shell(m,0,0,0,r,Math.hypot(a,b,d)/2+r*.64,r,col,metal)
 }
 const pitch=.3,gold=0xffb52f,steel=0xabcbe4,ivory=0xfff3c6,dark=0x100a22,leather=0x6a322a
 const trim=[0x549b15,0xfa4711,0x7134da,0x1674d4,0xea132b,0x94664f,0x008b90,0xba1b60]
 const shadow=[0x114514,0x7a1910,0x3b1368,0x123274,0x7e101e,0x563e36,0x053f64,0x381339]
 const hair=[0xffb122,0x301012,0xb89bea,0xa05b2d,0x130e27,0xc79064,0x00a3a3,0xe5d8ed]
 const skin=[0xffbc74,0x9f4022,0xe89da4,0xffbd7a,0xfdb481,0xa77458,0xffb796,0xeac6cf]
 const ease=t=>(t=max(0,min(1,t)),t*t*(3-2*t))
 function ovalRing(p,x,y,z,r){
  for(let k=0;k<10;k++)shell(p,x+r*cos(k*tau/10),y+r*sin(k*tau/10),z,1.3,1.3,1.3,gold,1)
 }
 function render(i,heading,act,t,team){
  const color=trim[i],base=shadow[i],accent=[0x006bfb,0xe5181e,color][team]
  const heavy=i===5||i===1,helm=i===3||i===5,hood=i===0||i===2
  const skill=act==='skill',run=act==='run',stride=run||act==='walk',victory=act==='victory'
  const stun=act==='stun',dying=act==='death',cast=act==='attack'||skill
  const wave=sin(t*tau),step=stride?wave:0
  const wind=cast?ease(t/.39)*(1-ease((t-.37)/.13)):0
  const strike=cast?ease((t-.37)/.13)*(1-ease((t-.58)/.42)):0
  const hit=act==='hit'?sin(t*PI):0,dead=dying?ease(t/.78):0
  const land=act==='spawn'?max(0,1-t*t*2):0,squat=act==='spawn'?max(0,sin((t-.6)*PI*2.5)):0
  const dance=victory?max(0,wave):0,wide=heavy?1.24:1
  const angle=heading*PI/4+(skill&&[0,4,7].includes(i)?tau*ease((t-.16)/.47):0)
  const jewel=i===5?gold:i===2?0xf5adff:i===7?0xfa164e:color
  const camera=joint(null,0,0,0,pitch)
  const feet=joint(camera,0,land*22+dance*11+dead*16,0,-dead*1.51,angle)
  const lean=(run?.18:.04)+strike*.21-wind*.13-hit*.38+stun*.24
  const bob=stride?(step*step)*(run?5:3):act==='idle'?wave:0
  const belt=joint(feet,stun?wave*4:0,27+bob-squat*7,6*strike-5*hit)
  const chest=joint(belt,0,0,0,lean,(strike-wind)*.52+step*.13,stun?wave*.24:victory?.08*wave:step*.055)
  const head=joint(chest,0,45,0,-lean*.82-.14+(stun?.23:0),-(strike-wind)*.26-step*.12,stun?.18:step*-.04)
  // Joint positions are computed around the planted foot. Swing foot alone arcs up.
  for(const j of [-1,1]){
   // Stance follows a linear distance curve, with the opposite leg
   // swinging through while elevated. Match the thumb-sized combat models.
   const length=[11.25,10.64,10.64,9,11.11,9.09,11.96,10.64][i]
   const swing=j*Math.asin(step)*2/PI*length
   const lift=stride?max(0,j*cos(t*tau))*(run?12:8):0
   const foot=joint(feet,j*9*wide,6+lift,swing-j*strike*7,0,j*.16)
   rod(feet,j*8*wide,26+bob-squat*6,0,j*10*wide,14+lift,swing*.48+5,7,base)
   shell(foot,0,6,0,7,9,7,leather)
   shell(foot,0,10,0,8,3,8,gold,1)
   shell(foot,0,0,2,8,6,11,helm?steel:leather,1)
   shell(foot,0,-3,2,8,3,11,dark)
  }
  // Cape, tunic, belt, team sash
  const cape=joint(chest,0,23,-10,.36+(run?.5:0)+.1*wave)
  shell(cape,0,-17,0,21*wide,26,5,accent)
  shell(cape,0,-17,-1,16*wide,23,5,base)
  for(let j of [-1,1]){
   rod(cape,0,-29,-5,j*11,-19,-5,1.6,gold,1)
   if(i===7)rod(cape,j*14,-3,-3,j*31,17,1,7,base)
  }
  shell(cape,0,-17,-6,6,8,2,gold,1)
  shell(cape,0,-17,-8,4,6,1.5,jewel,1)
  if(i===0){
   rod(cape,-12,-30,-3,-23,3,-3,6,leather)
   for(let j=-1;j<=1;j++)rod(cape,-22+j*3,1,-4,-27+j*5,15,-8,1.6,ivory)
  }
  shell(chest,0,9,0,17*wide,20,14,color)
  shell(chest,0,15,2,17*wide,12,13,helm?steel:base,1)
  shell(chest,0,1,0,18*wide,5,15,leather)
  shell(chest,0,1,14,6,5,2,gold,1)
  shell(chest,0,1,16,3,3,1,accent,1)
  shell(chest,0,24,0,20*wide,7,18,accent)
  shell(chest,0,20,15,5,5,3,gold,1)
  shell(chest,0,20,18,3,3,2,jewel,1)
  if(i===1){
   for(let j=-3;j<=3;j++)shell(chest,j*6,15+Math.abs(j)*2,15-j*j*.6,4.6,4.6,4.6,0x43191b)
  }
  if(i===7)for(let k=0;k<3;k++)shell(chest,0,17-k*4,17,5-k,3,2,ivory)
  if(i===0||i===4||i===6)rod(chest,11,17,12,-9,2,14,2.7,leather)
  // Satin hood / hair and facial features
  shell(head,0,3,-2,24,24,22,hood?color:i===5?0x876457:helm?steel:hair[i],helm)
  shell(head,0,-2,5,20,19,18,skin[i])
  for(const j of [-1,1]){
   if(!hood&&!helm)shell(head,j*19,-4,5,4,6,5,skin[i])
   if([0,4,7].includes(i)){
    rod(head,j*18,-3,9,j*27,4,10,3.5,skin[i])
    rod(head,j*24,2,9,j*30,7,10,1.8,skin[i])
   }
   const brow=joint(head,j*8,2,21,0,j*.32,j*.31)
   shell(brow,0,-5,0,4.5,5.4,2.1,dark)
   shell(brow,0,-5.5,.7,4,4.3,1.8,[1,5].includes(i)?gold:i===2?0xe673ff:ivory)
   if(i!==2&&i!==5)shell(brow,-.3*j,-5,1.9,3.2,4,1.6,dark)
   shell(brow,-.3*j,-6,2.9,2.1,2.5,.85,i===4?leather:jewel)
   shell(brow,-.6,-3.5,3.4,1.25,1.35,.6,ivory)
   shell(brow,0,1,1,7,2.15,1.8,dark)
   shell(head,j*12,-8,18,3.4,1.45,1.5,0xe7634a)
   if(hood||i===6){
    const lock=joint(head,j*17,1,11,0,j*.3,j*-.16)
    shell(lock,0,0,0,5,17,6,hair[i])
    shell(lock,0,-13,0,4,2,5,gold,1)
    shell(lock,0,-19,0,4,6,4,hair[i])
   }
   if(i===5)shell(head,j*7,-14,13,11,10,7,hair[i])
   if(i===2)ovalRing(head,j*17,-6,16,3)
   if(i===7)rod(head,j*3,-10,20,j*3,-13,19,1.1,ivory)
   if(i===1)rod(head,j*6,3,21,j*15,10,15,1.9,gold)
  }
  shell(head,0,-7,22,heavy?4:2.4,heavy?3:1.8,3,skin[i])
  if(i===4)shell(head,0,-13,9,22,9,16,color)
  else rod(head,-4,-11,21,4,-10,21,.95,dark)
  if(i===5){
   shell(head,0,-18,14,8,10,8,hair[i])
   for(let j of [-1,1])rod(head,0,-8,21,j*12,-13,19,3,hair[i])
  }
  if(hood){
   shell(head,0,14,0,24,15,20,base)
   rod(head,-12,9,18,11,12,17,5,hair[i])
   for(const j of [-1,1]){
    rod(head,0,i===2?9:19,25,j*20,i===2?15:8,16,2,gold,1)
    rod(head,j*18,14,13,j*22,-5,10,4,color)
    if(i===0)rod(head,j*18,16,9,j*21,4,14,3.5,base)
   }
   if(i===2){
    shell(head,0,18,25,6,6,1,ivory,1)
    shell(head,2,20,26,5,5,1,base)
    rod(head,0,21,-6,0,29,-18,9,base)
   }else for(let j=0;j<3;j++)rod(head,-16+j*5,16+j*2,19,-16+j*5,21+j*2,17,2,0xc6d927)
  }else if(helm){
   shell(head,0,13,0,25,16,23,i===5?base:steel,1)
   shell(head,0,11,1,26,6,24,i===5?0xbc8b65:gold,1)
   shell(head,0,16,1,7,13,24,i===3?steel:base,1)
   shell(head,0,13,26,5,8,2,gold,1)
   if(i===3){
    shell(head,0,29,-10,7,10,18,0x0b46aa)
    rod(head,0,34,-6,-10,16,-33,8,0x093b96)
   }else for(const j of [-1,1]){
    rod(head,j*15,8,7,j*26,13,1,7,base)
    rod(head,j*11,8,20,j*23,13,9,2,gold,1)
   }
  }else{
   if(i!==1){
    for(let j=-2;j<=2;j++){
     const tuft=joint(head,j*7,14,15-Math.abs(j)*2,.32,0,.45)
     shell(tuft,0,0,0,7,12,8,hair[i])
    }
    if(i===4||i===6){
     shell(head,0,25,-11,10,7,9,color)
     rod(head,0,29,-13,0,17,-34,10,hair[i])
     rod(head,0,17,-33,0,-7+wave*4,-38,8,hair[i])
    }else for(let j of [-1,1])rod(head,j*12,12,3,j*22,24,-6,7,hair[i])
    if(i===6)for(const j of [-1,1])rod(head,j*18,13,10,j*21,23,7,3,gold,1)
   }else{
    shell(head,0,4,-2,24.5,24,22.5,skin[i])
    rod(head,0,7,21,3,15,19,1.6,gold)
    rod(head,3,15,19,-2,19,17,1.6,gold)
   }
  }
  // Bilateral upper arm, forearm, hand and attachment transforms.
  for(let j of [-1,1]){
   const main=j===-1, shield=i===3&&!main, bow=i===6&&!main, staff=i===2&&main
   const raising=victory?1:main||skill?wind:0
   const sweep=[0,3,4,5,7].includes(i)&&main
   const shoulder=joint(chest,j*20*wide,20,0,
    -.16+j*step*.52-raising*(sweep?2.3:1.7)-strike*(sweep?.95:1.17)+hit*.7,
    j*(wind*.33-strike*.16),j*(.13+raising*.4+dead+.1*land))
   shell(shoulder,0,-7,0,7,11,7,base)
   shell(shoulder,0,-2,0,heavy?13:10,9,11,gold,1)
   shell(shoulder,0,0,0,heavy?13:10,9,11,helm?steel:color,1)
   const elbow=joint(shoulder,0,-12,0,-.63+(bow?.2:0)+strike*.33+wind*.19)
   shell(elbow,0,-4,0,7,10,7,helm?steel:base,1)
   shell(elbow,0,-7,0,8,3,8,gold,1)
   const palm=joint(elbow,0,-11,1,.78+strike*.3,j*.28)
   shell(palm,0,0,0,heavy?10:7,heavy?10:7,heavy?10:7,i===1?color:leather)
   shell(palm,-j*5,1,3,3,4,4,skin[i])
   if(shield){
    const buckler=joint(palm,0,3,6,.09,.3)
    for(const [z,r,co] of [[0,18,gold],[2,15,base],[4,11,steel],[6,8,color],[8,4,gold]])
     shell(buckler,0,0,z,r,r*1.15,4,co,1)
   }else if(bow){
    const arc=joint(palm,2,6,7,.34,0,-.21)
    for(const k of [-1,1]){
     rod(arc,0,0,2,0,k*14,0,3,gold,1)
     rod(arc,0,k*14,0,0,k*23,-12,2,ivory)
     rod(arc,0,k*23,-12,0,0,-13-wind*12,.65,ivory)
    }
    rod(arc,-1,0,-14,-1,0,12,1.5,steel,1)
    shell(arc,-1,0,13,3,3,5,color,1)
   }else if(staff){
    const wand=joint(palm,0,0,2,.05+1.8*strike,0,.29)
    rod(wand,0,-14,0,0,34,0,2.7,gold,1)
    shell(wand,0,36,0,10,10,10,base)
    shell(wand,0,38,0,9,9,9,0x7aefff,1)
    for(const k of [-1,1])rod(wand,k*3,30,0,k*11,42,-1,3,gold,1)
   }else if(i===1){
    shell(palm,0,0,1,10,11,11,0xff4503,1)
    for(let k=-1;k<=1;k++)rod(palm,k*4,0,9,k*6,11+sin(t*tau+k)*4,6,3,0xffc816)
   }else if(i===5){
    shell(palm,0,0,1,12,12,12,base)
    for(let k=-1;k<=1;k++)shell(palm,k*6,3,9,4,6,4,hair[i])
    rod(palm,-8,-4,9,8,-4,9,2,gold,1)
   }else if((main&&i!==6)||i===0||i===4){
    const blade=joint(palm,0,0,4,.59+strike*.9,0,-j*.33)
    const len=i===3||i===7?33:18
    rod(blade,0,-8,0,0,8,0,2.5,leather)
    rod(blade,-8,6,0,8,6,0,2.7,gold,1)
    shell(blade,0,7,0,4,4,4,color,1)
    shell(blade,0,7+len*.5,0,4.5,len*.56,2,steel,1)
    shell(blade,1,7+len*.5,1.2,2.5,len*.55,1,ivory,1)
   }
  }
 }
 function bake(i,heading,act,t,team,res){
  scale=res/100;side=res*2
  if(!buffers.has(side)){
   buffers.set(side,{pixels:new ImageData(side,side),z:new Float32Array(side*side)})
  }
  const {pixels,z}=buffers.get(side)
  depth=z;data=pixels.data
  depth.fill(-500);data.fill(0)
  render(i,heading,act,t,team)
  let x0=side,y0=side,x1=0,y1=0
  for(let y=1;y<side-1;y++){
   for(let x=1;x<side-1;x++){
    const k=y*side+x,d=depth[k]
    if(d<=-500)continue
    x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)
    const n=max(depth[k-1],depth[k+1],depth[k-side],depth[k+side])-d
    if(n>7){
     const off=k<<2
     data[off]*=.62;data[off+1]*=.62;data[off+2]*=.7
    }
   }
  }
  const border=max(1,Math.round(scale*1.2))
  x0=max(0,x0-border);x1=min(side-1,x1+border);y0=max(0,y0-border);y1=min(side-1,y1+border)
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const k=y*side+x
   if(depth[k]>-500)continue
   if(max(depth[k-border],depth[k+border],depth[k-side*border],depth[k+side*border])>-500){
    const off=k<<2
    data[off]=17;data[off+1]=11;data[off+2]=36;data[off+3]=235
   }
  }
  const img=document.createElement('canvas')
  img.width=x1-x0+1;img.height=y1-y0+1
  img.getContext('2d').putImageData(pixels,-x0,-y0,x0,y0,img.width,img.height)
  return {img,dx:x0-side*.5,dy:y0-side*.73,bytes:img.width*img.height*4}
 }
 return function drawRig(i,x,y,height,heading=0,action='idle',phase=0,team=2){
  const res=height>150?320:height>64?208:88
  const frames=({attack:12,skill:18,idle:12,stun:8,walk:16,run:14,hit:5,spawn:9,death:11,victory:18})[action]||12
  const frame=Math.round(max(0,min(1,phase))*frames)
  const key=[i,res,heading,action,frame,team].join('/')
  let tile=cache.get(key)
  if(tile)cache.delete(key)
  else{
   tile=bake(i,heading,action,frame/frames,team,res)
   cacheBytes+=tile.bytes
   while(cacheBytes>budget&&cache.size){
    const first=cache.keys().next().value
    cacheBytes-=cache.get(first).bytes;cache.delete(first)
   }
  }
  cache.set(key,tile)
  const ratio=height/res
  c.drawImage(tile.img,x+tile.dx*ratio,y+tile.dy*ratio,tile.img.width*ratio,tile.img.height*ratio)
 }
})()
