'use strict'
const {deck,skills}=Rune,levels=['쉬움','보통','어려움'],local=location.protocol==='file:'
function read(key,alt){try{return JSON.parse(localStorage.getItem('rb2'+key))??alt}catch{return alt}}
function save(key,v){try{localStorage.setItem('rb2'+key,JSON.stringify(v))}catch{}}
const prefs=read('prefs',{sound:true,music:true,level:1,quality:1,order:[3,1,0,2,4,6,5,7],wins:0,games:0,xp:Array(8).fill(0)})
let historyLog=read('log',[]),mode='home',now=0,buttons=[],pick=-1,drag,hero=0,swap=-1,toast='',until=0
let state,me=0,remote=false,replay=false,record,queue=[],eventId=0,acc=0,previous=0,speed=1,paused=false,shake=0
const X=x=>me?420-x:x,Y=y=>me?694-y:y
const navy='#172940',light='#aad4f5',violet='#b051f6'
function note(s){toast=s;until=now+2}
let heldImpact=false,freezeUntil=0,entered=0,press,pickedAt=0
function go(m){freezeUntil=0;entered=now;mode=m;buttons=[];drag=null;pick=-1;swap=-1;until=0;paused=false;acc=0;lastPaint=0}
function home(){if(remote)Online.leave();remote=false;go('home')}
function hit(x,y,w,h,fn){buttons.push({x,y,w,h,fn})}
// Expand small targets in CSS pixels. In a shared margin prefer the closest.
function controlAt(x,y){
 const radius=22*420/canvas.getBoundingClientRect().width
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
function start(log){
 remote=false;replay=!!log;speed=1;me=0;queue=[];eventId=0
 record=log||{seed:Math.floor(Math.random()*4294967295),level:prefs.level,order:prefs.order.slice(),moves:[],date:new Date().toLocaleDateString('ko-KR')}
 state=Rune.create(record.seed,record.level,[record.order]);go('battle');remember();cursor=0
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
 remember(state);Rune.step(state,queue);queue.length=0;events()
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
 metal(13,8,44,44,'#172949','#172949',gold,8);portrait(3,17,12,36)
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
 txt('시작 카드',210,529,15,'#cbe6ff',3)
 for(let x of [113,259])rect(x,528,48,1,'#8ec3f788')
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
 const i=hero,d=deck[i]
 slab(16,86,388,279,navy)
 c.save();rect(19,89,382,135,ink);c.beginPath();c.rect(19,89,382,135);c.clip()
 c.drawImage(images.grove,0,115,images.grove.width,388,19,89,382,135)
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
 btn(26,134,46,46,'‹',()=>viewDir=(viewDir+7)%8,0,23)
 btn(348,134,46,46,'›',()=>viewDir=(viewDir+1)%8,0,23)
 txt(['정면','우전방','오른쪽','우후방','후면','좌후방','왼쪽','좌전방'][viewDir],345,109,13,gold,3)
 txt(action,74,109,15,white,4)
 txt('영웅 터치로 동작 변경',105,206,12,white,3)
 txt(d[0],64,250,20,tones[i],3)
 txt('숙련도 '+Math.floor(Math.sqrt(prefs.xp[i]))+'   ·   체력 '+d[2]+'   공격 '+d[3]+'   사거리 '+d[4],247,251,12)
 txt(d[7],210,285,15);txt(skills[i].join('   ·   '),210,319,15,gold)
 txt('세 번째 공격에 자동 발동',210,344,12,light)
 txt('시작 카드',210,394,16,gold)
 prefs.order.forEach((v,p)=>{
 let x=22+p%4*96,y=418+Math.floor(p/4)*147
 card(v,x,y,86,104,swap===p)
 hit(x,y,86,104,()=>{hero=v;motionStart=now
 if(swap<0)swap=p
 else{let h=prefs.order;[h[swap],h[p]]=[h[p],h[swap]];swap=-1;save('prefs',prefs)}})})
 txt('대기 카드',210,545,15,light)
 txt(swap<0?'카드를 선택하면 동작과 능력을 볼 수 있어요':'자리를 바꿀 카드를 선택하세요',210,702,14)
 btn(54,741,312,51,'편성 완료',home,1)
}
function menu(){
 if(mode==='deck')return collection()
 if(mode==='settings'){
 header('설정')
 ;[['sound','전체 소리'],['music','배경 음악'],['vibrate','진동'],['quality','화면 품질']].forEach(([k,t],j)=>{
 let y=110+84*j;txt(t,86,y+24,17);btn(187,y,192,48,k==='quality'?(prefs[k]?'고화질':'절전'):(prefs[k]?'켜짐':'꺼짐'),()=>{prefs[k]=+!prefs[k];save('prefs',prefs)},prefs[k]?2:0)})
 txt('승리할 때마다 승점 10점을 얻습니다.',210,524,15,gold)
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
 ;[['01   카드 소환','카드를 눌러 아래 진영에 끌어 놓으세요.','보라색 숫자만큼 에너지를 사용합니다.'],['02   다리 점령','황금 룬에 먼저 닿으면 에너지 2를 얻습니다.','룬은 25초마다 다시 나타납니다.'],['03   영웅 스킬','세 번째 공격마다 고유 스킬이 발동합니다.','덱 편집에서 공격 동작과 능력을 확인하세요.'],['04   승리 조건','적 본진을 파괴하세요. 마지막 45초에는 충전이','두 배 빨라집니다. 시간 종료 시 타워 수, 남은','체력 합 순으로 승자가 정해집니다.']].forEach(([a,...lines],j)=>{
 let y=92+154*j;slab(20,y,380,138,navy);txt(a,210,y+28,18,gold);lines.forEach((l,k)=>txt(l,210,y+63+k*24,14))})
 btn(44,729,332,57,'AI 대전 시작',()=>start(),1,19)}
}
function battle(){
 field()
 let s=state,e=s.energy[me],hand=s.hands[me],n=Math.ceil(s.time)
 const count=t=>s.towers.filter(a=>a.t===t&&a.hp).length
 rect(0,0,420,62,grad(0,62,'#294671','#09142b'));rule(58)
 for(const enemy of [false,true]){
 const x=enemy?215:8,col=enemy?'#ff7678':'#68dfff'
 box(x,7,132,44,9,'#0b1934',enemy?'#a34c60':'#357fb5',1.5)
 const px=enemy?x+93:x+5
 portrait(enemy?4:3,px,12,34)
 const mid=enemy?x+47:x+86
 txt(enemy?(remote?'상대 원정대':'잿불 군단'):'푸른 원정대',mid,20,13,white,2)
 txt('타워  '+count(enemy?1-me:me),mid,39,14,col,2)
 }
 metal(143,5,69,47,'#193155','#081329',n<=45?gold:'#93aacc',8)
 txt(n<=45?'충전 ×2':'남은 시간',177,17,10,n<=45?gold:light)
 txt(Math.floor(n/60)+':'+String(n%60).padStart(2,'0'),177,36,21,n<=45?gold:white,3)
 if(n<=45&&prefs.quality){
 const pulse=.16+.08*Math.sin(6*now)
 rect(0,62,420,75,grad(62,75,'rgba(255,135,23,'+pulse+')','#ff760000'))
 }
 btn(358,7,53,44,remote?'기권':'Ⅱ',()=>{paused=true;pick=-1;drag=null},0,16)
 weave(625,195);rule(624)
 if(replay){txt('리플레이',76,650,15,gold);btn(293,631,110,37,speed+'배속',()=>speed=speed===4?1:speed*2,0,14)}
 else{
 txt(pick<0?(remote?'실시간 대전':'AI 대전  ·  '+levels[s.difficulty]):deck[hand[pick]][7],15,649,14,white,2,'left')
 txt(n<=45?'충전 ×2':'에너지  '+Math.floor(e)+' / 10',405,649,13,n<=45?gold:'#efc0ff',2,'right')}
 hand.slice(0,4).forEach((i,p)=>card(i,12+87*p,673-(p===pick?10*ease((now-pickedAt)/.11):0),77,96,p===pick,e<deck[i][1]))
 txt('다음',385,688,13,light,2);card(hand[4],361,706,48,62)
 box(23,782,384,25,11,'#080d23','#537aaa',1.5)
 for(let j=0;j<10;j++){
 let x=45+j*36,w=34*Math.min(1,e-j)
 box(x,786,34,17,3,'#202045')
 if(w>0){
 box(x,786,w,17,3,grad(786,17,'#ffe6ff','#ec69fd','#b12dec','#7425d1'))
 box(x,788,w,3,1,'#ffffff42')
 }}
 orb(25,794,18,Math.floor(e))
 if(n<=45&&n>=44&&!paused){slab(111,316,198,42,ink,gold);txt('에너지 충전 두 배!',210,338,20,gold,2)}
 if(!s.frame&&!remote&&!replay&&pick<0){slab(82,581,256,32,ink);txt('카드를 배치해 전투를 시작하세요',210,597,14)}
 if(drag?.moved&&pick>=0){
 let {x,y}=drag,i=hand[pick]
 oval(x,y,deck[i][4],deck[i][4],'#78ecff33',valid(x,y)?white:red,2)
 const shade=valid(x,y)?'#c3ffff':'#ff4949'
 for(const offset of i===0?[-12,12]:[0]){
 oval(x+offset,y,15,6,'#15254588',shade,2)
 drawRig(i,x+offset,y,troopHeight[i],4,'idle',now%1,0)
 }}
 if(paused||mode==='end'){
 buttons=[];rect(0,0,420,820,'#051128ae');slab(28,236,364,339,grad(236,340,'#284868','#101b31'),gold)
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
 txt(done?(s.forfeit?'상대 이탈':s.time?'본진 파괴':'시간 종료')+'   ·   '+count(me)+' 대 '+count(1-me):remote?'전투는 계속 진행됩니다':'룬브릿지',210,352,16)
 btn(70,399,280,56,done?(remote?'다시 매칭':replay?'다시 보기':'다시 대전'):'계속하기',()=>{if(!done)paused=false;else if(remote)match();else start(replay?record:null)},1,19)
 btn(70,477,280,51,remote&&!done?'기권하고 나가기':'로비로',home)
 }
}
function valid(x,y){return x>=24&&x<=396&&y>=377&&y<=605}
function place(x,y){
 if(!valid(x,y)){cue('error');note('표시된 아래 진영에 배치하세요');return}
 const cmd={t:0,p:pick,x:Math.round(x),y:Math.round(y),frame:state.frame,i:state.hands[me][pick]}
 if(remote){if(!Online.play(pick,cmd.x,cmd.y))note('배치 요청 실패')}
 else if(!queue.length){queue.push(cmd);record.moves.push(cmd)}
 pick=-1;until=0
}
function point(e){let r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*420/r.width,y:(e.clientY-r.top)*820/r.height}}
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
 if(y>664&&y<778&&x>=9&&x<357){
 let p=Math.floor((x-9)/87)
 if(deck[state.hands[me][p]][1]>state.energy[me]){cue('error');note('에너지가 부족합니다');pick=-1;return}
 until=0;pick=p;drag={x,y};canvas.setPointerCapture(e.pointerId);cue('pick');pickedAt=now
 }else if(pick>=0){if(y>605)pick=-1;else place(x,y)}
}
canvas.onpointermove=e=>{if(drag&&e.isPrimary){Object.assign(drag,point(e));if(drag.y<650)drag.moved=true}}
canvas.onpointerup=e=>{
 if(!e.isPrimary)return
 const {x,y}=point(e)
 if(press?.down){
 press.down=false;press.time=now
 const b=controlAt(x,y)
 if(press.mode===mode&&b&&b.x===press.x&&b.y===press.y){cue('tap');b.fn()}
 return
 }
 if(drag&&y<625&&pick>=0)place(x,y)
 drag=null
}
canvas.onpointercancel=()=>{drag=null;press=null;pick=-1}
document.addEventListener('visibilitychange',()=>{if(document.hidden)press=null;if(document.hidden&&mode==='battle'&&!remote){paused=true;drag=null}})
function draw(){
 buttons=[];rect(0,0,420,820,'#0a172c')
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
 document.body.style.setProperty('--field','url('+images.cover.src+')')
 requestAnimationFrame(frame)
}).catch(()=>txt('파일을 확인한 뒤 다시 열어 주세요',210,460,16))
if(!local&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
