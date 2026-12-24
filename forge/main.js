import {T,PI,group,shade,ring,stone,bright,edge} from './shapes.js'
import {arena,fort,radiance,dais} from './world.js'
import {hero,loadArt,icon,tones,stride,missile,flight} from './units.js'
const $=id=>document.getElementById(id),world=$('world'),ui=$('overlay'),ctx=ui.getContext('2d')
import {maps,kinds,bonuses,options,saveFilm} from './rise.js'
import {order,save,setupLobby} from './lobby.js'
const {deck,skills}=Rune
import {modelId,opponent} from './ai/opponent.js'
let battleRules=Rune,bot=null
let renderer
try{renderer=new T.WebGLRenderer({canvas:world,antialias:true,alpha:false,powerPreference:'high-performance'})}
catch(e){$('loading').textContent='3D 가속을 지원하는 브라우저에서 열어 주세요.';throw e}
renderer.autoClear=false
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const scene=new T.Scene(),cam=new T.OrthographicCamera(),portrait=new T.Scene(),portraitCam=new T.OrthographicCamera(-25,25,25,-25,1,230)
scene.background=new T.Color('#100e36')
scene.fog=new T.FogExp2('#3d3579',.00033)
const V=T.Vector3
function light(s){
 const sun=new T.DirectionalLight('#edeaff',2.32)
 s.add(new T.HemisphereLight('#edeeff','#9e78d1',1.23),sun,sun.target)
 const fill=new T.DirectionalLight('#8de9ff',1.1);fill.position.set(2,1,-3);s.add(fill)
 return sun
}
const sun=light(scene)
sun.position.set(-165,625,565);sun.target.position.set(210,0,347)
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
Object.assign(sun.shadow.camera,{left:-510,right:510,top:482,bottom:-482,near:10,far:1600})
sun.shadow.normalBias=.65;sun.shadow.bias=-.00025
const key=light(portrait);key.position.set(-28,44,39)
portraitCam.position.set(0,34,105);portraitCam.lookAt(0,16,0)
let animateWorld
try{[animateWorld]=await Promise.all([arena(scene),loadArt()])}catch(e){$('loading').textContent='전장 원화를 불러오지 못했습니다. 새로고침해 주세요.';throw e}
const subjects=deck.map((_,i)=>hero(i,0,true))
await animateWorld.change(prefs.map)
let kind=0,film,filmIndex=0,guide=0,totals=[{},{}],shake=0,freeze=0,enemy='',rating
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const flashes=new T.PointLight(0xffffff,0,160)
scene.add(flashes)
const numbers=[]
function number(x,y,n,id){
 if(prefs.fxLevel!==2)return
 const last=numbers.find(b=>b.id===id&&clock-b.at<.1&&n*b.n>0)
 if(last){last.n+=n;return}
 numbers.push({x,y,n,id,at:clock})
}
function scoreHit(b,a,n){
 const row=totals[a.t][a.i]??={damage:0,heal:0}
 if(n>0)row.heal+=n;else row.damage-=n
 number(b.x,b.y,n,b.id)
}
function damageLabels(){
 for(let j=numbers.length-1;j>=0;j--){
  const b=numbers[j],t=(clock-b.at)/.8
  if(t>=1){numbers.splice(j,1);continue}
  if(prefs.fxLevel!==2)continue
  const [x,y]=pos(b.x,0,b.y)
  const heavy=Math.abs(b.n)>99
  ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*3)
  ctx.font='bold '+(heavy?18:14)+'px Rune';ctx.lineWidth=3;ctx.textAlign='center'
  ctx.translate(x+((b.id%3)-1)*17,y-37-t*46)
  const text=b.n>0?'+'+b.n:String(-b.n)
  ctx.strokeStyle='#0c0921';ctx.fillStyle=b.n>0?'#64ffa1':heavy?'#ffd271':'#fff0e1'
  ctx.strokeText(text,0,0);ctx.fillText(text,0,0);ctx.restore()
 }
}
function events(){
 for(const f of state.fx)if(f.id>eventId){
  eventId=f.id;playFx(f)
  if(!f.t&&f.kind==='skill')guide=3
  if(!f.t&&f.kind==='rune')guide=Math.max(guide,2)
  if(f.kind==='skill'||f.kind==='impact'&&f.special||f.kind==='death'&&f.i<0){
   if(prefs.fxLevel&&!reduced.matches){
    shake=prefs.fxLevel===2?5:2.25
    if(f.kind==='impact')freeze=.048
   }
   flashes.color.set(tones[f.i]||edge[f.t])
   flashes.position.set(f.x,37,f.y);flashes.intensity=prefs.fxLevel*4400
  }
 }
}
function end(){
 if(kind===0)saveFilm(film)
 mode='end';paused=true;updateUI();panel();cue(['win','loss','draw'][state.result])
}
const colors=tones
let elev,width,height,ratio,zoom=0,mini,showcase,dockH,offset,span,pxWidth,stageX,stageY,stageSize

const stage=dais(portrait)
const icons=deck.map((_,i)=>icon(i))
portraitCam.lookAt(0,18,0)
const prior=new Map()
const unitPool=new Map(),fxPool=new Map(),bars=[],towerModels=[]
let pick=0,focus=11,held,queued=[],acc=0,started=false,clock=0,previous=0,notice='',noticeUntil=0,eventId=0
const hand=Array.from({length:4},(_,j)=>{
 const btn=document.createElement('button')
 btn.className='card';btn.innerHTML='<img alt=""><span></span><b></b>'
 $('cards').append(btn);btn.onpointerdown=e=>begin(e,j)
 btn.onclick=e=>{if(e.detail===0)select(j)}
 return btn
})
function message(s){notice=s;noticeUntil=performance.now()+1550}
function focusHero(id){
 if(subjects[focus])portrait.remove(subjects[focus].root)
 focus=id;portrait.add(subjects[id].root)
 const d=battleRules.deck[id]
 $('heroInfo').style.setProperty('--hero',tones[id])
 $('heroInfo').animate([{opacity:.4,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:240})
 $('role').textContent=d[4]>60?'원거리 지원':d[2]>500?'전열 수호자':'근접 공격수'
 $('name').textContent=d[0];$('stats').textContent='체력 '+d[2]+'　/　공격 '+d[3]
 $('skill').textContent='✧　'+skills[id][0]+'　✧'
 $('detail').textContent=skills[id][1]
}
const gallery=$('gallery'),moves=[...$('moves').children],display=$('display'),paint=display.getContext('2d')
let inspected=11,dir=0,motion=0,epoch=0,orbit=0,rotationStart,lastPose=0
const roster=deck.map(([name],i)=>{
 const b=document.createElement('button')
 b.innerHTML='<img alt="" src="'+icons[i]+'"><span>'+name+'</span>'
 b.onclick=()=>inspect(i)
 $('roster').append(b)
 return b
})
function inspect(i){
 portrait.remove(subjects[inspected].root)
 inspected=i;orbit=dir*PI/4;portrait.add(subjects[i].root)
 $('heroName').textContent=deck[i][0]
 $('heroDesc').parentElement.open=false
 describeMotion()
 const d=deck[i]
 $('heroData').textContent='체력 '+d[2]+' · 공격 '+d[3]+' · 사거리 '+d[4]+' · '+d[6]+'초 간격'
 $('heroData').append(document.createElement('br'),'궁극기 · '+Rune.heroicText(i))
 roster.forEach((el,k)=>el.setAttribute('aria-pressed',k===i))
 epoch=performance.now()
}
$('book').onclick=()=>openBook(focus)
function openBook(id){
 held=null;dir=0;portrait.remove(subjects[focus].root);inspect(id)
 moves[0].click();gallery.showModal()
}
$('closeBook').onclick=()=>gallery.close()
gallery.onclose=()=>{
 portrait.remove(subjects[inspected].root);portrait.add(subjects[focus].root)
 portrait.background=null;portraitCam.zoom=1;portraitCam.updateProjectionMatrix()
}
$('lead').onclick=()=>{
 const j=order.indexOf(inspected)
 if(j>=0)order[j]=order[0]
 order[0]=inspected;save()
 portrait.remove(subjects[inspected].root);portrait.background=null
 gallery.close()
 if(mode==='lobby')lobby.back();else start()
}
display.onpointerdown=e=>{
 if(!e.isPrimary)return
 rotationStart={id:e.pointerId,x:e.clientX,value:dir}
 display.setPointerCapture(e.pointerId)
}
display.onpointermove=e=>{
 if(rotationStart?.id!==e.pointerId)return
 dir=rotationStart.value+8*(e.clientX-rotationStart.x)/display.clientWidth
}
display.onpointerup=display.onlostpointercapture=display.onpointercancel=()=>{
 dir=((Math.round(dir)%8)+8)%8;rotationStart=null
}
$('prev').onclick=()=>dir=(dir+7)%8
$('nextDir').onclick=()=>dir=(dir+1)%8
function describeMotion(){
 const i=inspected,normal=motion===2
 const basic=Rune.basic[i],d=deck[i]
 $('heroSkill').textContent=normal?'기본 공격 · '+basic.name:skills[i][0]
 $('heroDesc').textContent=normal?'공격력 '+d[3]+' · 준비 '+(basic.prepare/30).toFixed(2)+'초 · 세 번째는 궁극기':skills[i][1]
}
moves.forEach((b,j)=>b.onclick=()=>{
 motion=j;epoch=performance.now();describeMotion()
 moves.forEach((el,k)=>el.setAttribute('aria-pressed',k===motion))
})
const backdrop=document.createElement('canvas')
backdrop.width=backdrop.height=512
const brush=backdrop.getContext('2d'),bg=new T.CanvasTexture(backdrop)
bg.colorSpace=T.SRGBColorSpace
let lastHero=-1
function showModel(ms){
 const m=subjects[inspected],time=Math.max(0,(ms-epoch)*.001),phase=time%1.65
 if(lastHero!==inspected){
  lastHero=inspected
  const wash=brush.createRadialGradient(256,239,10,256,239,262)
  wash.addColorStop(0,tones[inspected]);wash.addColorStop(.68,'#222653');wash.addColorStop(1,'#0b1130')
  brush.fillStyle=wash;brush.fillRect(0,0,512,512)
  for(let k=0;k<36;k++){
    const a=k*PI/18
    brush.fillStyle='#a1daffb9';brush.beginPath();brush.arc(256+193*Math.cos(a),247+193*Math.sin(a),k%3?1.5:3,0,2*PI);brush.fill()
  }
  bg.needsUpdate=true
 }
 portrait.background=bg
 const turn=dir*PI/4-orbit
 orbit+=Math.atan2(Math.sin(turn),Math.cos(turn))*(rotationStart||reduced.matches?1:1-Math.exp(-.021*(ms-lastPose)))
 lastPose=ms
 m.heading=orbit
 const attack=motion===2||motion===3,heroic=motion===3
 const timing=Rune.timing(inspected,heroic)
 // Display the same contact and recovery keys in slow motion, alternating hands.
 const cycle=heroic?1.65:Math.max(.88,(timing.prepare+timing.recover)/18+.28)
 const tick=(time%cycle-.12)*18
 const wind=attack&&tick>0&&tick<timing.prepare?tick/timing.prepare:0
 const hit=attack&&tick>=timing.prepare?Math.max(0,1-(tick-timing.prepare)/timing.recover):0
 portraitCam.zoom=motion===5?.68:attack?.79:1;portraitCam.updateProjectionMatrix()
 m.pose(time,motion===1?time*stride[inspected]*2.35:null,wind,hit,motion===3,false,.17,motion===4?Math.max(0,1-phase*2.2):0,1,motion===5?Math.min(1,phase*1.4):0,Math.floor(time/cycle)%2)
 const side=Math.min(width,height,600)
 renderer.setScissorTest(false);renderer.setViewport(0,0,side,side)
 renderer.clear();renderer.render(portrait,portraitCam)
 const px=Math.floor(side*ratio)
 paint.drawImage(world,0,world.height-px,px,px,0,0,600,600)
}

function start(){
 numbers.length=0;shake=freeze=guide=filmIndex=0;flashes.intensity=0;totals=[{},{}]
 $('results').replaceChildren()
 $('battleName').textContent=maps[kind===4?film.map:prefs.map]+'　·　'+kinds[kind]
 $('modeTag').hidden=!kind
 $('modeTag').textContent=kind===3?'대전 상대 · '+(enemy||'게스트'):kinds[kind]
 $('reset').hidden=kind===3
 $('resume').textContent=kind===3?'전투로 돌아가기':'계속하기'
 $('exitBattle').textContent=kind===3?'기권하고 나가기':'메인으로'
 $('pause').title=kind===3?'대전 메뉴':'일시정지'
 for(const m of towerModels){scene.remove(m.g);m.g.traverse(o=>{if(o.isInstancedMesh)o.dispose()})}
 for(const g of unitPool.values()){scene.remove(g.root);g.dispose?.()}
 for(const g of fxPool.values())scene.remove(g)
 prior.clear();unitPool.clear();fxPool.clear();towerModels.length=0
 if(kind!==4)film={version:Rune.version,controller:kind===0||kind===2?modelId:null,seed:Math.floor(Math.random()*4294967296),difficulty:kind===1?-1:kind===2?0:prefs.difficulty,deck:order.slice(),actions:[],map:prefs.map,variant:kind<2&&prefs.variant?prefs.map:null}
 battleRules=kind===4&&(film.version??11)===11?Rune.v11:Rune
 state=battleRules.create(film.seed,film.difficulty,[film.deck],film.controller)
 bot=kind!==4&&film.controller?opponent(battleRules.deck,film.seed,film.difficulty):null
 if(film.variant!=null)state.variant=film.variant
 $('runeGain').textContent='획득 시 에너지 +'+(state.variant===0?3:2)
 battleRules.observe(state,scoreHit)
 for(const b of state.towers)towerModels.push(fort(scene,b))
 renderer.shadowMap.needsUpdate=true
 $('book').hidden=false;started=false;paused=false;mode='battle';pick=0;queued=[];clock=acc=eventId=noticeUntil=0;held=null
 if(kind===3||kind===4){
  $('book').hidden=true
  if(kind===4){pick=-1;started=true}
 }
 $('panel').hidden=true;focusHero(film.deck[0]);updateUI()
}
function layout(){
 width=innerWidth;height=innerHeight
 ratio=Math.min(devicePixelRatio*[.82,1,1.25][prefs.quality],[1,1.75,2.5][prefs.quality],Math.sqrt([890000,2200000,3600000][prefs.quality]/(width*height)))
 renderer.shadowMap.enabled=prefs.quality!==0;renderer.setPixelRatio(ratio);renderer.setSize(width,height,false)
 ui.width=Math.round(width*ratio);ui.height=Math.round(height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0)
 mini=height<=565&&width>height
 showcase=width>900&&width/height>1.3&&height>565
 dockH=mini?0:height-$('hud').getBoundingClientRect().top
 const bottom=mini?14:Math.max(dockH-3,90)
 // Keep the enemy core's label clear of the timer in the low-angle view.
 const timer=$('clock').getBoundingClientRect()
 const aboveCore=timer.right>(mini?.31:.5)*width-40
 const top=Math.max(mini?12:height<600?42:58,aboveCore?(zoom===2?timer.bottom+22:mini?timer.bottom:0):0)
 elev=[width*1.7<height?1.11:.97,1.24,.74][zoom]
 const usableW=mini?width*.6:width
 span=Math.max(469*height/usableW,(635*Math.sin(elev)+20*Math.cos(elev))*height/Math.max(180,height-top-bottom))
 pxWidth=span*width/height
 const sky=scene.background,aspect=(width/height)/(sky.image.width/sky.image.height)
 sky.repeat.set(Math.min(1,aspect),Math.min(1,1/aspect))
 sky.offset.set((1-sky.repeat.x)/2,(1-sky.repeat.y)/2)
 offset=(bottom-top)*.5*span/height
 stageX=mini?width*.31:width*.5
 const dx=(width*.5-stageX)*span/height
 Object.assign(cam,{left:-pxWidth/2+dx,right:pxWidth/2+dx,bottom:-span/2-offset,top:span/2-offset,near:5,far:2800})
 cam.position.set(210,880*Math.sin(elev),347+880*Math.cos(elev));cam.lookAt(210,0,347)
 cam.updateProjectionMatrix();cam.updateMatrixWorld()
 stageSize=Math.min(width*.226,height*.36);stageY=$('heroInfo').offsetTop-15
}
function updateUI(){
 if(showcase){
  for(let i=0;i<2;i++){
   const lane=$('lane'+i)
   const ready=state.runes[i],text=ready?'활성':(Math.ceil((750-state.frame%750)/30)+'초')
   if(lane.textContent!==text){
    lane.textContent=text
    lane.parentNode.classList.toggle('spent',!ready)
   }
  }
 }
 const h=state.hands[0],energy=state.energy[0],n=Math.ceil(state.time)
 const time=Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
 if($('time').textContent!==time)$('time').textContent=time
 $('time').style.color=n<=45?'#ffb662':''
 for(const [t,k] of ['red','blue'].entries()){
   const score=String(state.towers.filter(b=>b.t===t&&!b.hp).length)
   if($(k).textContent!==score)$(k).textContent=score
 }
 for(const [j,b] of hand.entries()){
   const id=h[j],d=deck[id]
   if(b.dataset.hero!==String(id)){
    if(b.dataset.hero)b.animate([{opacity:0,translate:'-24px 12px',rotate:'-7deg'},{opacity:1,translate:'0 -4px',offset:.72},{translate:'0 0'}],{duration:285,easing:'ease-out'})
    b.dataset.hero=id;b.children[0].src=icons[id];b.children[1].textContent=d[0];b.children[2].textContent=d[1]
    b.style.setProperty('--tint',colors[id])
   }
   b.classList.toggle('dim',energy<d[1]);b.classList.toggle('picked',j===pick)
 }
 if($('next').dataset.hero!==String(h[4])){$('next').dataset.hero=h[4];$('next').querySelector('img').src=icons[h[4]]}
 $('energy').style.width=energy*10+'%'
 if($('total').textContent!==String(Math.floor(energy))){
  $('total').textContent=Math.floor(energy)
  $('total').animate([{scale:'1.32',filter:'brightness(1.6)'},{scale:'1',filter:'brightness(1)'}],{duration:350})
 }
 let hint=performance.now()<noticeUntil?notice:pick>=0?(started?deck[h[pick]][0]+'  ·  '+skills[h[pick]][0]+'   |   아군 진영에 배치':deck[h[pick]][0]+' 소환  ·  아군 진영을 누르세요'):n<=45?'에너지 충전 ×2':'카드를 골라 아군 진영에 배치하세요'
 if(state.variant!=null&&pick<0)hint=bonuses[state.variant]
 if(kind===4)hint='저장된 AI 대전을 재생하고 있습니다'
 if(kind===2&&performance.now()>=noticeUntil)hint=[
  '① 첫 카드를 선택하고 다리 아래를 누르세요',
  '② 다리의 수정을 먼저 차지하면 에너지 +2',
  '③ 세 번째 타격에 궁극기가 발동합니다',
  '④ 양쪽 포탑을 돌파하고 적 본진을 파괴하세요'
 ][guide]
 if($('tip').textContent!==hint)$('tip').textContent=hint
}
const ray=new T.Raycaster(),plane=new T.Plane(new V(0,1,0),0)
function ground(e){
 ray.setFromCamera({x:e.clientX*2/width-1,y:1-e.clientY*2/height},cam)
 return ray.ray.intersectPlane(plane,new V())
}
function valid(p){return p&&p.x>=24&&p.x<=396&&p.z>=377&&p.z<=605}
function select(j){
 if(paused||mode!=='battle'||kind===4)return false
 unlock()
 const id=state.hands[0][j]
 if(deck[id][1]>state.energy[0]){
   message('에너지가 '+Math.ceil(deck[id][1]-state.energy[0])+' 부족합니다');cue('error');pick=-1;return false
 }
 pick=j;focusHero(id);cue('pick');noticeUntil=0;updateUI();return true
}
function begin(e,j){
 if(!e.isPrimary||!select(j))return
 held={id:e.pointerId,x:e.clientX,y:e.clientY}
 e.currentTarget.setPointerCapture(e.pointerId)
}
world.onpointerdown=e=>{if(mode==='battle'&&e.isPrimary&&pick>=0&&!paused){held={id:e.pointerId,p:ground(e)};world.setPointerCapture(e.pointerId)}}
window.addEventListener('pointermove',e=>{
 if(held?.id===e.pointerId&&(held.p||Math.hypot(e.clientX-held.x,e.clientY-held.y)>10))held.p=ground(e)
})
window.addEventListener('pointerup',e=>{
 if(held?.id!==e.pointerId)return
 const dragged=held.p;held=null
 if(!dragged||paused||pick<0||queued.length)return
 const p=ground(e)
 if(!valid(p)){message('다리 아래 아군 진영에 놓아 주세요');return}
 const action={t:0,p:pick,x:Math.round(p.x),y:Math.round(p.z)}
 if(kind===3){
  if(!Online.play(action.p,action.x,action.y))return
 }else if(kind!==4)queued.push(action)
 guide=Math.max(guide,1)
 $('book').hidden=true;started=true;pick=-1;noticeUntil=0;unlock()
})
window.addEventListener('pointercancel',()=>held=null)
function panel(){
 $('panel').hidden=false;held=null
 const done=state.result!==null
 $('panel').querySelector('h2').textContent=done?['승리','패배','무승부'][state.result]:'일시정지'
 $('panel').querySelector('p').textContent=done?'파괴한 타워  '+$('blue').textContent+' : '+$('red').textContent:'다리의 수정을 차지하면 에너지 +2'
 $('resume').hidden=done
 if(!done&&state.variant!=null)$('panel').querySelector('p').textContent=bonuses[state.variant]
 if(kind===3&&!done){
  $('panel').querySelector('h2').textContent='대전 메뉴'
  $('panel').querySelector('p').textContent='상대와의 전투는 계속 진행됩니다.'
 }
 if(done){
  $('exitBattle').textContent='메인으로'
  if(state.forfeit)$('panel').querySelector('p').textContent='상대가 기권했습니다.'
 }
 const results=$('results');results.replaceChildren()
 if(state.frame){
  function row(...labels){
   const line=document.createElement('div')
   for(const text of labels){
    const span=document.createElement('span');span.textContent=text;line.append(span)
   }
   results.append(line)
  }
  if(Object.keys(totals[0]).length)row('아군','피해량','회복량')
  for(const [id,r] of Object.entries(totals[0]))row(deck[id]?.[0]||(id==='-2'?'전장':'포탑'),r.damage,r.heal)
  if(rating)results.append(rating.name+' · '+rating.rating+'점')
 }
}
$('pause').onclick=()=>{paused=kind!==3;panel()}
$('resume').onclick=()=>{paused=false;$('panel').hidden=true}
$('reset').onclick=()=>start()
$('camera').onclick=()=>{zoom=(zoom+1)%3;prefs.angle=zoom;save();layout()}
$('sound').onclick=()=>{unlock();prefs.sound=!prefs.sound;save();lobby.sync();music();cue('tap')}
window.onkeydown=e=>{
 if(gallery.open||$('modes').open)return
 if(mode==='lobby'){if(e.code==='Escape')lobby.back();return}
 if(e.code==='Escape'&&mode!=='end')$(paused?'resume':'pause').click()
 if('1234'.includes(e.key)&&e.key.length===1)select(+e.key-1)
}
document.addEventListener('visibilitychange',()=>{if(kind!==3&&document.hidden&&started&&mode==='battle')$('pause').click()})
window.addEventListener('resize',layout)
function tick(){
 prior.clear();for(const a of state.units)prior.set(a.id,{x:a.x,y:a.y,walk:a.walk})
 if(kind===4){
  while(film.actions[filmIndex]?.frame===state.frame)queued.push(film.actions[filmIndex++])
 }else{
  // Decide against the last completed frame. Neither side sees pending commands.
  const reply=bot?.(state,1)
  if(reply)queued.push(reply)
  if(kind===0)for(const a of queued)film.actions.push({...a,frame:state.frame})
 }
 battleRules.step(state,queued);queued.length=0
 events()
 if(state.result!==null)end()
 else if(kind===4&&state.frame>=film.frames){
  started=false;paused=true;panel()
  $('panel').querySelector('h2').textContent='리플레이 종료'
  $('panel').querySelector('p').textContent='기록한 구간을 모두 재생했습니다.'
  $('resume').hidden=true
 }
}
const pos=(x,y,z)=>{
 const p=new V(x,y,z).project(cam)
 return [(p.x+1)*width/2,(1-p.y)*height/2]
}
function health(u,h){
 const tower=u.tower
 const m=tower?null:unitPool.get(u.id)?.root.position
 const [x,baseY]=pos(m?.x??u.x,0,m?.z??u.y)
 const clearance=tower?(u.big?94:56)*Math.cos(elev)+(u.big?24:20)*Math.sin(elev):h+4
 let y=baseY-clearance*height/span-(tower?14:11)
 const w=tower?(u.big?64:52):29,ht=tower?12:5
 // Towers reserve their number labels first. Stack nearby hero bars above them.
 if(!tower){
  const overlaps=bars.filter(b=>Math.abs(b.x-x)<(b.w+w)*.5+3).sort((a,b)=>b.y-a.y)
  for(const b of overlaps)if(y<b.y+b.h+4&&y+ht+7>b.y)y=b.y-ht-7
 }
 bars.push({x,y,w,h:ht+(tower?0:3)})
 const ratio=u.hp/u.max
 const tone=u.t?'#ff7490':'#75e6ff'
 if(tower){
  ctx.save()
  ctx.translate(x,y)
  ctx.beginPath()
  for(const [dx,dy] of [[-w/2-4,6],[-w/2,-1],[w/2,-1],[w/2+4,6],[w/2,13],[-w/2,13]])ctx.lineTo(dx,dy)
  ctx.closePath()
  ctx.strokeStyle='#090d29';ctx.lineWidth=4;ctx.stroke()
  ctx.strokeStyle=u.big?'#ffde96':tone;ctx.lineWidth=1;ctx.stroke()
  ctx.clip()
  ctx.fillStyle='#130f29';ctx.fillRect(-w/2-4,-1,w+8,14)
  const fill=ctx.createLinearGradient(0,0,0,12)
  fill.addColorStop(0,tone);fill.addColorStop(.24,u.t?'#ce1c51':'#0664cc')
  fill.addColorStop(1,u.t?'#740e39':'#183794')
  ctx.fillStyle=fill;ctx.fillRect(-w/2-3,0,(w+6)*ratio,12)
  ctx.restore()
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='12px Rune';ctx.lineWidth=2;ctx.strokeStyle='#142339';ctx.strokeText(u.hp,x,y+10);ctx.fillText(u.hp,x,y+10)
 }else{
  ctx.fillStyle='#090d29';ctx.fillRect(x-w/2-1.5,y-1.5,w+3,ht+6)
  ctx.fillStyle=u.t?'#fa2b53':'#1588f5';ctx.fillRect(x-w/2,y,w*ratio,ht)
  ctx.fillStyle=tone;ctx.fillRect(x-w/2,y,w*ratio,1.5)
  const ready=u.hits%3===2||u.pose===4
  for(let j=0;j<2;j++){
   ctx.fillStyle=j<u.hits%3?(ready?'#ffe594':'#9de9ff'):'#0c1432'
   ctx.fillRect(x-w/2+j*15,y+6,14,2)
  }
  if(ready){
   ctx.save();ctx.translate(x+w/2+5,y+2);ctx.rotate(PI/4)
   ctx.fillStyle='#352148';ctx.fillRect(-4,-4,8,8)
   ctx.fillStyle='#ffe594';ctx.fillRect(-3,-3,6,6);ctx.restore()
  }
 }
}
function animateHero(model,u,walk,elevation=.17,entry=1){
 const special=u.pose>=4,profile=battleRules.timing(u.i,special)
 const time=acc*30
 const wind=u.wind?1-Math.max(0,u.wind-time)/profile.prepare:0
 const hit=u.recover?Math.max(0,u.recover-time)/profile.recover:0
 // hits is incremented at release. Keep the same hand throughout that attack.
 const hand=(u.hits-(u.recover?1:0))%3===1?1:0
 model.pose(clock,walk,wind,hit,special,u.stun>0,elevation,Math.max(0,u.hit-acc)/.13,entry,0,hand)
}
function updateActors(elapsed){
 bars.length=0
 const bodies=state.towers.concat(state.units)
 for(const [i,b] of state.towers.entries()){
   const {g,head}=towerModels[i]
   if(!b.hp){
    const ruin=state.fx.find(f=>f.kind==='death'&&f.x===b.x&&f.y===b.y)
    const t=ruin?Math.min(1,(ruin.age+acc)/ruin.life):1
    if(g.visible&&t===1){g.visible=false;renderer.shadowMap.needsUpdate=true}
    g.position.y=-106*t*t;g.rotation.z=t*.42
    continue
   }
   const shot=state.fx.find(f=>f.kind==='shot'&&f.x===b.x&&f.y===b.y)
   const recoil=shot?Math.max(0,1-(shot.age+acc)*5):0
   towerModels[i].animate(clock,recoil,b)
   head.position.y=34-4*recoil-2*b.hit/.13
   head.rotation.x=-.1*recoil
   g.rotation.z=Math.sin(b.hit*40)*b.hit*.21
   if(!b.big){
    const target=state.units.filter(a=>a.t!==b.t).sort((a,c)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(c.x-b.x,c.y-b.y))[0]
    if(target){
     const delta=Math.atan2(target.x-b.x,target.y-b.y)-head.rotation.y
     head.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-13*elapsed))
    }
   }
   health(b,b.big?98:58)
 }
 for(const [id,v] of unitPool)if(!state.units.some(a=>a.id===id)){
   v.down??=clock
   const k=Math.min(1,(clock-v.down)/.54)
   if(k===1){scene.remove(v.root);unitPool.delete(id);v.dispose?.()}
   else{
    v.pose(clock,null,0,0,false,false,elev,0,1,k)
    v.root.scale.setScalar(1-k**4)
   }
 }
 for(const a of state.units){
   let model=unitPool.get(a.id)
   if(!model){
    model=hero(a.i,a.t);model.born=clock;unitPool.set(a.id,model);scene.add(model.root)
    shade(model.root,0,0,model.height*.31,model.height*.21,.52)

    model.root.traverse(o=>o.castShadow=false)
    model.heading=a.t?0:PI
   }
   if(freeze&&model.held){health(a,model.height+4);continue}
   model.held=freeze>0
   const m=model.root,dx=a.x-m.position.x,dz=a.y-m.position.z
   const moving=a.walk!==model.walk
   if(moving){model.walk=a.walk;model.moved=clock}
   const target=a.pose>=2&&bodies.find(b=>b.id===a.target)
   if(target)model.heading=Math.atan2(target.x-a.x,target.y-a.y)
   else if(Math.abs(dx)+Math.abs(dz)<20&&Math.hypot(dx,dz)>.02)model.heading=Math.atan2(dx,dz)
   const old=prior.get(a.id)||a,kf=Math.min(1,acc*30)
   const x=old.x+(a.x-old.x)*kf,z=old.y+(a.y-old.y)*kf
   m.position.set(x,Math.abs(z-347)<33?4:1,z)
   animateHero(model,a,clock-model.moved<.09?old.walk+(a.walk-old.walk)*kf:null,elev,Math.min(1,(clock-model.born)/.3))
   health(a,model.height+4)
 }
}
function effects(){
 for(const [id,g] of fxPool)if(!state.fx.some(f=>f.id===id)){scene.remove(g);fxPool.delete(id)}
 for(const f of state.fx){
   let g=fxPool.get(f.id)
   const k=Math.min(1,(f.age+acc)/f.life)
   if(['seal','spin','quake','doom','blast','heal','volley'].includes(f.kind)){
    if(!g){
     g=group(scene);fxPool.set(f.id,g)
     const tint=bright(f.kind==='heal'?'#77ffc6':tones[f.i])
     const count=f.kind==='doom'?4:10
     ring(g,tint,0,0,0,1,.021)
     for(let j=0;j<count;j++)stone(g,j%3?tint:bright('#fff9cf'),0,0,0,1,1,1)
     g.traverse(m=>m.castShadow=false)
    }
    const target=state.units.find(u=>u.id===f.owner)
    const move=['blast','heal','doom'].includes(f.kind)
    g.position.set(target?.x??(move?f.u:f.x),7,target?.y??(move?f.v:f.y))
    const r=({seal:49,spin:54,quake:72,doom:15,blast:25,heal:20,volley:21})[f.kind]
    const v=f.kind==='quake'?(k*2)%1:f.kind==='seal'?1-k:k
    g.children[0].scale.setScalar(r*(f.kind==='quake'?v:1))
    g.children[0].visible=f.kind!=='volley'
    for(let j=1;j<g.children.length;j++){
     const shard=g.children[j],a=j*PI*2/(g.children.length-1)+k*(f.kind==='spin'?9:2)
     const arc=f.kind==='spin'?r*.96:r*v
     shard.position.set(Math.cos(a)*arc,f.kind==='heal'?v*47:f.kind==='doom'?55*(1-v):5+Math.sin(v*PI)*8,Math.sin(a)*arc)
     shard.rotation.set(0,-a,f.kind==='spin'?0:.26)
     shard.scale.set(1.8,1.5+Math.sin(v*PI)*(f.kind==='doom'?18:6),f.kind==='spin'?13:2)
    }
   }
   const color=f.kind==='rune'?'#8fffff':tones[f.i]||edge[f.t]
   if(f.kind==='shot'&&f.i>=0&&!f.special){
    if(!g){
     g=missile(f.i);scene.add(g);fxPool.set(f.id,g)
     radiance(g,color,0,0,0,f.i===6?17:29)
    }
    const dx=f.u-f.x,dz=f.v-f.y
    // Start at the weapon, never past a point-blank target.
    const start=Math.min(.44,15/(Math.hypot(dx,dz)||1))
    flight(g,f.i,start+(1-start)*k,dx,dz,-8)
    g.position.x+=f.x;g.position.y+=27;g.position.z+=f.y
    continue
   }
   if(f.kind==='rune'||f.kind==='shot'||f.kind==='impact'||f.kind==='spawn'||f.kind==='wave'||f.kind==='death'||f.kind==='frost'){
    const shot=f.kind==='shot',burst=f.kind==='impact'||f.kind==='death',spawn=f.kind==='spawn'||f.kind==='rune'
    const tower=f.kind==='death'&&f.i===-1
    if(!g){
      g=group(scene);fxPool.set(f.id,g)
      const paint=bright(color),light=bright('#fffad5')
      if(!shot)ring(g,paint,0,0,0,1,.042)
      const count=shot?7:tower?24:spawn?14:10
      for(let i=0;i<count;i++){
       const material=tower?(i%3===0?paint:i%2?'#f6b967':'#403571'):i%3?paint:light
       stone(g,material,0,0,0,1,1,1)
      }
      if(shot)radiance(g.children[0],color,0,0,0,8)
      else if(spawn||burst)radiance(g.children[0],color,0,0,0,2.8)
      g.traverse(o=>o.castShadow=false)
    }
    if(shot){
     g.children.forEach((m,i)=>{
      const t=Math.max(0,k-i*.016/f.life)
      m.position.set(f.x+(f.u-f.x)*t,16+(f.i<0?(f.x===210?49:29):5)*(1-t)+16*Math.sin(t*PI),f.y+(f.v-f.y)*t)
      m.scale.setScalar((f.special?6:4)*(1-i*.126))
     })
    }else{
     const radius=f.kind==='frost'?58:(f.radius||(tower?42:burst?21:23))
     const r=radius*(1-(1-k)**3)
     g.position.set(f.x,6,f.y)
     g.children[0].scale.setScalar(f.kind==='frost'?58:r)
     g.children[0].visible=k<.83||f.kind==='frost'
     for(let j=1;j<g.children.length;j++){
      const m=g.children[j],a=j*2.4+k*(burst?.1:1.7),d=r*(burst?.6+(j%5)*.11:1)
      const y=spawn?k*48:burst?(tower?46:17)*Math.sin(k*PI)*(1+j%4*.25)+10*(1-k):3
      m.position.set(Math.cos(a)*d,y,Math.sin(a)*d)
      m.rotation.set(j+k*5,a,burst?a:0)
      m.scale.setScalar((tower?6:burst?2.7:1.9)*Math.sin(PI*(.15+.85*k)))
      if(!tower)m.scale.y*=spawn?3.4:1.8
     }
    }

   }
   if(f.label){
    const [x,y]=pos(f.x,58, f.y);ctx.save();ctx.globalAlpha=Math.min(1,(1-k)*4);ctx.translate(0,-16-24*k)
    ctx.textAlign='center';ctx.fillStyle='#cbffff';ctx.strokeStyle='#131a35';ctx.lineWidth=4;ctx.font='16px Rune'
    ctx.strokeText(f.label,x,y);ctx.fillText(f.label,x,y);ctx.restore()
   }
 }
}
function placement(){
 if(pick<0||paused)return
 const corners=[[24,377],[396,377],[396,605],[24,605]]
 ctx.save();ctx.beginPath()
 for(const [x,z] of corners)ctx.lineTo(...pos(x,1,z))
 ctx.closePath();ctx.fillStyle='#43edff12';ctx.fill()
 ctx.lineWidth=1;ctx.strokeStyle='#9eeaff83';ctx.stroke()
 for(const [x,z] of corners){
  const [cx,cy]=pos(x,1,z)
  ctx.save();ctx.translate(cx,cy);ctx.rotate(PI/4)
  ctx.lineWidth=1.25;ctx.strokeStyle='#121940';ctx.fillStyle='#a7ffff'
  ctx.fillRect(-3,-3,6,6);ctx.strokeRect(-3,-3,6,6);ctx.restore()
 }
 if(held?.p){
  const p=held.p
  ctx.beginPath()
  for(let j=0;j<=48;j++){
   const a=j*PI/24,r=deck[state.hands[0][pick]][4]
   ctx.lineTo(...pos(p.x+r*Math.cos(a),1,p.z+r*Math.sin(a)))
  }
  ctx.fillStyle=valid(p)?'#7cfaff44':'#ff4e665e';ctx.fill();ctx.stroke()
 }
 ctx.restore()
}
const vignette=()=> {
 const haze=ctx.createLinearGradient(0,0,width,0)
 for(const [n,a] of [[0,.68],[.14,.47],[.34,0],[.66,0],[.9,.49],[1,.63]])haze.addColorStop(n,'rgba(7,6,39,'+(a*(showcase?1:.28))+')')
 ctx.fillStyle=haze;ctx.fillRect(0,0,width,height)
 const v=ctx.createLinearGradient(0,0,0,height)
 v.addColorStop(0,'#05162985');v.addColorStop(.14,'#06152a00')
 v.addColorStop(.78,'#06152a00');v.addColorStop(1,'#041125c9')
 ctx.fillStyle=v;ctx.fillRect(0,0,width,height)
}
function render(ms){
 const dt=Math.min(.23,(ms-previous)/1000);previous=ms
 if(gallery.open){music();showModel(ms);requestAnimationFrame(render);return}
 if(mode==='lobby'){music();requestAnimationFrame(render);return}
 if(!paused){
  clock+=dt
  if(started&&kind!==3){
   acc+=dt
   while(!paused&&acc>=1/30){acc-=1/30;tick()}
  }
 }
 music();updateUI();animateWorld(clock,state)
 ctx.clearRect(0,0,width,height)
 if(!paused){
  shake*=Math.exp(-dt*16)
  flashes.intensity*=Math.exp(-dt*12)
 }
 freeze=Math.max(0,freeze-dt)
 updateActors(paused?0:dt)
 effects();damageLabels()
 const displacement=shake>.1?'translate('+Math.sin(clock*81)*shake+'px,'+Math.cos(clock*103)*shake+'px)':''
 world.style.transform=ui.style.transform=displacement
 renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);renderer.clear()
 renderer.render(scene,cam)
 vignette();placement()
 if(showcase){
  const x=width*.13,y=stageY-stageSize*.48
  const mask=ctx.createRadialGradient(x,y,stageSize*.33,x,y,stageSize*.58)
  mask.addColorStop(0,'rgba(0,0,0,.95)');mask.addColorStop(1,'rgba(0,0,0,0)')
  ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle=mask
  ctx.fillRect(x-stageSize,y-stageSize,stageSize*2,stageSize*2);ctx.restore()
  const m=subjects[focus]
  const onField=state.units.find(a=>a.t===0&&a.i===focus)
  stage.rotation.y=clock*.12
  m.heading=0
  if(onField){
   animateHero(m,onField,onField.pose<2&&clock-unitPool.get(onField.id).moved<.09?onField.walk:null)
  }else m.pose(clock,null)
  renderer.setViewport(width*.13-stageSize/2,height-stageY,stageSize,stageSize)
  renderer.clearDepth();renderer.render(portrait,portraitCam)
 }
 requestAnimationFrame(render)
}
const chooser=options({stage:animateWorld.change,play(next,replay,remote,name,profile){
 if(next!==3||mode==='lobby'){
  kind=next;film=replay;enemy=name;rating=null
  $('lobby').hidden=true;$('battleUI').hidden=false
  zoom=prefs.angle;start();layout()
  animateWorld.change(replay?.map??prefs.map).catch(()=>message('전장 배경을 불러오지 못했습니다'))
 }
 if(remote){
  prior.clear();state=remote;totals=state.totals;rating=profile
  for(const b of state.numbers)number(b.x,b.y,b.n,b.id)
  events()
  if(state.result!==null)end()
 }
}})
const lobby=setupLobby({icons,openBook,configure:chooser.label,play:chooser.begin})
$('exitBattle').addEventListener('click',()=>{
 if(kind===3)Online.leave()
 if(kind===0&&started&&state.result===null)saveFilm({...film,frames:state.frame})
})
layout()
$('loading').hidden=true
requestAnimationFrame(render)
