const canvas=document.querySelector('canvas'),PI=Math.PI, ink='#112038',gold='#ffce54',white='#fffbed',blue='#249cff',red='#ff5059';
let c=canvas.getContext('2d');c.scale(2,2)
function at(x,y,s=1,a=0){c.save();c.translate(x,y);c.scale(s,s);c.rotate(a);c.lineJoin=c.lineCap='round'}
function end(){c.restore()}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function paint(f,b,w=1){if(f){c.fillStyle=f;c.fill()}if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke()}}
function box(x,y,w,h,r,...f){c.beginPath();c.roundRect(x,y,w,h,r);paint(...f)}
function oval(x,y,w,h,...f){c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);paint(...f)}
function poly(p,...f){c.beginPath();c.moveTo(...p.slice(0,2));for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(f[0])c.closePath();paint(...f)}
function txt(t,x,y,size,f=white,stroke=0,align='center'){c.font='900 '+size+'px Jua,Arial,"Noto Sans CJK KR",sans-serif';c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';if(stroke){c.strokeStyle=ink;c.lineWidth=stroke;c.strokeText(t,x,y)}c.fillStyle=f;c.fillText(t,x,y)}
function gem(x,y,s,color=gold){at(x,y,s);poly([0,-12,10,-2,0,12,-10,-2],color,ink,1.6);poly([0,-11,0,-2,-9,-2],'#ffffff9c');poly([0,10,0,-2,9,-2],'#37175365');poly([-9,-2,0,10,0,-2],'#ffffff30');end()}
const tones=['#51c992','#ff8534','#a76bff','#46caff','#ff5266','#ffc443','#43dcdf','#e85ac0','#67e4ff','#ffce69','#87efff','#ff8047']
const images={},names=['hero8','hero9','hero10','hero11','classic', 'pass0', 'pass4', 'unit0', 'unit1', 'unit2', 'unit3', 'unit4', 'unit5', 'unit6', 'unit7', 'diag0', 'diag2', 'diag4', 'diag6'] .concat(['Muradin','Muradin-steps','cover','meadow','oak','props','faces','badges'])
const ready=Promise.all([document.fonts.load('900 20px Jua'),...names.map(async name=>{
 const im=new Image();im.src=window.embedded?.[name]||name+(name.startsWith('Muradin')?'.png':'.webp')
 await im.decode();images[name]=im
})])
const rect=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)}
function slab(x,y,w,h,bg,edge='#79a1c9'){
 box(x-2,y-2,w+4,h+5,9,ink)
 box(x,y,w,h,7,edge)
 box(x+2,y+2,w-4,h-4,5,bg)
 box(x+4,y+2,w-8,2,1,'#ffffff42')
 box(x+4,y+h-5,w-8,3,1,'#090b2544')
}
function portrait(i,x,y,w,h=w){
 if(i>=9){
   rect(x,y,w,h,grad(y,h,'#071026',tones[i],'#1b2436'))
   const [cx,cy,sz]=[[166,104,156],[151,91,169],[162,130,192]][i-9]
   const sw=sz*w/h
   c.drawImage(images['hero'+i],cx-sw/2,Math.max(0,cy-sz/2),sw,sz,x,y,w,h)
   return
 }
 if(i===8){
  rect(x,y,w,h,grad(y,h,'#152544','#3fbedb','#152444'))
  const sw=360*w/h
  c.drawImage(images.Muradin,240-sw/2,24,sw,360,x,y,w,h)
  return
 }
 const z=443.5
 c.drawImage(prefs.classic?images.classic:images.faces,(i%4)*z+5,(i>>2)*z+5,433,433,x,y,w,h)
}
function tower(a,x,y,foe,clock){
 const w=a.big?70:44,h=a.big?88:62
 const death=!a.hp&&state.fx.find(f=>f.kind==='death'&&f.i===-1&&f.x===a.x&&f.y===a.y)
 const k=a.hp?0:death?clamp01(death.age/death.life*1.7):1
 at(x,y)
 c.shadowColor='#262215a3';c.shadowBlur=6;c.shadowOffsetX=-14;c.shadowOffsetY=13
 if(!a.hp)prop(2,0,-17,52,47)
 if(k<1){
 c.globalAlpha*=1-k
 prop((foe?3:0)+(a.big?0:1),Math.sin(a.hit*60)*a.hit*12,(a.big?(foe?-30:0):-19)+k*20,w,h*(1-k*.7))
 }
 end()
 if(a.hp&&a.hp<a.max*.4&&prefs.quality){
 for(let j=0;j<4;j++){
 const u=(clock*.87+j*.25)%1
 c.save();c.globalAlpha=.44*(1-u)
 oval(x+12-u*10,y-39-u*23,3+4*u,4+5*u,'#45372f');end()
 }
 }
}
function puff(x,y,k,tint,n){
 if(!prefs.quality)n=Math.min(6,n)
 for(let j=0;j<n;j++){
 const a=j*2.4,d=(1-(1-k)**2)*(10+j%5*5)
 at(x+Math.cos(a)*d,y+Math.sin(a)*d*.65-k*(1-k)*48,(1-k)*.9,a+k)
 poly([-1,0,0,-4,2,0,0,4],j%3?tint:white)
 end()
 }}
function spark(x,y,r,col){
 poly([x-r,y,x-r*.2,y-r*.2,x,y-r*1.25,x+r*.2,y-r*.2,x+r,y,x+r*.2,y+r*.2,x,y+r*1.25,x-r*.2,y+r*.2],col)
 oval(x,y,.72,.72,white)
}
function runeImpact(i,x,y,k,tint){
 at(x,y,1-k*.13)
 c.globalAlpha*=1-k
 const radius=10+36*(1-(1-k)**3)
 halo(0,-9,radius,tint)
 oval(0,0,radius,radius*.5,null,tint,4*(1-k)+1)
 oval(0,0,radius*.9,radius*.45,null,white,1.35)
 if(i===8){
  for(let j=0;j<8;j++){
   at(0,0,1,j*PI/4)
   poly([0,-8,4,-radius*.58,-3,-radius*.62,2,-radius*1.3],null,white,2.5*(1-k))
   end()
  }
 }else if(i===3||i===2){
 for(let j=0;j<8;j++){
 const a=j*PI/4,l=radius*Math.cos(a),b=radius*.5*Math.sin(a)
 poly([l-4,b,l+2,b-18*Math.sin(PI*k),l+4,b,l,b+2],tint,white,1)
 }
 }else if(i===5){
 for(let j=0;j<7;j++){
 at(0,0,1,j*PI*2/7)
 const r=radius*.75
 poly([0,0,3,r*.5,-2,r*.65,1,r],null,'#704333',2)
 end()}
 }else{
 c.scale(1,.63)
 for(let j=0;j<3;j++){
 c.beginPath()
 const a=(i===7?-1:1)*k*6+j*PI*2/3
 c.arc(0,0,radius*.84,a,a+1.22)
 paint(null,white,2.6)
 }}
 end()
}
function fxArt(f,X,Y,sub=0){
 const k=clamp01((f.age+sub/30)/f.life),x=X(f.x),y=Y(f.y)-15,u=X(f.u),v=Y(f.v)-15,tint=tones[f.i]||gold
 if(f.kind==='seal'){
   oval(x,y+15,49,49,'#52199c40',tint,2)
   oval(x,y+15,48*(1-k),48*(1-k),null,white,1.5)
 }
 if(f.kind==='heal'||f.kind==='doom'){
   const target=state.units.find(a=>a.id===f.owner)
   if(target){
     const px=X(wide?target.y:target.x),py=Y(wide?target.x:target.y)-30
     const glow=f.kind==='heal'?'#56ffbb':tint
     halo(px,py,22,glow)
     at(px,py,1)
     if(f.kind==='heal'){rect(-7,-2,14,4,white);rect(-2,-7,4,14,white)}
     else poly([-8,-10,0,0,8,-10],null,white,3)
     c.beginPath();c.arc(0,0,12,-PI/2,2*PI*k-PI/2);paint(null,glow,2);end()
   }
 }
 if(f.kind==='blast'){
   const a=Math.atan2(v-y,u-x)
   at(x,y,1,a)
   for(let n=-1;n<=1;n++){
     const len=28+58*k
     poly([len-36,n*7,len,n*12],null,n?tint:white,(1-k)*4)
   }
   end()
 }
 if(f.kind==='wave'||f.kind==='frost'){
   const r=f.radius||58
   const ground=y+15
   at(x,ground)
   if(wide)c.scale(1.7,1.08)
   c.globalAlpha*=f.kind==='wave'?1-k:.32+.56*k
   const edge=f.radius?Math.max(.1,r*ease(k)):r
   oval(0,0,edge,edge,null,tint,3)
   if(!f.radius)oval(0,0,18,18,null,white,1.2)
   for(let n=0;n<12;n++){
     at(0,0,1,n*PI/6+(f.i===9?k*3:0))
     if(f.i===10)poly([edge-8,-4,edge+7,0,edge-8,4],tint,white)
     else if(f.i===11)poly([8,0,edge*.52,4,edge*.58,-3,edge,0],null,'#642416',2)
     else{c.beginPath();c.arc(0,0,edge*.8,0,.32);paint(null,white,2.6)}
     end()
   }
   end()
 }
 if(f.kind==='shot'){
 const lift=f.i===-1?31:9,px=q=>x+(u-x)*q,py=q=>y+(v-y)*q-lift*Math.sin(q*PI)-(f.i===-1?24:8)*(1-q)
 const r=f.special?(f.i===1?10:6):3.6
 for(let j=5;j>=1;j--){
 const a=Math.max(0,k-.047*j),b=Math.max(0,k-.047*(j-1))
 poly([px(a),py(a),px(b),py(b)],null,tint+'c6',r*(6-j)*.29)
 }
 const dx=px(k),dy=py(k)
 halo(dx,dy,r*2.9,tint)
 oval(dx,dy,r,r,white,tint,1.4)
 if(f.special)spark(dx,dy,8,white)
 return
 }
 if(f.kind==='spawn'){
 at(x,y+15);c.globalAlpha*=1-k
 rect(-13,-68,26,68,grad(-68,68,tint+'00',tint+'99'))
 oval(0,0,9+k*17,4+8*k,null,white,2)
 puff(0,0,k,tint,7)
 end()
 }
 if(f.kind==='impact'){
 if(f.special)runeImpact(f.i,x,y+12,k,tint)
 puff(x,y,k,tint,f.special?18:7)
 spark(x,y,(f.special?17:9)*(1-k),white)
 }
 if(f.kind==='death'){
 if(f.i>=0){
 c.save();c.globalAlpha*=Math.min(1,(1-k)*2.4)
 if(typeof drawRig==='function')drawRig(f.i,x,y+15,troopHeight[f.i],f.t===me?4:0,'death',k,f.t===me?0:1)
 end()
 }else{
 halo(x,y,37*(1-k)+1,'#ff7d1c')
 for(let j=0;j<15;j++){
 const d=Math.cos(j*7.5),z=(1-k)*k
 at(x+d*k*45,y+18-(j%4)*3-(98+19*(j%5))*z,1-k*k,k*j)
 box(-4,-3,9,6,1,j%2?'#957970':'#d8a66e','#6b4f46')
 rect(-4,-3,8,2,'#ffe5ac')
 end()}
 }
 puff(x,y,k,tint,20)
 }
 if(f.label&&f.kind!=='skill')txt(f.label,Math.min(wide?915:375,Math.max(45,x)),Math.max(79,y-28-k*25),14,f.kind==='skill'?white:gold,4)
}
