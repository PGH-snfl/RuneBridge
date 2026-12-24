// Static relief is painted once at native canvas resolution. The playable
// surface uses the same camera and feet coordinates as the pathfinder.
let reliefLayer
const troopHeight=[40,47,47,50,45,55,46,47]
function buildRelief(){
 const plane=document.createElement('canvas'), main=c
 plane.width=840;plane.height=1140
 c=plane.getContext('2d');c.scale(2,2);c.translate(0,-62)
 try{
 c.drawImage(images.grove,-2,62,424,570)
 // Cool shadows from parapets and warm diffuse light along the lanes.
 const light=c.createRadialGradient(188,307,70,210,347,321)
 light.addColorStop(0,'#ffed9414');light.addColorStop(.64,'#0566380e');light.addColorStop(1,'#08235669')
 rect(0,62,420,570,light)
 for(let sign of [1,-1]){
 at(210,347);c.scale(1,sign)
 // Inlaid compass on the lawn.
 at(0,75);c.scale(1,.73)
 for(let r of [34,39])oval(0,0,r,r,null,'#fffbb64a',1.8)
 for(let j=0;j<8;j++){
 at(0,0,1,PI*j/4)
 const h=j%2?27:45
 poly([0,-h,7,-9,0,-16,-7,-9],'#ffffc96a')
 poly([0,-h,0,-16,-7,-9],'#386b3547')
 end()}
 poly([0,-13,9,0,0,13,-9,0],'#ffffff42','#ffffcc77',2)
 end()
 for(let x of [-113,113]){
 // Offset stones broken by grass.
 for(let j=0;j<19;j++){
 const dx=x+(j%2?6:-6)+Math.sin(j*12.1)*3,y=25+5.2*j
 at(dx,y,.72+.22*Math.sin(j*6.73),Math.sin(j*8)*.18)
 box(-7,-4,14,8,2,'#a1a35a46','#52783038',1)
 rect(-6,-3,11,1,'#fff4b547')
 end()
 }
 for(let j=0;j<46;j++){
 let dx=x+Math.sign(x)*Math.cos(j*1.348)*65,y=40+(j*41)%188
 if(Math.abs(dx-x)<20)continue
 at(dx,y,.38+(j%5)*.12)
 poly([-5,-3,-2,1,4,1,6,-4,1,-1,-1,-6,-1,-1],'#599e276e')
 poly([-4,-3,-1,-1,-1,-5],null,'#e9ff8a9a',1)
 end()
 }
 }
 end()
 }
 }finally{c=main}
 return plane
}
function flowingRiver(t){
 c.save();c.beginPath()
 for(let [x,w] of [[7,72],[124,172],[341,72]])c.rect(x,333,w,28)
 c.clip()
 // Warp the water texture in depth bands without moving the stone banks.
 const im=images.grove
 for(let y=333;y<361;y+=2){
 const d=2*Math.sin(y*.7+t*2.6)+1.4*Math.sin(y*.43-t*3.1)
 c.drawImage(im,0,(y-62)*im.height/570,im.width,2*im.height/570,-2+d,y,424,2)
 }
 rect(4,333,412,28,grad(333,28,'#08294d8a','#167fbc33','#24c2f131','#b2fff646'))
 for(let j=0;j<24;j++){
 let k=(j*.618+t*.32)%1,x=14+(j*47+t*11)%391,y=334+j*13%26
 const f=Math.sin(k*PI)
 oval(x,y,6*f,.58,'#b8ffff8f')
 if(j%4===1)spark(x,y,3*f,'#9beeff')
 }
 end()
}
function pennant(x,y,foe,t,scale=1){
 at(x,y,scale)
 const wave=Math.sin(t*4+x)*1.9,flap=Math.sin(t*4+x-1)*2
 const hue=foe?'#d62942':'#186ae3',shade=foe?'#841e3b':'#143e92'
 rect(-1,-30,2.2,30,'#67402b');rect(-1,-30,.8,30,'#ffdf80')
 oval(0,-30,2.1,2.1,gold,ink,.6)
 poly([1,-28,8,-29+wave,21,-27+flap,17,-21+flap,21,-16+flap,8,-17+wave,1,-16],grad(-29,13,hue,shade),'#ffe075',1)
 poly([1,-27,9,-29+wave,8,-17+wave,1,-17],'#ffffff28')
 poly([8,-26+wave,11,-23+wave,8,-19+wave,5,-23+wave],gold)
 end()
}
function runebridge(x,t,active){
 at(x,347)
 for(let sign of [-1,1]){
 const l=sign*19.4
 // Thin rails give a contact shadow and hold the lanterns.
 box(l-1,-22,3,46,1.5,'#34172b85')
 box(l-2,-23,3,44,1,grad(-23,45,'#f7c75d','#97502c','#da8928','#793817'))
 for(let y of [-23,22]){
 oval(l,y,3.3,3.2,'#683722','#fdbf42',1)
 oval(l,y-2,2.35,2.3,active?'#fffea3':'#ae8548','#ffd36b',.7)
 if(active)halo(l,y-2,9,'#ffb51d')
 }
 }
 if(active){
 const h=Math.sin(t*3+x)
 oval(0,4,14+h,7,null,'#ffe084b0',1.2)
 oval(0,4,11+h,5,'#4a23097d','#fffbbc',.8)
 halo(0,-6,23+h*2,'#ffb123')
 gem(0,-7+h*2,1.02)
 spark(-3,-11+h*2,2+h,white)
 }else oval(0,3,9,4,'#46272477','#f4c25f80')
 end()
}
function arenaFloor(t){
 if(!reliefLayer)reliefLayer=buildRelief()
 c.drawImage(reliefLayer,0,62,420,570)
 if(prefs.quality){
 flowingRiver(t)
 for(let x of [15,400]){
 const l=x===15?1:-1
 for(let y of [138,264,435,562]){
 at(x,y,1);c.scale(l,1);pennant(0,0,y<347,t+y,.73);end()
 }}
 // Wind-blown leaves and pollen drift along the sidelines.
 for(let j=0;j<19;j++){
 let q=(t*.14+j*.43)%1,y=120+(j*53)%404+q*43,x=(j%2?366:17)+q*28+10*Math.sin(y*.2)
 at(x,y,Math.sin(q*PI),q*9+j)
 oval(0,0,3,.9,j%3?'#e8ff90':'#ffbc64')
 end()
 }}
 for(let j=0;j<2;j++)runebridge(j?323:97,t,state.runes[me?1-j:j])
}
function field(){
 const s=state
 const fraction=remote?(packetSpan?clamp01((now-packetAt)/packetSpan):1):clamp01(acc*30)
 const clock=(s.frame+fraction)/30
 at(0,0)
 if(shake>0&&prefs.quality)c.translate(Math.round(Math.sin(now*170)*shake*14),0)
 arenaFloor(paused?clock:now)
 if(pick>=0){
 rect(0,62,420,312,'#37102672');rect(24,377,372,228,'#55eaff27')
 c.strokeStyle='#c6ffff';c.lineWidth=2;c.setLineDash([7,4]);c.lineDashOffset=-now*19;c.strokeRect(24,377,372,228);c.setLineDash([])}
 let all=s.towers.concat(s.units.map(u=>position(u,fraction))).sort((a,b)=>Y(a.y)-Y(b.y))
 const labels=[]
 for(const a of all){
 let x=X(a.x),y=Y(a.y),foe=a.t!==me,col=foe?'#ff5457':'#20c4ff'
 let size=troopHeight[a.i]
 if(a.tower){
 const behind=s.units.some(u=>Math.abs(u.x-a.x)<(a.big?54:34)&&Y(u.y)<y&&Y(u.y)>y-69)
 c.globalAlpha=behind?.46:1
 tower(a,x,y,foe,paused?clock:now)
 c.globalAlpha=1
 }
 else{
 oval(x,y,16,6,'#08203c82',col,2)
 character(a,x,y,size,(a.facing+me*2)%4,clock,remote?fraction*packetSpan*30:fraction)
 if(a.stun>0)spark(x,y-size-8,6,gold)
 if(a.slow>0)oval(x,y-2,17,8,null,'#b0faff',2)
 }
 if(a.hit>0)spark(x,y-13,a.hit*54,white)
 if(!a.hp)continue
 const w=a.tower?(a.big?74:58):30,h=a.tower?10:4
 let v=y-(a.tower?(a.big?80:68):size+8)
 if(a.tower&&s.units.some(u=>Math.abs(u.x-a.x)<w/2+15&&Y(u.y)>=v-6&&Y(u.y)<y))v=y+18
 labels.push({a,x,y,w,h,v,col,foe})
 }
 // Move the label to the nearest clear spot, leaving the unit's feet fixed.
 for(const tag of labels){
 const {a,x,y,w,h,col,foe}=tag
 let v=tag.v,px=x
 if(a.tower&&v>y){
 const occupied=labels.some(u=>!u.a.tower&&Math.abs(x-u.x)<w/2+18&&u.y>=v-4&&u.y-troopHeight[u.a.i]<v+h)
 if(occupied){
 px=x+(x>210?-1:1)*(w/2+34)
 v=y-39
 poly([x+(px-x)*.4,y-21,px,v+6],null,ink,2)
 }
 }
 if(!a.tower){
 const offsets=[0,-23,23,-37,37]
 for(const dx of offsets){
 const nx=x+dx
 if(nx<18||nx>402)continue
 const crowded=labels.some(other=>other!==tag&&(
  (!other.a.tower&&Math.abs(other.x-nx)<31&&v<other.y-3&&v+7>other.y-troopHeight[other.a.i])||
  ((other.placed||other.a.tower)&&Math.abs((other.px??other.x)-nx)<(w+other.w)/2+2&&Math.abs(other.v-v)<12)))
 if(!crowded){px=nx;break}
 }
 if(px!==x)poly([px,v+2,x,v+8],null,ink,1.2)
 }
 tag.placed=true;tag.px=px
 box(px-w/2-2,v-2,w+4,h+4,4,ink);box(px-w/2,v,w*a.hp/a.max,h,3,grad(v,h,col,foe?'#dd314f':'#187adc'))
 rect(px-w/2,v,w*a.hp/a.max,2,'#ffffff6a')
 if(a.tower)txt(a.hp,px,v+5,11,white,2.5)
 else for(let j=0;j<a.hits%3;j++)rect(px-14+j*14,v+6,12,2,gold)
 }
 for(let f of s.fx)fxArt(f,X,Y,fraction)
 end()
}
function halo(x,y,r,col){
 const glow=c.createRadialGradient(x,y,0,x,y,r)
 glow.addColorStop(0,col+'ab');glow.addColorStop(.42,col+'65');glow.addColorStop(1,col+'00')
 rect(x-r,y-r,2*r,2*r,glow)
}
