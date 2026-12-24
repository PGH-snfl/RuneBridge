const canvas=document.querySelector('canvas'),PI=Math.PI, ink='#112038',gold='#ffce54',white='#fffbed',blue='#249cff',red='#ff5059';
let c=canvas.getContext('2d');c.scale(2,2)
function at(x,y,s=1,a=0){c.save();c.translate(x,y);c.scale(s,s);c.rotate(a);c.lineJoin=c.lineCap='round'}
function end(){c.restore()}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function paint(f,b,w=1){if(f){c.fillStyle=f;c.fill()}if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke()}}
function box(x,y,w,h,r,...f){c.beginPath();c.roundRect(x,y,w,h,r);paint(...f)}
function oval(x,y,w,h,...f){c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);paint(...f)}
function poly(p,...f){c.beginPath();c.moveTo(...p.slice(0,2));for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(f[0])c.closePath();paint(...f)}
function txt(t,x,y,size,f=white,stroke=0,align='center'){c.font='900 '+size+'px Arial,"Noto Sans CJK KR",sans-serif';c.textAlign=align;c.textBaseline='middle';c.lineJoin='round';if(stroke){c.strokeStyle=ink;c.lineWidth=stroke;c.strokeText(t,x,y)}c.fillStyle=f;c.fillText(t,x,y)}
function gem(x,y,s,color=gold){at(x,y,s);poly([0,-12,10,-2,0,12,-10,-2],color,ink,1.6);poly([0,-11,0,-2,-9,-2],'#ffffff9c');poly([0,10,0,-2,9,-2],'#37175365');poly([-9,-2,0,10,0,-2],'#ffffff30');end()}
const tones=['#51c992','#ff8534','#a76bff','#46caff','#ff5266','#ffc443','#43dcdf','#e85ac0']
const images={},names=['cover','grove','keeps','faces','unit0','unit1','unit2','unit3','unit4','unit5','unit6','unit7']
const ready=Promise.all(names.map(async name=>{
 const im=new Image();im.src=window.embedded?.[name]||name+'.webp'
 await im.decode();images[name]=im
}))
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
function sprite(i,pose,x,y,size,dir=0){
 const [sx,sy,w,h,cx,base,visible]=frames[i][dir===3?1:dir][pose]
 const scale=size/visible
 at(Math.round(x),Math.round(y));c.scale(dir===3?-1:1,1)
 c.drawImage(images['unit'+i],sx,sy,w,h,-cx*scale,-base*scale,w*scale,h*scale)
 end()
}
function tower(a,x,y,foe,clock){
 let w=a.big?100:50,h=a.big?79:70
 oval(x+3,y+7,w*.55,12,'#1b362380')
 if(!a.hp){
 for(let i=-3;i<=3;i++){let v=6+Math.abs(i*5%7);slab(x+i*6-6,y+7-v+(i%2)*3,11,v,'#68717e','#adb2a3')}
 return}
 c.drawImage(images.keeps,a.big?474:50,(foe?0:607)+(a.big?0:55),a.big?766:371,a.big?596:548,x-w/2+(a.hit>0?2:0),y+17-h,w,h)
 if(a.hp<a.max*.5)for(let j=0;j<4;j++){
 let t=(clock*1.5+j*.25)%1;rect(x+w*.19+Math.sin(t*6)*3,y-h*.56-t*26,6,6,t<.3?'#ff9f21':'#31243a99')}
}
function puff(x,y,k,tint,n){
 for(let j=0;j<n;j++){
 let a=j*2.4,d=k*(12+j%5*5),s=1+Math.round((1-k)*3)
 rect(Math.round(x+Math.cos(a)*d),Math.round(y+Math.sin(a)*d-k*10),s,s,j%3?tint:white)
 }}
function spark(x,y,r,col){
 rect(x-r,y-1,2*r,2,col);rect(x-1,y-r,2,r*2,col);rect(x-1,y-1,2,2,white)
}
function fxArt(f,X,Y){
 let k=f.age/f.life,x=X(f.x),y=Y(f.y)-15,u=X(f.u),v=Y(f.v)-15,tint=tones[f.i]||gold
 if(f.kind==='shot'){
 for(let j=3;j>=0;j--){
 let q=Math.max(0,k-j*.06),s=(f.special?10:7)-j*1.5
 rect(x+(u-x)*q-s/2,y+(v-y)*q-14*Math.sin(q*PI)-s/2,s,s,j?tint:white)}
 return}
 if(f.kind==='spawn'){oval(x,y+15,8+k*16,4+7*k,null,white,2);puff(x,y,k,tint,7)}
 if(f.kind==='impact'||f.kind==='death'){
 puff(x,y,k,tint,f.special||f.kind==='death'?24:9)
 if(f.special){oval(x,y+12,k*43,k*22,null,tint,4*(1-k)+1);spark(x,y,13*(1-k),white)}
 }
 if(f.label)txt(f.label,Math.min(375,Math.max(45,x)),y-28-k*25,14,f.kind==='skill'?white:gold,4)
}
