'use strict'
const {deck,skills}=Rune,levels=['쉬움','보통','어려움'],local=location.protocol==='file:'
function read(key,alt){try{return JSON.parse(localStorage.getItem('rb2'+key))??alt}catch{return alt}}
function save(key,v){try{localStorage.setItem('rb2'+key,JSON.stringify(v))}catch{}}
const prefs=read('prefs',{sound:true,music:true,level:1,quality:1,order:Rune.defaultOrder.slice(),wins:0,games:0,xp:[]})
// Only migrate the old starter list once. Never rewrite saved replay orders.
if(!Rune.validOrder(prefs.order)||(!prefs.rosterVersion&&prefs.order.join() === '3,1,0,2,4,6,5,7'))
 prefs.order=Rune.defaultOrder.slice()
prefs.xp=deck.map((_,i)=>prefs.xp?.[i]??0)
prefs.rosterVersion=2
save('prefs',prefs)
let historyLog=read('log',[]),mode='home',now=0,buttons=[],pick=-1,drag,hero=8,swap=-1,toast='',until=0
let state,me=0,remote=false,replay=false,record,queue=[],eventId=0,acc=0,previous=0,speed=1,paused=false,shake=0
const X=x=>me?420-x:x,Y=y=>me?694-y:y
const navy='#172940',light='#aad4f5',violet='#b051f6'
function note(s){toast=s;until=now+2}
let heldImpact=false,freezeUntil=0,entered=0,press,pickedAt=0
function go(m){if(m==='deck')hero=8;freezeUntil=0;entered=now;mode=m;fitGame();buttons=[];drag=null;pick=-1;swap=-1;until=0;paused=false;acc=0;lastPaint=0}
function home(){if(remote)Online.leave();remote=false;go('home')}
function hit(x,y,w,h,fn){buttons.push({x,y,w,h,fn})}
// Expand small targets in CSS pixels. In a shared margin prefer the closest.
function controlAt(x,y){
 const radius=22*(wide?960:420)/canvas.getBoundingClientRect().width
 let nearest,best=Infinity
 for(const b of buttons){
 const dx=Math.abs(x-b.x-b.w/2),dy=Math.abs(y-b.y-b.h/2)
 if(dx<=b.w/2&&dy<=b.h/2)return b
 if(dx>Math.max(radius,b.w/2)||dy>Math.max(radius,b.h/2))continue
 const distance=dx*dx+dy*dy
 if(distance<best){nearest=b;best=distance}
 }
 return nearest
}
// Metal-edged controls, with a shared light direction and carved lower lip.
function metal(x,y,w,h,top,bottom,edge='#769bc9',r=10){
 box(x-1,y+1,w+2,h+3,r+1,'#040e21','#05132a',2)
 box(x,y,w,h,r,grad(y,h,'#fff4d7',edge,edge), '#0b1831',1)
 box(x+2,y+2,w-4,h-4,r-2,grad(y,h,top,bottom))
 box(x+6,y+3,w-12,1.5,1,'#ffffff69')
 box(x+5,y+h-6,w-10,3,1,'#07122942')
}
function btn(x,y,w,h,label,fn,type=0,size=16){
 const bump=press&&press.mode===mode&&press.x===x&&press.y===y?(press.down?1:Math.max(0,1-(now-press.time)*5)):0
 c.save()
 if(bump)c.translate(0,press.down?3:3*bump*Math.cos(PI*1.7*(1-bump)))

 const colors=[['#466991','#1b3259','#5e88b0'],['#ffe66d','#ff8715','#ffbd32'],['#37cef5','#1061c7','#59c3fa'],['#ff7787','#ae2651','#fa8197']]
 metal(x,y,w,h,...colors[type])
 if(type===1||type===2)box(x+4,y+3,w-8,h*.42,6,'#ffffff20')
 txt(label,x+w/2,y+h/2+1,size,type===1?'#48240d':white,type===1?0:3)
 end();hit(x,y,w,h,fn)
}
function weave(y,h){
 rect(0,y,420,h,grad(y,h,'#234879','#0c1b38'))
 c.save();c.beginPath();c.rect(0,y,420,h);c.clip()
 for(let i=0;i<h+40;i+=40)for(let x=0;x<=420;x+=40)
 poly([x,y+i-20,x+20,y+i,x,y+i+20,x-20,y+i],'#09163126','#a1e0ff09')
 end()
}
function rule(y){
 rect(0,y,420,5,grad(y,5,'#ffe194','#b27738','#351e22'))
}
function header(title,back=home){
 weave(0,820);rect(0,0,420,68,grad(0,65,'#29446b','#0b1834'));rule(66)
 btn(14,11,46,44,'‹',back,0,29);txt(title,210,34,22,white,4)
 gem(94,34,.54);gem(326,34,.54)
}
function orb(x,y,r,v){
 oval(x,y+1,r+1,r+1,'#130f36')
 oval(x,y,r,r,grad(y-r,r*2,'#fff5fe','#e387ff','#7a31c6'))
 oval(x,y,r-2,r-2,grad(y-r,r*2,'#ed9eff','#bf32e8','#6e19ae'))
 oval(x-r*.27,y-r*.56,r*.34,r*.13,'#ffffff96')
 txt(v,x,y+1,Math.round(r*1.16),white,3)
}
function card(i,x,y,w,h,sel=false,dim=false){
 const tiny=w<56,col=sel?gold:tones[i]
 if(sel){c.save();c.shadowColor='#ffca38';c.shadowBlur=17;box(x-2,y-2,w+4,h+4,11,gold);end()}
 box(x-1,y,w+2,h+3,10,'#071022','#06122b',2)
 box(x,y,w,h,9,grad(y,h,'#fffbe8',col,'#384266',col))
 c.save();c.beginPath();c.roundRect(x+3,y+3,w-6,h-6,6);c.clip()
 portrait(i,x+3,y+3,w-6,h-13)
 rect(x+2,y+h*.53,w-4,h*.47,grad(y+h*.53,h*.47,'#09142700','#070e27','#090f26'))
 rect(x+3,y+h-4,w-6,1,col)
 txt(deck[i][0],x+w/2,y+h-(tiny?10:14),tiny?11:15,white,3)
 end()
 orb(x+8,y+7,tiny?10:13,deck[i][1])
 if(dim)box(x,y,w,h,9,'#07102499')
}
function battleRules(){return !replay?Rune:!record.rules?Rune.legacy:record.rules===9?Rune.v9:record.rules===10?Rune.v10:Rune}
function start(log){
 remote=false;replay=!!log;speed=1;me=0;queue=[];eventId=0
 record=log||{rules:11,seed:Math.floor(Math.random()*4294967295),level:prefs.level,order:prefs.order.slice(),moves:[],date:new Date().toLocaleDateString('ko-KR')}
 state=battleRules().create(record.seed,record.level,[record.order]);go('battle');remember();cursor=0
}
function match(){
 remote=true;replay=false;speed=1;eventId=0;go('waiting')
 Online.join(prefs.order,(s,t)=>{
 if(mode==='waiting'){state=null;go('battle')}
 receive(s)
 me=t;state=s;events()
 },err=>{home();note(err)})
}
function events(){
 for(let f of state.fx)if(f.id>eventId){
 eventId=f.id;playFx(f)
 if(f.special||f.kind==='death')shake=.14
 // Hold only the rendered impact, never slow the simulation or the server.
 if(f.kind==='impact'&&f.special&&prefs.quality)freezeUntil=now+.046
 }
 if(state.result===null)return
 go('end')
 if(!replay){
 prefs.games++;if(state.result===me)prefs.wins++
 if(!remote){
 record.result=state.result;record.duration=state.frame
 for(let move of record.moves)prefs.xp[move.i]++
 historyLog.unshift(record);historyLog.length=Math.min(8,historyLog.length);save('log',historyLog)}
 save('prefs',prefs)}
 const win=state.result===me
 cue(state.result===2?'draw':win?'win':'loss')
}
let cursor=0,lastPaint=0
function update(dt){
 if(mode!=='battle'||paused||remote)return
 acc+=dt*speed
 while(acc>=1/30&&mode==='battle'){
 acc-=1/30
 if(replay)while(record.moves[cursor]?.frame===state.frame)queue.push(record.moves[cursor++])
 remember(state);battleRules().step(state,queue);queue.length=0;events()
 }
}
function emblem(kind,x,y,s=1){
 const a=images.badges,d=a.width/3,n=46*s
 c.drawImage(a,(kind%3)*d,Math.floor(kind/3)*d,d,d,x-n/2,y-n/2,n,n)
}
function lobby(){
 weave(388,432)
 const bob=prefs.quality?Math.sin(now*1.45)*2:0
 c.drawImage(images.cover,0,59+bob,420,420)
 rect(0,345,420,136,grad(345,136,'#10234900','#0f2a56ac','#142f59'))
 // Sunlight on falling water.
 if(prefs.quality)for(let j=0;j<18;j++){
 const t=(j*.278+now*.56)%1
 c.globalAlpha=.55*Math.sin(t*PI)
 oval(190+j*47%40,321+t*76+bob,1,2+t*2,'#f6fff3')
 }
 c.globalAlpha=1
 rect(0,0,420,64,grad(0,64,'#27436e','#0a1832'));rule(61)
 metal(13,8,44,44,'#172949','#172949',gold,8);portrait(prefs.order[0],17,12,36)
 txt('푸른 원정대',70,21,16,white,3,'left')
 txt('전적  '+prefs.games+'전  '+prefs.wins+'승',70,43,12,light,0,'left')
 box(224,15,121,31,14,'#071833','#426593');emblem(4,241,30,.81)
 txt('승점  '+(prefs.wins*10),296,31,16,gold,2)
 emblem(5,385,30,.95);hit(359,5,54,52,()=>go('settings'))
 for(let j=0;j<14;j++)spark((j*179+8*Math.sin(now+j))%420,408-(j*31+now*14)%300,1+2*Math.abs(Math.sin(now*2+j)),gold)
 txt('룬브릿지',210,111,48,'#4f2f30',11)
 txt('룬브릿지',210,106,48,grad(83,45,'#fffed4','#ffdf63','#f99135'),7)
 poly([112,135,308,135,298,145,308,156,112,156,122,145],'#102753',gold,1.5)
 txt('R U N E   B R I D G E',210,146,12,white,2)
 for(let j=0;j<4;j++){
 const t=j-1.5
 at(210+t*84,450+t*t*6,1,t*.092)
 card(prefs.order[j],-38,-46,76,92);end()
 }
 hit(26,392,368,122,()=>go('deck'))
 box(97,514,226,27,13,'#081733dc','#48658c')
 txt('시작 카드',155,528,14,white,2)
 rect(201,520,1,15,'#526997')
 prop(8,222,527,15,18)
 txt('평균  '+(prefs.order.reduce((n,i)=>n+deck[i][1],0)/8).toFixed(1),267,528,14,'#f8c2ff',2)
 for(let x of [84,336])gem(x,528,.48)
 txt('AI 난이도',63,567,14,white,2)
 levels.forEach((v,i)=>btn(115+i*96,547,88,40,v,()=>{prefs.level=i;save('prefs',prefs)},prefs.level===i?2:0,15))
 btn(24,606,372,66,'전투 시작',()=>start(),1,26)
 emblem(1,103,638,1.18);spark(322,640,7,white);spark(337,628,4,white)
 if(!local)btn(61,688,298,45,'실시간  1 대 1  매칭',match,2,17)
 else btn(61,688,298,45,'영웅 도감',()=>go('deck'),2,17)
 rect(0,752,420,68,grad(752,68,'#29456e','#0b162d'));rule(749)
 ;['덱 편집','전투','전투 기록','게임 방법'].forEach((v,j)=>{
 const x=52.5+j*105
 if(j===1)metal(x-51,744,102,75,'#257abb','#153971',gold)
 if(j===3)rect(315,760,1,49,'#59789b')
 emblem(j,x,772,j===1?1.14:.98);txt(v,x,806,15,j===1?gold:white,3)
 hit(j*105,750,105,70,[()=>go('deck'),()=>start(),()=>go('log'),()=>go('guide')][j])
 })
}
let viewDir=0,motionIndex=0,motionStart=0
const previews=['auto','idle','walk','run','spawn','attack','skill','hit','stun','death','victory']
const previewNames=['자동','대기','걷기','달리기','소환','공격','스킬','피격','기절','퇴장','승리']
function collection(){
 header('원정대 편성')
 const slot=prefs.order.indexOf(8)
 if(slot===0)txt('무라딘 편성 중',343,34,14,'#8de4ff',2)
 else btn(290,11,122,44,'무라딘 첫 칸에',()=>{
  // Exchange cards only on an explicit tap, keeping custom order and XP.
  if(slot>0)prefs.order[slot]=prefs.order[0]
  prefs.order[0]=8
  hero=8;swap=-1;motionStart=now
  save('prefs',prefs)
 },1,15)
 const i=hero,d=deck[i]
 slab(16,86,388,279,navy)
 c.save();rect(19,89,382,135,ink);c.beginPath();c.rect(19,89,382,135);c.clip()
 c.drawImage(images.meadow,0,115,images.meadow.width,388,19,89,382,135)
 rect(19,89,382,135,grad(89,135,'#03122577','#14393622','#05172ebb'))
 oval(212,211,41,8,'#12384977')
 let action=previewNames[motionIndex]
 if(motionIndex){
 const period=[4,1.6,1,.65,1.1,.9,1.5,.75,1,1.4,1.3][motionIndex]
 drawRig(i,210,214,101,viewDir,previews[motionIndex],((now-motionStart)/period)%1,2)
 }else{
 const pose=demoHero(i,viewDir,210,214,101,now)
 action=['이동','이동','공격 준비','공격','스킬 충전','스킬 발동'][pose]
 }
 end()
 hit(98,89,224,133,()=>{motionIndex=(motionIndex+1)%previews.length;motionStart=now})
 {
 btn(26,134,46,46,'‹',()=>viewDir=(viewDir+7)%8,0,23)
 btn(348,134,46,46,'›',()=>viewDir=(viewDir+1)%8,0,23)
 txt(['정면','우전방','오른쪽','우후방','후면','좌후방','왼쪽','좌전방'][viewDir],345,109,13,gold,3)
 }
 txt(action,74,109,15,white,4)
 txt('영웅 터치로 동작 변경',105,206,12,white,3)
 txt(d[0],32,245,19,tones[i],2,'left')
 txt(d[7],122,245,13,white,1,'left')
 txt('숙련 '+Math.floor(Math.sqrt(prefs.xp[i])),386,245,12,light,1,'right')
 // Display the same 30 Hz rounding as the simulation's attack clock.
 const stats=[['체력',d[2]],['공격',d[3]],['사거리',d[4]],['이동 속도',d[5]],['공격 간격',(Math.round(d[6]*30)/30).toFixed(2)+'초']]
 box(26,261,368,48,7,'#09192e')
 stats.forEach(([label,value],j)=>{
   const x=63+j*73.5
   if(j)rect(x-37,269,1,32,'#30445b')
   txt(label,x,275,12,light,1)
   txt(value,x,295,16,white,2)
 })
 txt(skills[i][0]+'   ·   '+skills[i][1],210,325,14,gold,1)
 txt('세 번째 공격  ·  '+Rune.heroicText(i),210,347,12,white,1)
 txt('시작 카드',210,394,16,gold)
 const roster=[...prefs.order,...deck.map((_,id)=>id).filter(id=>!prefs.order.includes(id))]
 function select(slot){
  hero=roster[slot];motionStart=now
  if(swap<0){swap=slot;return}
  if(slot>=8&&swap>=8){swap=slot;return}
  ;[roster[swap],roster[slot]]=[roster[slot],roster[swap]]
  prefs.order=roster.slice(0,8)
  swap=-1;save('prefs',prefs)
 }
 prefs.order.forEach((v,p)=>{
 const x=22+p%4*96,y=415+Math.floor(p/4)*134
 card(v,x,y,86,96,swap===p||(v===8&&hero===8&&swap<0))
 hit(x,y,86,96,()=>select(p))})
 txt('대기 카드',210,530,15,light)
 txt(swap<0?'덱 밖 영웅   ·   교체할 두 카드를 선택하세요':'교체할 카드를 선택하세요',210,656,13,light,2)
 roster.slice(8).forEach((id,j)=>{
   const x=33+96*j
   card(id,x,670,64,70,swap===8+j||(swap<0&&hero===id))
   hit(x-11,663,86,80,()=>select(8+j))
 })
 btn(54,753,312,49,'편성 완료',home,1)
}
function menu(){
 if(mode==='deck')return collection()
 if(mode==='settings'){
 header('설정')
 ;[['sound','전체 소리'],['music','배경 음악'],['vibrate','진동'],['quality','화면 품질']].forEach(([k,t],j)=>{
 let y=110+84*j;txt(t,86,y+24,17);btn(187,y,192,48,k==='quality'?(prefs[k]?'고화질':'절전'):(prefs[k]?'켜짐':'꺼짐'),()=>{prefs[k]=+!prefs[k];save('prefs',prefs)},prefs[k]?2:0)})
 txt('캐릭터',86,548,17)
 btn(187,524,192,48,prefs.classic?'입체 모형':'실사 픽셀',()=>{prefs.classic=!prefs.classic;save('prefs',prefs)},2)
 txt('승리할 때마다 승점 10점을 얻습니다.',210,624,15,gold)
 txt('절전 모드는 화면 표시를 초당 30회로 제한합니다.',210,474,13,light)
 }else if(mode==='log'){
 header('최근 AI 대전')
 if(!historyLog.length)txt('AI 대전을 마치면 여기에 기록됩니다.',210,365,16)
 historyLog.forEach((l,j)=>{let y=92+j*87
 slab(15,y,390,69,navy);txt(['승리','패배','무승부'][l.result],62,y+36,17,l.result===0?gold:white)
 txt(l.date,173,y+23,14);txt(levels[l.level]+'   ·   '+Math.ceil(l.duration/30)+'초',173,y+47,13,light)
 btn(272,y+12,119,45,'다시 보기',()=>start(l),2,14)})
 }else if(mode==='waiting'){
 weave(0,820);emblem(1,210,280,2)
 txt('상대를 찾고 있습니다' + '.'.repeat(Math.floor(now*3)%4),210,367,20)
 txt('같은 서버에 접속한 두 플레이어를 연결합니다.',210,411,14,light)
 btn(105,476,210,49,'매칭 취소',home)
 }else{
 header('플레이 방법')
 ;[['01   카드 소환','카드를 눌러 밝은 아군 진영에 놓으세요.','같은 카드를 다시 누르면 선택이 취소됩니다.','보라색 숫자만큼 에너지를 사용합니다.'],['02   다리 점령','황금 룬에 먼저 닿으면 에너지 2를 얻습니다.','룬은 25초마다 다시 나타납니다.'],['03   영웅 스킬','세 번째 공격마다 고유 스킬이 발동합니다.','덱 편집에서 공격 동작과 능력을 확인하세요.'],['04   승리 조건','적 본진을 파괴하세요. 마지막 45초에는 충전이','두 배 빨라집니다. 시간 종료 시 타워 수, 남은','체력 합 순으로 승자가 정해집니다.']].forEach(([a,...lines],j)=>{
 let y=92+154*j;slab(20,y,380,138,navy);txt(a,210,y+28,18,gold);lines.forEach((l,k)=>txt(l,210,y+63+k*24,14))})
 btn(44,729,332,57,'AI 대전 시작',()=>start(),1,19)}
}
// Keep all four touch targets fixed while the selected portrait rises.
function loadout(hand,e){
 const selected=pick>=0
 c.drawImage(images.oak,0,603,420,144)
 rect(0,603,420,144,grad(603,144,'#102945e3','#0a1936ee','#040d22f5'))
 rule(603)
 box(7,616,66,89,10,'#061329ce','#506687')
 txt('다음',40,630,13,light,2)
 card(hand[4],16,645,47,55)
 for(let j=0;j<4;j++){
   const i=hand[j],x=89+81*j,up=pick===j,cost=deck[i][1]
   const y=617-(up?10*ease((now-pickedAt)/.12):0)
   card(i,x,y,71,85,up,e<cost)
   if(e<cost){
     box(x+3,y+80,65,3,1,'#182042')
     if(e>0)box(x+3,y+80,65*e/cost,3,1,'#eda3ff')
   }
 }
 const spend=selected?deck[hand[pick]][1]:0
 box(67,715,342,23,8,'#030920','#536895')
 for(let j=0;j<10;j++){
   const x=72+33.4*j
   box(x,719,32,15,3,'#263251')
   if(e>j)box(x,719,32*Math.min(1,e-j),15,3,grad(719,15,'#ffd7ff','#ed61ff','#9e23d5'))
   if(spend&&e>j&&e-spend<j+1){
     const lo=Math.max(0,e-spend-j),hi=Math.min(1,e-j)
     box(x+lo*32,719,(hi-lo)*32,15,2,'#470d6388')
   }
 }
 prop(8,16,725,24,29)
 txt(Math.floor(e),36,726,18,white,3)
 txt('/10',56,728,11,light,2)
 if(selected||!state.frame&&!remote&&!replay){
   box(67,574,286,25,12,'#071935ea',selected?gold:'#85caff')
   txt(selected?deck[hand[pick]][0]+'   ·   '+deck[hand[pick]][7]:'카드를 골라 아군 진영에 놓으세요',210,587,13,white,2)
 }
}
function battle(){
 c.save();c.translate(0,-32);field();end()
 const s=state,e=s.energy[me],hand=s.hands[me],n=Math.ceil(s.time)
 const count=t=>s.towers.filter(a=>a.t===t&&a.hp).length
 rect(0,0,147,61,grad(0,61,'#031129e8','#07132900'))
 metal(5,4,131,41,'#303554','#111b38','#ae7c75',9)
 prop(7,25,24,30,27)
 txt(remote?'상대 원정대':replay?'다시 보기':'잿불 군단',84,17,15,'#ffb4ae',2)
 txt(remote?'실시간 대전':'AI  '+levels[s.difficulty],84,33,12,white,2)
 metal(344,4,71,44,'#273556','#0a162c',n<=45?gold:'#8394b0',9)
 txt(n<=45?'충전 ×2':'남은 시간',380,15,11,n<=45?gold:light)
 txt(Math.floor(n/60)+':'+String(n%60).padStart(2,'0'),380,32,21,n<=45?gold:white,3)
 metal(298,4,39,40,'#374568','#142340','#8394b0',9)
 txt(remote?'기권':'Ⅱ',318,24,remote?14:17,white,2)
 hit(292,0,49,46,()=>{paused=true;pick=-1;drag=null})
 if(replay)btn(5,54,77,42,speed+'배속',()=>speed=speed===4?1:speed*2,0,15)
 box(383,263,40,106,13,'#07172bea','#bd9c58',1.5)
 for(const foe of [true,false]){
   const v=foe?280:333
   prop(foe?7:6,401,v,28,24)
   txt(3-count(foe?me:1-me),401,v+22,19,foe?'#ff8389':'#65daff',2)
 }
 rect(389,315,25,1,'#ceaf72')
 loadout(hand,e)
 if(n<=45&&n>=44&&!paused)txt('에너지 충전 두 배!',210,117,18,gold,3)
 if(drag?.moved&&pick>=0){
 const {x,y}=drag,i=hand[pick],shade=valid(x,y+32)?'#c3ffff':'#ff4949'
 oval(x,y,deck[i][4],deck[i][4],'#78ecff33',shade,2)
 for(const offset of i===0?[-12,12]:[0]){
 oval(x+offset,y,15,6,'#15254588',shade,2)
 drawRig(i,x+offset,y,troopHeight[i],4,'idle',now%1,0)
 }}
 if(paused||mode==='end'){
 rect(0,0,420,747,'#051128ae')
 resultPanel(s,count)
 }
}
function resultPanel(s,count){
 buttons=[];slab(28,236,364,339,grad(236,340,'#284868','#101b31'),gold)
 const done=mode==='end'
 if(done){
 const won=s.result===me,age=now-entered
 if(won&&prefs.quality)for(let k=0;k<53;k++){
 const py=(k*137+age*(103+k%5*23))%980-130
 at(k*79%420+Math.sin(k+age*3)*17,py,1,age*4+k)
 rect(-2,-5,4,10,[gold,white,'#28cbff','#f56e71'][k%4]);end()
 }
 halo(210,220,107,won?'#f5ba37':'#64aadb')
 // Multiplayer snapshots intentionally omit the rival's hand.
 const champion=s.units.reduce((best,u)=>u.t===s.result&&(!best||u.hits>best.hits)?u:best,null)
 const featured=champion?.i??(s.result===1-me?4:s.hands[me][0])
 drawRig(featured,210,254,113,0,won?'victory':'idle',age%1,s.result===1-me?1:0)
 }
 txt(done?['승리!','패배','무승부'][s.result===2?2:+(s.result!==me)]:remote?'기권할까요?':'일시정지',210,296,29,gold,4)
 if(done){
   const elapsed=Math.floor(s.frame/30)
   const reason=s.forfeit?'상대 이탈':s.time?'본진 파괴':'시간 종료'
   txt(reason+'   ·   '+Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0'),210,325,14,light,2)
   for(const enemy of [false,true]){
     const x=enemy?284:136,t=enemy?1-me:me
     box(x-65,341,130,39,10,'#08172ac9',enemy?'#c67678':'#599dce')
     prop(enemy?7:6,x-44,360,24,23)
     txt(enemy?'상대 타워':'아군 타워',x,361,14,white,2)
     txt(count(t),x+46,361,20,enemy?'#ff9397':'#6be6ff',2)
   }
 }else txt(remote?'전투는 계속 진행됩니다':'룬브릿지',210,352,16)
 btn(70,399,280,56,done?(remote?'다시 매칭':replay?'다시 보기':'다시 대전'):'계속하기',()=>{if(!done)paused=false;else if(remote)match();else start(replay?record:null)},1,19)
 btn(70,477,280,51,remote&&!done?'기권하고 나가기':'로비로',home)
}
function valid(x,y){return x>=24&&x<=396&&y>=377&&y<=605}
function place(x,y){
 if(!valid(x,y)){cue('error');note('밝게 표시된 아군 진영에 배치하세요');return}
 const cmd={t:0,p:pick,x:Math.round(x),y:Math.round(y),frame:state.frame,i:state.hands[me][pick]}
 if(remote){if(!Online.play(pick,cmd.x,cmd.y))note('배치 요청 실패')}
 else if(!queue.length){queue.push(cmd);record.moves.push(cmd)}
 pick=-1;until=0
}
// Wide mode changes the projection and controls only. World coordinates are
// unchanged, so a phone can face a desktop in the same match.
let wide=false
function fitGame(){
 const w=innerWidth>innerHeight*1.18&&!new URLSearchParams(location.search).has('portrait')
 const compact=!w&&(mode==='battle'||mode==='end')
 if(w===wide&&canvas.height===(w?1080:compact?1494:1640))return
 canvas.classList.toggle('compact',compact)
 wide=w;drag=press=null;pick=-1;buttons=[]
 canvas.width=w?1920:840;canvas.height=w?1080:compact?1494:1640
 canvas.classList.toggle('wide',wide);c.scale(2,2)
}
addEventListener('resize',fitGame)
fitGame()
const wx=y=>480-(y-347)*1.7,wy=x=>245+(x-210)*1.08
function worldDrop(x,y){
 if(!wide)return place(x,y+32)
 place((y-245)/1.08+210,347-(x-480)/1.7)
}
function wideLobby(){
 rect(0,0,960,540,'#0e203b')
 c.drawImage(images.cover,0,-16,588,588)
 const shade=c.createLinearGradient(350,0,580,0)
 shade.addColorStop(0,'#0e203b00');shade.addColorStop(1,'#0e203b')
 rect(350,0,238,540,shade)
 rect(0,338,566,202,grad(338,202,'#071a3400','#071a34ca','#071a34'))
 at(559,0);weave(0,540);end()
 rect(558,0,3,540,grad(0,540,'#b5803f','#fff0a1','#83521c'))
 txt('룬브릿지',290,81,64,'#522628',14)
 txt('룬브릿지',290,74,64,grad(42,63,'#fffbd3','#ffe572','#fda42d'),9)
 txt('R U N E    B R I D G E',290,126,18,white,5)
 for(let j=0;j<4;j++){
 const id=prefs.order[j],x=112+j*114
 oval(x,466,38,9,'#001424bb')
 drawRig(id,x,466,j===0?151:133,0,'idle',(now*.5+j*.14)%1,2)
 txt(deck[id][0],x,495,20,white,4)
 }
 hit(40,311,490,215,()=>go('deck'))
 portrait(3,583,24,56);txt('푸른 원정대',654,42,22,white,3,'left')
 txt(prefs.games+'전  '+prefs.wins+'승',654,68,16,light,0,'left')
 emblem(4,801,51,.94);txt(prefs.wins*10,842,52,20,gold,2)
 emblem(5,918,51,1);hit(886,17,64,68,()=>go('settings'))
 txt('시작 카드',760,116,19,gold,3)
 prefs.order.slice(0,4).forEach((v,j)=>card(v,585+j*90,143,79,96))
 hit(576,132,365,117,()=>go('deck'))
 levels.forEach((v,i)=>btn(586+i*119,259,108,44,v,()=>{prefs.level=i;save('prefs',prefs)},prefs.level===i?2:0,17))
 btn(584,321,350,69,'AI 전투 시작',()=>start(),1,27)
 emblem(1,634,355,1.15)
 btn(585,407,349,49,local?'영웅 도감':'실시간 1 대 1 매칭',local?()=>go('deck'):match,2,19)
 ;['덱 편집','전투 기록','게임 방법'].forEach((v,i)=>{
 const x=580+i*121
 emblem([0,2,3][i],x+19,500,.83);txt(v,x+72,501,16,white,2)
 hit(x,470,114,62,()=>go(['deck','log','guide'][i]))
 })
}
function wideField(){
 const s=state,k=remote?(packetSpan?clamp01((now-packetAt)/packetSpan):1):clamp01(acc*30),clock=(s.frame+k)/30
 const fx=x=>wy(X(x)),fy=y=>wx(Y(y))
 c.save();c.translate(480,245);c.scale(1.7,1.08);c.rotate(PI/2);c.translate(-210,-347)
 arenaFloor(paused?clock:now)
 if(pick>=0){
 rect(0,62,420,315,'#480d2870')
 rect(24,377,372,228,'#58eaff35')
 c.strokeStyle=white;c.lineWidth=1.5;c.setLineDash([6,5]);c.lineDashOffset=-now*17
 c.strokeRect(24,377,372,228)
 }
 end()
 const list=s.towers.concat(s.units.map(u=>position(u,k))).sort((a,b)=>fx(a.x)-fx(b.x))
 const labels=[]
 for(const a of list){
 const x=fy(a.y),y=fx(a.x),foe=a.t!==me,color=foe?'#ff494f':'#33bbff'
 const h=a.tower?(a.big?79:70):troopHeight[a.i]*1.24
 if(a.tower){
 c.save()
 if(s.units.some(b=>Math.abs(fy(b.y)-x)<(a.big?44:28)&&fx(b.x)<y&&fx(b.x)>y-h*.69))c.globalAlpha=.74
 tower(a,x,y,foe,clock);end()
 }else{
 oval(x,y,20,7,'#11102e82',color,2)
 character(a,x,y,h,(a.facing+me*2)%4,clock,remote?k*packetSpan*30:k)
 if(a.stun>0)spark(x,y-h,7,gold)
 if(a.root>0)oval(x,y,24,8,'#87efffaa',white,2)
 if(a.slow>0)oval(x,y-2,18,7,null,'#a7f4ff',2)
 }
 if(a.hit>0)spark(x,y-17,a.hit*58,white)
 if(a.hp)labels.push({a,x,y,h,color})
 }
 for(const {a,x,y,h,color} of labels){
 const w=a.tower?76:34,b=a.tower?14:5
 let v=y-h-8
 if(v<61&&x>238&&x<722)v=y+16
 v=Math.max(10,v)
 box(x-w/2-2,v-2,w+4,b+4,4,ink)
 box(x-w/2,v,w*a.hp/a.max,b,2,color)
 rect(x-w/2,v,w*a.hp/a.max,2,'#ffffff73')
 if(a.tower)txt(a.hp,x,v+b/2,13,white,3)
 else for(let j=0;j<a.hits%3;j++)rect(x-16+17*j,v+7,15,2,gold)
 }
 for(const f of s.fx)fxArt({...f,x:f.y,y:f.x,u:f.v,v:f.u},fy,fx,k)
 skillFeed(s,true)
}
function wideBattle(){
 wideField()
 const s=state,hand=s.hands[me],e=s.energy[me],n=Math.ceil(s.time)
 const count=t=>s.towers.filter(a=>a.t===t&&a.hp).length
 rect(0,469,960,71,grad(469,71,'#152745','#071329'))
 for(const b of [0,1]){
 const x=b?534:278,col=b?'#f57272':'#5ed7ff'
 metal(x,6,148,49,'#213653','#0b192f',col)
 portrait(b?4:3,x+7,12,36)
 txt(b?(remote?'상대 원정대':'잿불 군단'):'푸른 원정대',x+90,21,15,white,2)
 txt('타워  '+count(b?1-me:me),x+90,41,15,col,2)
 }
 metal(432,4,96,53,'#273353','#0b152b',gold)
 txt(n<=45?'충전 ×2':'남은 시간',480,17,12,light)
 txt(Math.floor(n/60)+':'+String(n%60).padStart(2,'0'),480,39,24,gold,3)
 btn(885,12,59,47,remote?'기권':'Ⅱ',()=>{paused=true;pick=-1;drag=null},0,18)
 if(replay)btn(14,12,108,46,speed+'배속',()=>speed=speed===4?1:speed*2)
 metal(253,403,454,132,'#243f67','#0c1732','#b3925f')
 txt('다음',299,426,14,light,2);card(hand[4],274,444,50,63)
 hand.slice(0,4).forEach((i,j)=>card(i,345+j*89,408-(pick===j?12:0),76,92,pick===j,e<deck[i][1]))
 for(let j=0;j<10;j++){
 const x=368+j*32
 box(x,510,30,14,3,'#060c21')
 if(e>j)box(x,510,30*Math.min(1,e-j),14,3,grad(510,14,'#ffd3ff','#e765ff','#9127ca'))
 }
 orb(346,517,16,Math.floor(e))
 txt(replay?'리플레이':remote?'실시간 대전':'AI 대전  ·  '+levels[s.difficulty],120,504,19,white,2)
 txt(pick<0?'카드를 끌어 왼쪽에 배치':deck[hand[pick]][7],832,504,16,light,2)
 if(drag?.moved&&pick>=0){
 const {x,y}=drag,i=hand[pick],r=deck[i][4]
 oval(x,y,r*1.7,r*1.08,'#78ecff33',valid((y-245)/1.08+210,347-(x-480)/1.7)?white:red,2)
 for(const off of i===0?[-13,13]:[0])drawRig(i,x,y+off,62,2,'idle',now%1,0)
 }
 if(paused||mode==='end'){
 rect(0,0,960,540,'#001229a3')
 at(270,-140);resultPanel(s,count);end()
 }
}

function point(e){
 const r=canvas.getBoundingClientRect()
 let x=(e.clientX-r.left)*(wide?960:420)/r.width,y=(e.clientY-r.top)*(canvas.height/2)/r.height
 if(wide&&mode!=='home'){
 if(mode!=='battle'&&mode!=='end'){x=(x-523)/.65;y=(y-3.5)/.65}
 else if(paused||mode==='end'){x-=270;y+=140}
 }
 return {x,y}
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary)return
 unlock()
 let {x,y}=point(e)
 const b=controlAt(x,y)
 if(b){
 press={...b,time:now,mode,down:true}
 canvas.setPointerCapture(e.pointerId)
 return
 }
 if(mode!=='battle'||replay||paused)return
 if(wide?y>396&&y<506&&x>=339&&x<695:y>602&&y<713&&x>=84&&x<408){
 let p=wide?Math.floor((x-339)/89):Math.floor((x-84)/81)
 if(deck[state.hands[me][p]][1]>state.energy[me]){cue('error');note('에너지가 부족합니다');pick=-1;return}
 until=0;drag={x,y,cancel:pick===p};pick=p;canvas.setPointerCapture(e.pointerId);cue('pick');pickedAt=now
 }else if(pick>=0){if(y>(wide?468:573))pick=-1;else worldDrop(x,y)}
}
canvas.onpointermove=e=>{if(drag&&e.isPrimary){Object.assign(drag,point(e));if(drag.y<(wide?400:602)||wide&&drag.x<250)drag.moved=true}}
canvas.onpointerup=e=>{
 if(!e.isPrimary)return
 const {x,y}=point(e)
 if(press?.down){
 press.down=false;press.time=now
 const b=controlAt(x,y)
 if(press.mode===mode&&b&&b.x===press.x&&b.y===press.y){cue('tap');b.fn()}
 return
 }
 if(drag&&drag.moved&&y<(wide?469:602)&&pick>=0)worldDrop(x,y)
 else if(drag?.cancel&&!drag.moved)pick=-1
 drag=null
}
canvas.onpointercancel=()=>{drag=null;press=null;pick=-1}
document.addEventListener('visibilitychange',()=>{if(document.hidden)press=null;if(document.hidden&&mode==='battle'&&!remote){paused=true;drag=null}})
function draw(){
 buttons=[]
 if(wide){
 rect(0,0,960,540,'#0a172c')
 if(mode==='home')wideLobby()
 else if(mode==='battle'||mode==='end')wideBattle()
 else{
 c.drawImage(images.cover,0,0,540,540)
 rect(0,0,960,540,'#09182ead')
 const id=mode==='deck'?hero:3
 halo(292,264,219,tones[id])
 oval(292,426,117,18,'#07122499')
 demoHero(id,mode==='deck'?viewDir:0,292,426,312,now)
 txt(deck[id][0],292,471,30,white,5)
 at(523,3.5,.65);menu();end()
 }
 if(now<until){slab(310,338,340,42,ink,gold);txt(toast,480,359,16,white,2)}
 return
 }
 rect(0,0,420,820,'#0a172c')
 c.save()
 if(mode!=='battle'&&mode!=='end'&&entered&&now-entered<.16){
 let reveal=ease((now-entered)/.16)
 c.globalAlpha=.6+.4*reveal
 c.translate(0,10*(1-reveal))
 }
 if(mode==='home')lobby()
 else if(mode==='battle'||mode==='end')battle()
 else menu()
 end()
 if(now<until){
 slab(15,561,390,46,'#141f36',gold);txt(toast,210,585,13,white,2)}
}
function frame(ms){
 now=ms/1000;let dt=Math.min(.25,now-previous);previous=now
 if(state&&(state.frame||queue.length||replay))update(dt)
 music();shake=Math.max(0,shake-dt)
 if((mode!=='battle'||paused||drag||!heldImpact||now>=freezeUntil)&&ms-lastPaint>=(prefs.quality?(mode==='battle'||mode==='deck'?7:15):32)){draw();lastPaint=ms;heldImpact=now<freezeUntil}
 requestAnimationFrame(frame)
}
txt('룬브릿지  ·  불러오는 중',210,410,18)
ready.then(()=>{
 if(new URLSearchParams(location.search).get('deck')==='muradin'||location.pathname.endsWith('/Muradin.html'))go('deck')
 document.body.style.setProperty('--field','url('+images.cover.src+')')
 requestAnimationFrame(frame)
}).catch(()=>txt('파일을 확인한 뒤 다시 열어 주세요',210,460,16))
if(!local&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
