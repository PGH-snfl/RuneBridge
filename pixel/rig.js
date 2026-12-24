// Pixel portraits and body animation use the same hero order.
// Frame geometry is measured from the transparent source sheets by atlas.cjs.
const inkSprites=new Map()
function pixelPose(id,angle,pose){
 const key=(id*5+angle)*7+pose
 if(inkSprites.has(key))return inkSprites.get(key)
 const diagonalView=angle%2!==0,passingView=!diagonalView&&pose===6
 const image=images[diagonalView?'diag'+(id&6):passingView?'pass'+(id&4):'unit'+id]
 const [sx,sy,w,h,px,py,H]=diagonalView?
 diagonal[id>>1][(id%2)*2+(angle>>1)][[0,1,2,3,2,4,0][pose]]:
 passingView?passing[id>>2][angle>>1][id%4]:frames[id][angle>>1][pose]
 const tile=document.createElement('canvas'),factor=126/H
 tile.width=Math.round(w*factor);tile.height=Math.round(h*factor)
 const ctx=tile.getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(image,sx,sy,w,h,0,0,tile.width,tile.height)
 // Quantize small colour clusters with hue-preserving light and a cool rim.
 const raster=ctx.getImageData(0,0,tile.width,tile.height),d=raster.data
 for(let o=0;o<d.length;o+=4){
 if(d[o+3]<75){d[o+3]=0;continue}
 const y=.25*d[o]+.62*d[o+1]+.13*d[o+2]
 for(let channel=0;channel<3;channel++){
 const value=1.16*y+9+1.37*(d[o+channel]-y)
 d[o+channel]=Math.round(value/12)*12
 }
 d[o+3]=d[o+3]>165?255:135
 }
 ctx.putImageData(raster,0,0)
 const result={tile,dx:Math.round(px*factor),dy:Math.round(py*factor)}
 inkSprites.set(key,result)
 return result
}
function drawRig(i,x,y,height,heading=0,action='idle',phase=0,team=2){
 drawBody(i,x,y,height,heading,action,phase,team)
 if(action==='attack'||action==='skill')strikeTrail(i,x,y,height,heading,action==='skill',phase)
}
function drawBody(i,x,y,height,heading,action,phase,team){
 if(i>=8)return expansion(i,x,y,height,heading,action,phase,team)
 if(prefs.classic)return drawClassic(i,x,y,height,heading,action,phase,team)
 const dir=heading>4?8-heading:heading
 const t=Math.max(0,Math.min(1,phase)),wave=Math.sin(t*2*PI)
 const skill=action==='skill',cast=action==='attack'||skill
 let pose=0,rise=0,advance=0
 if(action==='walk'||action==='run'){
 pose=dir%2?(t<.5?0:1):[0,6,1,6][Math.floor(4*t)%4]
 rise=Math.abs(wave)*(action==='run'?.048:.026)
 }else if(cast){
 pose=t<.08?0:t<.50?(skill?4:2):t<.86?(skill?5:3):0
 const thrust=deck[i][4]>60?.062:.155
 advance=-.055*ease(t/.35)+(thrust+.055)*ease((t-.35)/.15)-thrust*ease((t-.51)/.49)
 rise=(skill&&i===0?.25:skill?.082:.031)*Math.sin(PI*clamp01(t*2))
 }else if(action==='hit'){advance=-.076*Math.sin(t*PI);pose=1}
 else if(action==='victory'){pose=4;rise=.025*Math.abs(wave)}
 else if(action==='spawn'){rise=.19*(1-t)**3}
 else if(action==='stun'){pose=1;advance=.028*wave}
 else if(action==='death'){pose=1;rise=-.14*t}
 else rise=.006*wave
 const {tile,dx,dy}=pixelPose(i,dir,pose)
 const s=height/126
 x+=Math.sin(heading*PI/4)*advance*height
 y+=(Math.cos(heading*PI/4)*advance-rise)*height
 at(Math.round(x*2)/2,Math.round(y*2)/2)
 if(heading>4)c.scale(-1,1)
 c.imageSmoothingEnabled=false
 if(action==='death'){c.globalAlpha*=1-t;c.rotate(t*1.35)}
 if(action==='spawn')c.globalAlpha*=Math.min(1,t*6)
 if(team!==2&&height<90){
 c.shadowColor=team?'#ff3828':'#149eff'
 c.shadowBlur=3
 }
 c.drawImage(tile,-dx*s,-dy*s,tile.width*s,tile.height*s)
 end()
}

// Hand-painted actions for the expansion. Boundaries follow the gutters of
// each individual sheet. The frame origin is at the ankle, not the weapon.
const cuts=[
 [[0,314,626,936,1254],[0,307,611,934,1254]],
 [[0,314,620,905,1254],[0,310,605,921,1254]],
 [[0,314,621,925,1254],[0,304,611,929,1254]],
 [[0,314,629,923,1254],[0,303,615,930,1254]]
]
function actionFrame(i,row,col){
 const key='hero'+i+'-'+row+col
 if(inkSprites.has(key))return inkSprites.get(key)
 const [xs,ys]=cuts[i-8],w=xs[col+1]-xs[col],h=ys[row+1]-ys[row]
 const tile=document.createElement('canvas')
 tile.width=Math.round(w*.5);tile.height=Math.round(h*.5)
 const ctx=tile.getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(images['hero'+i],xs[col],ys[row],w,h,0,0,tile.width,tile.height)
 const data=ctx.getImageData(0,0,tile.width,tile.height),rgba=data.data
 let foot=0
 for(let y=0;y<tile.height;y++){
   let count=0
   for(let x=0;x<tile.width;x++){
     const p=(y*tile.width+x)*4
     if(rgba[p+3]<100)rgba[p+3]=0
     else count++
   }
   if(count>9)foot=y
 }
 ctx.putImageData(data,0,0)
 const frame={tile,foot}
 inkSprites.set(key,frame)
 return frame
}
const muradinEnds=[7,13,20,27,33,40,47,53,60,67,73,80,87,93,100,107]
function expansion(i,x,y,height,heading,action,t,team){
 if(i===9&&action==='skill')heading=(heading+Math.round(8*ease((t-.22)/.65)))%8
 const walk=action==='walk'||action==='run',skill=action==='skill'
 const cast=action==='attack'||skill,dir=heading>4?8-heading:heading
 const row=[0,3,1,2,2][dir],theta=heading*PI/4
 const wind=ease(t/.39),drive=ease((t-.39)/.12),reset=ease((t-.61)/.39)
 const recoil=cast?-.055*wind+.21*drive-.155*reset:0
 const stride=Math.sin(t*PI*2)
 const lift=walk?.044*Math.abs(stride):cast?(skill?.11:.04)*(wind-drive)-.036*(drive-reset):.008*stride
 const scale=height/[137,134,144,127][i-8]
 x+=Math.sin(theta)*height*recoil
 y+=height*(Math.cos(theta)*recoil-lift)
 if(action==='spawn')y-=height*.22*(1-t)**3
 if(action==='victory')y-=height*.09*Math.abs(stride)
 if(skill)halo(x,y-height*.55,height*.77,tones[i])
 at(x,y,scale)
 if(heading>4)c.scale(-1,1)
 if(action==='death'){c.globalAlpha*=1-t;c.rotate(1.25*t)}
 if(action==='hit')c.rotate(-.17*Math.sin(t*PI))
 if(action==='stun')c.rotate(.08*stride)
 if(walk)c.rotate(.044*stride)
 if(cast)c.rotate(-.11*wind+.24*drive-.13*reset)
 if(team!==2){c.shadowColor=team?'#e53e35':'#3aaaff';c.shadowBlur=4}
 c.imageSmoothingEnabled=false
 if(i===8&&dir===0&&!cast&&action!=='victory'){
   const k=muradinEnds.findIndex(v=>v>(t%1)*107)
   if(walk)c.drawImage(images['Muradin-steps'],k%4*480,(k>>2)*576,480,576,-62,-141,124,149)
   else c.drawImage(images.Muradin,-62,-141,124,149)
 }else{
   const col=cast?(t<.06?0:t<.495?2:t<.85?3:1):walk?+(t>=.5):action==='victory'?2:0
   const {tile,foot}=actionFrame(i,row,col)
   const pivot=col===3&&row!==0?.36:.5
   c.drawImage(tile,-tile.width*pivot,-foot)
 }
 end()
}
// The moving edge of the slash crosses the attack vector at the release tick.
function strikeTrail(i,x,y,h,dir,skill,t){
 if(t<.28||t>.79)return
 const phase=(t-.28)/.51,col=tones[i]
 at(x,y-h*.44,h/52,-dir*PI/4)
 c.globalAlpha*=Math.sin(phase*PI)
 if(deck[i][4]>60){
   const r=2+5*Math.sin(phase*PI)
   halo(0,25,2*r,col)
   spark(0,25,r,white)
   for(let j=0;j<5;j++){
     const a=j*2*PI/5+t*6
     oval(Math.sin(a)*r,25+Math.cos(a)*r,1.6,1.6,col)
   }
 }else{
   const radius=(skill?34:27)+(i===5?5:0)
   for(let j=0;j<(i===8||i===0?2:1);j++){
     at(0,0);if(j)c.scale(-1,1)
     const angle=.56+phase*2.94
     for(let n=0;n<8;n++){
       const a=angle-n*.14
       c.beginPath();c.arc(0,0,radius,a-.15,a)
       paint(null,n<2?white:col,(8-n)*(skill?.53:.35))
     }
     spark(Math.cos(angle)*radius,Math.sin(angle)*radius,4,white)
     end()
   }
 }
 end()
}
