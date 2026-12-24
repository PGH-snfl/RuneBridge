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
function go(m){mode=m;buttons=[];drag=null;pick=-1;swap=-1;until=0;paused=false;acc=0;lastPaint=0}
function home(){if(remote)Online.leave();remote=false;go('home')}
function hit(x,y,w,h,fn){buttons.push({x,y,w,h,fn})}
// Metal-edged controls, with a shared light direction and carved lower lip.
function metal(x,y,w,h,top,bottom,edge='#769bc9',r=10){
 box(x-1,y+1,w+2,h+3,r+1,'#040e21','#05132a',2)
 box(x,y,w,h,r,grad(y,h,'#fff4d7',edge,edge), '#0b1831',1)
 box(x+2,y+2,w-4,h-4,r-2,grad(y,h,top,bottom))
 box(x+6,y+3,w-12,1.5,1,'#ffffff69')
 box(x+5,y+h-6,w-10,3,1,'#07122942')
}
function btn(x,y,w,h,label,fn,type=0,size=16){
 const colors=[['#466991','#1b3259','#5e88b0'],['#ffe66d','#ff8715','#ffbd32'],['#37cef5','#1061c7','#59c3fa'],['#ff7787','#ae2651','#fa8197']]
 metal(x,y,w,h,...colors[type])
 if(type===1||type===2)box(x+4,y+3,w-8,h*.42,6,'#ffffff20')
 txt(label,x+w/2,y+h/2+1,size,type===1?'#48240d':white,type===1?0:3)
 hit(x,y,w,h,fn)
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
 if(f.special&&prefs.vibrate&&navigator.vibrate)navigator.vibrate(16)}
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
 ;(win?[392,494,587,784]:[392,330,262,196]).forEach((n,i)=>tone(n,.55,'triangle',.13,n,i*.14))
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
 at(x,y,s)
 const brass=grad(-16,32,'#fff9c7','#ffd263','#d57723')
 if(kind===0){
 for(const a of [-.28,.18]){
 at(a*12,0,1,a);box(-10,-14,20,28,3,brass,ink,2);box(-8,-12,16,24,2,'#2967a7');gem(0,0,.74);end()}
 }else if(kind===1){
 for(let d of [-1,1]){
 at(0,0,1,d*.77);poly([-4,6,-4,-13,0,-20,4,-13,4,6],white,ink,2)
 poly([0,-18,4,-12,4,6,0,6],'#77bce6');box(-2,7,4,11,1,'#e69434',ink,2);box(-9,5,18,4,2,brass,ink,1.5);end()}
 gem(0,4,.55)
 }else if(kind===2){
 oval(0,0,15,15,brass,ink,2);oval(0,0,11,11,'#123052')
 poly([0,-7,0,1,6,4],null,white,3)
 }else if(kind===3){
 for(let d of [-1,1]){c.save();c.scale(d,1);poly([0,-9,7,-13,17,-12,17,11,8,10,0,14],brass,ink,2);rect(4,-5,9,2,'#975126');rect(4,0,7,2,'#975126');end()}
 }else{
 poly([-16,-10,-8,-4,0,-16,8,-4,16,-10,12,9,-12,9],brass,ink,2);box(-12,9,24,4,1,brass,ink,1);gem(0,1,.48,'#4ecfff')
 }
 end()
}
function lobby(){
 weave(312,508)
 // A cached masked illustration keeps the pattern continuous behind the deck.
 if(!lobby.cover){
 const layer=document.createElement('canvas')
 layer.width=840;layer.height=962
 const ctx=layer.getContext('2d')
 ctx.scale(2,2);ctx.drawImage(images.cover,0,-44,420,525)
 ctx.globalCompositeOperation='destination-in';ctx.fillStyle=grad(314,165,'#fff','#ffffffb0','#ffffff00');ctx.fillRect(0,0,420,481)
 lobby.cover=layer
 }
 c.drawImage(lobby.cover,0,0,420,481)
 rect(0,0,420,64,grad(0,64,'#27436e','#0a1832'));rule(61)
 metal(13,8,44,44,'#172949','#172949',gold,8);portrait(3,17,12,36)
 txt('푸른 원정대',70,21,16,white,3,'left')
 txt('전적  '+prefs.games+'전  '+prefs.wins+'승',70,43,12,light,0,'left')
 box(224,15,121,31,14,'#071833','#426593');emblem(4,241,30,.81)
 txt('승률  '+(prefs.games?Math.round(100*prefs.wins/prefs.games)+'%':'—'),296,31,14,gold)
 btn(360,9,46,42,'⚙',()=>go('settings'),0,22)
 for(let j=0;j<14;j++)spark((j*179+8*Math.sin(now+j))%420,408-(j*31+now*14)%300,1+2*Math.abs(Math.sin(now*2+j)),gold)
 txt('룬브릿지',210,111,45,'#4f2f30',11)
 txt('룬브릿지',210,106,45,grad(83,45,'#fffed4','#ffdf63','#f99135'),7)
 poly([112,135,308,135,298,145,308,156,112,156,122,145],'#102753',gold,1.5)
 txt('R U N E   B R I D G E',210,146,12,white,2)
 for(let j=0;j<4;j++){
 const t=j-1.5
 at(210+t*84,450+t*t*6,1,t*.092)
 card(prefs.order[j],-38,-46,76,92);end()
 }
 hit(26,392,368,122,()=>go('deck'))
 txt('시작 카드',210,529,13,'#cbe6ff',3)
 for(let x of [113,259])rect(x,528,48,1,'#8ec3f788')
 txt('AI 난이도',63,567,14,white,2)
 levels.forEach((v,i)=>btn(115+i*96,547,88,40,v,()=>{prefs.level=i;save('prefs',prefs)},prefs.level===i?2:0,15))
 btn(24,606,372,66,'전투 시작',()=>start(),1,26)
 emblem(1,103,638,1.08);emblem(1,317,638,1.08)
 if(!local)btn(61,688,298,45,'실시간  1 대 1  매칭',match,2,17)
 else btn(61,688,298,45,'영웅 도감',()=>go('deck'),2,17)
 rect(0,752,420,68,grad(752,68,'#29456e','#0b162d'));rule(749)
 ;['덱 편집','전투','전투 기록','게임 방법'].forEach((v,j)=>{
 const x=52.5+j*105
 if(j===1)metal(x-51,744,102,75,'#257abb','#153971',gold)
 if(j===3)rect(315,760,1,49,'#59789b')
 emblem(j,x,774,j===1?1.14:.94);txt(v,x,804,14,j===1?gold:white,3)
 hit(j*105,750,105,70,[()=>go('deck'),()=>start(),()=>go('log'),()=>go('guide')][j])
 })
}
let viewDir=0
function collection(){
 header('원정대 편성')
 const i=hero,d=deck[i]
 slab(16,86,388,279,navy)
 c.save();rect(19,89,382,135,ink);c.beginPath();c.rect(19,89,382,135);c.clip()
 c.drawImage(images.grove,0,115,images.grove.width,388,19,89,382,135)
 rect(19,89,382,135,grad(89,135,'#03122577','#14393622','#05172ebb'))
 oval(212,211,41,8,'#12384977');let pose=demoHero(i,viewDir,210,215,114,now);end()
 btn(26,137,38,38,'‹',()=>viewDir=(viewDir+3)%4,0,23)
 btn(356,137,38,38,'›',()=>viewDir=(viewDir+1)%4,0,23)
 txt(['정면','오른쪽','후면','왼쪽'][viewDir],345,109,13,gold,3)
 txt(['이동','이동','공격 준비','공격','스킬 충전','스킬 발동'][pose],74,109,14,white,4)
 txt(d[0],64,250,20,tones[i],3)
 txt('숙련도 '+Math.floor(Math.sqrt(prefs.xp[i]))+'   ·   체력 '+d[2]+'   공격 '+d[3]+'   사거리 '+d[4],247,251,12)
 txt(d[7],210,285,15);txt(skills[i].join('   ·   '),210,319,15,gold)
 txt('세 번째 공격에 자동 발동',210,344,12,light)
 txt('시작 카드',210,394,16,gold)
 prefs.order.forEach((v,p)=>{
 let x=22+p%4*96,y=418+Math.floor(p/4)*147
 card(v,x,y,86,104,swap===p)
 hit(x,y,86,104,()=>{hero=v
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
 txt('절전 모드는 화면 표시를 초당 30회로 제한합니다.',210,474,13,light)
 }else if(mode==='log'){
 header('최근 AI 대전')
 if(!historyLog.length)txt('AI 대전을 마치면 여기에 기록됩니다.',210,365,16)
 historyLog.forEach((l,j)=>{let y=92+j*87
 slab(15,y,390,69,navy);txt(['승리','패배','무승부'][l.result],62,y+36,17,l.result===0?gold:white)
 txt(l.date,173,y+23,14);txt(levels[l.level]+'   ·   '+Math.ceil(l.duration/30)+'초',173,y+47,13,light)
 btn(272,y+13,119,43,'다시 보기',()=>start(l),2,14)})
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
function field(){
 const s=state
 const fraction=remote?(packetSpan?clamp01((now-packetAt)/packetSpan):1):clamp01(acc*30)
 const clock=(s.frame+fraction)/30
 at(0,0)
 if(shake>0&&prefs.quality)c.translate(Math.round(Math.sin(now*170)*shake*14),0)
 c.drawImage(images.grove,-2,62,424,570)
 if(prefs.quality)for(let j=0;j<26;j++){
 let x=18+(j*53+clock*16)%384
 if(Math.abs(x-97)>26&&Math.abs(x-323)>26)spark(x,335+j*13%25,1.6+Math.sin(clock*6+j),'#93fffe')}
 for(let j=0;j<2;j++)if(s.runes[me?1-j:j]){
 let x=[97,323][j];oval(x,354,9,4,'#42240866')
 gem(x,344+Math.sin(clock*4)*3,.98);spark(x-3,339+Math.sin(clock*4)*3,3,white)}
 if(pick>=0){
 rect(0,62,420,312,'#37102672');rect(24,377,372,228,'#55eaff27')
 c.strokeStyle='#c6ffff';c.lineWidth=2;c.setLineDash([7,4]);c.strokeRect(24,377,372,228);c.setLineDash([])}
 let all=s.towers.concat(s.units.map(u=>position(u,fraction))).sort((a,b)=>Y(a.y)-Y(b.y))
 for(const a of all){
 let x=X(a.x),y=Y(a.y),foe=a.t!==me,col=foe?'#ff5457':'#20c4ff'
 let size=[40,47,47,50,45,55,46,47][a.i]
 if(a.tower){
 const behind=s.units.some(u=>Math.abs(u.x-a.x)<(a.big?54:34)&&Y(u.y)<y&&Y(u.y)>y-69)
 c.globalAlpha=behind?.46:1
 tower(a,x,y,foe,clock)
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
 box(x-w/2-2,v-2,w+4,h+4,4,ink);box(x-w/2,v,w*a.hp/a.max,h,3,grad(v,h,col,foe?'#dd314f':'#187adc'))
 rect(x-w/2,v,w*a.hp/a.max,2,'#ffffff6a')
 if(a.tower)txt(a.hp,x,v+5,11,white,2.5)
 else for(let j=0;j<a.hits%3;j++)rect(x-14+j*14,v+6,12,2,gold)
 }
 for(let f of s.fx)fxArt(f,X,Y)
 end()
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
 btn(358,7,53,43,remote?'기권':'Ⅱ',()=>{paused=true;pick=-1;drag=null},0,16)
 weave(625,195);rule(624)
 if(replay){txt('리플레이',76,650,15,gold);btn(293,633,110,32,speed+'배속',()=>speed=speed===4?1:speed*2,0,14)}
 else{
 txt(pick<0?(remote?'실시간 대전':'AI 대전  ·  '+levels[s.difficulty]):deck[hand[pick]][7],15,649,14,white,2,'left')
 txt(n<=45?'충전 ×2':'에너지  '+Math.floor(e)+' / 10',405,649,13,n<=45?gold:'#efc0ff',2,'right')}
 hand.slice(0,4).forEach((i,p)=>card(i,12+87*p,673-(p===pick?9:0),77,96,p===pick,e<deck[i][1]))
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
 if(!s.frame&&!remote&&!replay&&pick<0){slab(82,581,256,32,ink);txt('카드를 배치해 전투를 시작하세요',210,597,14)}
 if(drag?.moved&&pick>=0){
 let {x,y}=drag,i=hand[pick]
 oval(x,y,deck[i][4],deck[i][4],'#78ecff33',valid(x,y)?white:red,2)
 sprite(i,0,x,y,57,2)}
 if(paused||mode==='end'){
 buttons=[];rect(0,0,420,820,'#051128ae');slab(28,236,364,339,grad(236,340,'#284868','#101b31'),gold)
 const done=mode==='end'
 txt(done?['승리!','패배','무승부'][s.result===2?2:+(s.result!==me)]:remote?'기권할까요?':'일시정지',210,296,29,gold,4)
 txt(done?(s.forfeit?'상대 이탈':s.time?'본진 파괴':'시간 종료')+'   ·   '+count(me)+' 대 '+count(1-me):remote?'전투는 계속 진행됩니다':'룬브릿지',210,352,16)
 btn(70,399,280,56,done?(remote?'다시 매칭':replay?'다시 보기':'다시 대전'):'계속하기',()=>{if(!done)paused=false;else if(remote)match();else start(replay?record:null)},1,19)
 btn(70,477,280,51,remote&&!done?'기권하고 나가기':'로비로',home)
 }
}
function valid(x,y){return x>=24&&x<=396&&y>=377&&y<=605}
function place(x,y){
 if(!valid(x,y)){note('표시된 아래 진영에 배치하세요');return}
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
 for(let b of buttons)if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){tone(650,.08);b.fn();return}
 if(mode!=='battle'||replay||paused)return
 if(y>664&&y<778&&x>=9&&x<357){
 let p=Math.floor((x-9)/87)
 if(deck[state.hands[me][p]][1]>state.energy[me]){note('에너지가 부족합니다');pick=-1;return}
 until=0;pick=p;drag={x,y};canvas.setPointerCapture(e.pointerId);tone(470)
 }else if(pick>=0){if(y>605)pick=-1;else place(x,y)}
}
canvas.onpointermove=e=>{if(drag&&e.isPrimary){Object.assign(drag,point(e));if(drag.y<650)drag.moved=true}}
canvas.onpointerup=e=>{if(!drag||!e.isPrimary)return;let {x,y}=point(e);if(y<625&&pick>=0)place(x,y);drag=null}
canvas.onpointercancel=()=>drag=null
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='battle'&&!remote){paused=true;drag=null}})
function draw(){
 buttons=[];rect(0,0,420,820,'#0a172c')
 if(mode==='home')lobby()
 else if(mode==='battle'||mode==='end')battle()
 else menu()
 if(now<until){
 slab(15,561,390,46,'#141f36',gold);txt(toast,210,585,13,white,2)}
}
function frame(ms){
 now=ms/1000;let dt=Math.min(.25,now-previous);previous=now
 if(state&&(state.frame||queue.length||replay))update(dt)
 music();shake=Math.max(0,shake-dt)
 if(ms-lastPaint>=(prefs.quality?(mode==='battle'||mode==='deck'?7:15):32)){draw();lastPaint=ms}
 requestAnimationFrame(frame)
}
txt('룬브릿지  ·  불러오는 중',210,410,18)
ready.then(()=>{
 document.body.style.setProperty('--field','url('+images.grove.src+')')
 requestAnimationFrame(frame)
}).catch(()=>txt('파일을 확인한 뒤 다시 열어 주세요',210,460,16))
if(!local&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
