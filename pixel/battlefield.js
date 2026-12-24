const troopHeight=[43,51,49,51,48,57,49,50,49,51,52,56]
const props=[
 [76,17,309,390],[510,76,234,315],[859,79,345,313],
 [78,421,308,411],[512,478,234,335],[892,477,289,327],
 [76,898,311,295],[477,892,310,306],[899,886,274,338]
]
function prop(id,x,y,w,h){
 const a=props[id]
 c.drawImage(images.props,...a,x-w/2,y-h/2,w,h)
}
let grassLayer
function arenaFloor(t){
 if(!grassLayer){
 const layer=document.createElement('canvas')
 layer.width=840;layer.height=1260
 const c=layer.getContext('2d')
 c.drawImage(images.meadow,0,0,840,1260)
 // Keep the lanes bright and shade the edges under the forest canopy.
 const shade=c.createRadialGradient(420,620,250,420,620,744)
 shade.addColorStop(0,'#fff5b809');shade.addColorStop(.58,'#003e4006');shade.addColorStop(1,'#03263382')
 c.fillStyle=shade;c.fillRect(0,0,840,1260)
 c.fillStyle='#abd5851c'
 c.fillRect(0,0,840,592);c.fillRect(0,658,840,602)
 grassLayer=layer
 }
 c.drawImage(grassLayer,0,35,420,630)
 if(prefs.quality){
 c.save();c.beginPath();c.rect(23,337,373,19);c.clip()
 for(let j=0;j<46;j++){
 const f=Math.sin(PI*((j*.318+t*.3)%1))
 oval(21+(j*71+t*14)%380,337+(j*23)%19,6*f,.65,'#abffff6a')
 }
 end()
 }
 for(let n=0;n<2;n++){
 const x=n?323:97
 at(x,347)
 c.shadowColor='#33231496';c.shadowBlur=6;c.shadowOffsetX=-4;c.shadowOffsetY=6
 prop(5,0,0,46,58)
 end()
 if(state.runes[me?1-n:n]){
 const y=344+Math.sin(t*3+n)*2
 halo(x,y,22,'#ffbd20')
 oval(x,346,12,12,'#542f1dcc','#ffe9a7',1)
 gem(x,y,.91);spark(x-2,y-4,3,white)
 }else{
 const progress=state.frame%750/750
 oval(x,346,8,8,'#211c26a0')
 c.beginPath();c.arc(x,346,7,-PI/2,PI*(2*progress-.5))
 c.strokeStyle='#ffe194';c.lineWidth=2;c.stroke()
 }
 }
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
 const behind=s.units.some(u=>Math.abs(u.x-a.x)<(a.big?54:34)&&Y(u.y)<y&&Y(u.y)>y-(a.big?42:48))
 c.globalAlpha=behind?.74:1
 tower(a,x,y,foe,paused?clock:now)
 c.globalAlpha=1
 }
 else{
 oval(x-3,y+1,15,5,'#2a23197a',col,1.35)
 character(a,x,y,size,(a.facing+me*2)%4,clock,remote?fraction*packetSpan*30:fraction)
 if(a.stun>0)spark(x,y-size-8,6,gold)
 if(a.root>0)oval(x,y,19,7,"#85eefe99",white,2)
 if(a.slow>0)oval(x,y-2,17,8,null,'#b0faff',2)
 }
 if(a.hit>0)spark(x,y-13,a.hit*54,white)
 if(!a.hp)continue
 const w=a.tower?(a.big?77:56):27,h=a.tower?9:4
 let v=a.tower?(a.big?y+(foe?-100:42):y+(foe?-59:10)):y-size-7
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
 if(a.tower){prop(foe?7:6,px-w/2-3,v+3,16,15);txt(a.hp,px,v+5,12,white,2.5)}
 else for(let j=0;j<a.hits%3;j++)rect(px-14+j*14,v+6,12,2,gold)
 }
 for(let f of s.fx)fxArt(f,X,Y,fraction)
 skillFeed(s)
 end()
}
function halo(x,y,r,col){
 const glow=c.createRadialGradient(x,y,0,x,y,r)
 glow.addColorStop(0,col+'ab');glow.addColorStop(.42,col+'65');glow.addColorStop(1,col+'00')
 rect(x-r,y-r,2*r,2*r,glow)
}

// Move short skill announcements into the empty band between lanes.
function skillFeed(s,landscape=false){
 const active=s.fx.filter(f=>f.kind==='skill').slice(-3)
 for(const [j,f] of active.entries()){
   const x=landscape?480:210,y=(landscape?211:322)+j*26
   const col=f.t===me?'#6adfff':'#ff9393'
   c.save()
   c.globalAlpha=clamp01((f.end-s.frame)/5)
   box(x-51,y-11,102,22,10,'#06152de8',col,1)
   portrait(f.i,x-47,y-8,16)
   txt(f.label,x+9,y+1,12,col,1)
   end()
 }
}
