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
const tones=['#51c992','#ff8534','#a76bff','#46caff','#ff5266','#ffc443','#43dcdf','#e85ac0']
const images={},names=['cover','grove','keeps','faces','badges']
const ready=Promise.all([document.fonts.load('900 20px Jua'),...names.map(async name=>{
 const im=new Image();im.src=window.embedded?.[name]||name+'.webp'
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
 const z=443.5
 c.drawImage(images.faces,(i%4)*z+5,(i>>2)*z+5,433,433,x,y,w,h)
}
function tower(a,x,y,foe,clock){
 const w=a.big?100:50,h=a.big?79:70,ratio=a.hp/a.max
 const death=!a.hp&&state.fx.find(f=>f.kind==='death'&&f.i===-1&&f.x===a.x&&f.y===a.y)
 const k=a.hp?0:death?clamp01(death.age/death.life*1.85):1
 oval(x+5,y+6,w*.54,12,'#12332865')
 oval(x,y+7,w*.41,9,'#0e18295f')
 if(!a.hp){
 for(let j=0;j<14;j++){
 const dx=Math.cos(j*3.6)*w*.32,dy=Math.sin(j*5.1)*6
 at(x+dx,y+dy+3,1,j*.53)
 box(-5,-3,10,7,2,'#615565','#352e38',1)
 box(-5,-5,10,6,2,j%4?'#b4a18e':foe?'#933542':'#324f95')
 rect(-4,-4,8,1,'#fff0bb78')
 end()}
 if(k>=1)return
 }
 // Break into masonry columns, accelerating down and out on a fatal hit.
 const sx=a.big?474:50,sy=(foe?0:607)+(a.big?0:55),sw=a.big?766:371,sh=a.big?596:548
 const jolt=Math.sin(a.hit*54)*a.hit*15
 at(x+jolt,y+17)
 if(k>0){
 c.globalAlpha*=1-k*k
 for(let j=0;j<5;j++){
 const d=j-2,q=k*k*(1+.13*(j%3)),left=w/5*d
 at(left*(1+k*.28),q*h*.3,1,d*.26*q)
 c.drawImage(images.keeps,sx+sw*j/5,sy,sw/5,sh,-w/10,-h*(1-.8*q),w/5,h*(1-.8*q))
 end()}
 }else{
 c.drawImage(images.keeps,sx,sy,sw,sh,-w/2,-h,w,h)
 if(a.big)for(let x of [-33,33])pennant(x,-38,foe,clock+x,.54)
 if(ratio<.73){
 for(let d of ratio<.36?[-1,1]:[1]){
 at(d*w*.16,-30,1);c.scale(d,1)
 const crack=[0,-7,-3,-3,2,0,-2,5,1,10,-2,14]
 poly(crack,null,'#ffdf91cc',2.6)
 poly(crack,null,'#381e27',1.5)
 poly([2,0,5,-1,7,-4],null,'#381e27',1.2)
 end()}
 }
 if(ratio<.5){
 for(let j=0;j<5;j++){
 const t=(clock*1.2+.2*j)%1
 oval(w*.17+t*9+Math.sin(t*7)*3,-h*.54-t*28,3+t*6,4+t*5,'rgba(52,39,53,'+(.55*(1-t))+')')
 }
 halo(w*.17,-h*.54,16,'#ff5b10')
 for(let j=0;j<4;j++){
 const t=(clock*2.3+.25*j)%1
 oval(w*.17+Math.sin(t*5)*3,-h*.54-t*15,4*(1-t),6*(1-t),t>.5?'#ff7e10':'#fff078')
 }}
 }
 end()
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
 if(i===3||i===2){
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
 if(f.kind==='shot'){
 const lift=f.i===-1?31:9,px=q=>x+(u-x)*q,py=q=>y+(v-y)*q-lift*Math.sin(q*PI)-(f.i===-1?24:8)*(1-q)
 const r=f.special?6:3.6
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
 if(f.label)txt(f.label,Math.min(375,Math.max(45,x)),Math.max(79,y-28-k*25),14,f.kind==='skill'?white:gold,4)
}
