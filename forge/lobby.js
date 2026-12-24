const $=id=>document.getElementById(id)
const {deck,skills}=Rune
const defaults={sound:false,music:true,difficulty:1,angle:0,quality:1,fxLevel:1,vibrate:false,map:0,variant:false}
const initial=[11,10,9,6,0,3,4,1]
const key='runebridge:forge:v1'
let saved={}
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{$('storageWarning').hidden=false}
export const order=Rune.validOrder(saved.order)?saved.order.slice():initial.slice()
for(const [k,v] of Object.entries(defaults)){
 const value=saved[k]
 prefs[k]=(typeof v==='boolean'?typeof value==='boolean':Number.isInteger(value)&&value>=0&&value<=(k==="map"?4:2))?value:v
}
export function save(){
 try{
  localStorage.setItem(key,JSON.stringify({...prefs,order}))
  $('storageWarning').hidden=true
 }catch{$('storageWarning').hidden=false}
}
export function setupLobby({icons,play,openBook,configure}){
 const lobby=$('lobby'),tabs=[...lobby.querySelectorAll('[data-tab]')]
 const levels=['쉬움','보통','어려움']
 let selected=null
 $('seal').prepend($('brand').querySelector('svg').cloneNode(true))
 const avgCost=()=>(order.reduce((n,i)=>n+deck[i][1],0)/8).toFixed(1)
 function refreshHome(){
  $('deckCost').textContent='평균 비용 '+avgCost()
  $('levelName').textContent=levels[prefs.difficulty]
  $('lineup').replaceChildren(...order.map(i=>{
   const img=new Image();img.src=icons[i];img.alt=deck[i][0];return img
  }))
 }
 function sync(){
  $('master').setAttribute('aria-checked',prefs.sound)
  $('bgm').setAttribute('aria-checked',prefs.music)
  $('bgm').disabled=!prefs.sound
  $('bgmNote').hidden=prefs.sound
  $('haptic').setAttribute('aria-checked',prefs.vibrate)
  for(const id of ['difficulty','angle','quality','fxLevel']){
   Array.from($(id).children).forEach((b,j)=>b.setAttribute('aria-pressed',j===prefs[id]))
  }
  $('mute').style.display=prefs.sound?'none':''
  $('sound').title=prefs.sound?'소리 끄기':'소리 켜기'
  $('sound').setAttribute('aria-pressed',prefs.sound)
  const status=$('storageWarning').hidden?'자동 저장됨':'임시 적용됨'
  $('settingsStatus').textContent=status
  $('saveState').textContent=status
 }
 function change(id,value){
  prefs[id]=value
  if(prefs.sound||prefs.vibrate)unlock()
  save();sync();music();cue('tap')
 }
 for(const [id,labels] of Object.entries({difficulty:levels,angle:['기본','위에서','비스듬히'],quality:['절전','표준','높음'],fxLevel:['간소화','표준','강화']})){
  labels.forEach((text,j)=>{
   const b=document.createElement('button');b.textContent=text
   b.onclick=()=>change(id,j);$(id).append(b)
  })
 }
 $('haptic').onclick=()=>change('vibrate',!prefs.vibrate)
 $('master').onclick=()=>change('sound',!prefs.sound)
 $('bgm').onclick=()=>change('music',!prefs.music)
 $('defaults').onclick=()=>{Object.assign(prefs,defaults);save();sync();music()}
 function pickSlot(id){
  let result=''
  if(selected===null)selected=id
  else if(selected===id)selected=null
  else{
   const a=order.indexOf(selected),b=order.indexOf(id)
   if(a<0&&b<0)selected=id
   else{
    if(a>=0)order[a]=id
    if(b>=0)order[b]=selected
    result=deck[selected][0]+' ↔ '+deck[id][0]+' 교체 완료'
    selected=null;save();sync()
   }
  }
  cue('pick');renderDeck(result)
  lobby.querySelector('[data-unit="'+id+'"]')?.focus({preventScroll:true})
 }
 function renderDeck(result=''){
  const reserve=deck.map((_,i)=>i).filter(i=>!order.includes(i))
  function slot(id,index,active){
   const b=document.createElement('button'),d=deck[id]
   b.className='slot';b.dataset.unit=id
   b.setAttribute('aria-pressed',selected===id)
   b.setAttribute('aria-label',(active?(index+1)+'번':'대기')+' '+d[0]+' 비용 '+d[1])
   b.innerHTML='<img alt="" src="'+icons[id]+'"><b>'+d[1]+'</b><span>'+d[0]+'</span>'+(active?'<small>'+(index+1)+'</small>':'')
   b.onclick=()=>pickSlot(id)
   b.querySelector('img').draggable=false
   b.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    const x=e.clientX,y=e.clientY
    let ghost,hover
    b.setPointerCapture(e.pointerId)
    const clear=()=>{
     ghost?.remove();hover?.classList.remove('over')
     b.onpointermove=b.onpointerup=b.onpointercancel=b.onlostpointercapture=null
    }
    b.onpointermove=p=>{
     if(!ghost&&Math.hypot(p.clientX-x,p.clientY-y)<9)return
     if(!ghost){
      ghost=b.firstChild.cloneNode();ghost.className='dragPortrait'
      document.body.append(ghost)
     }
     ghost.style.left=p.clientX+'px';ghost.style.top=p.clientY+'px'
     hover?.classList.remove('over')
     hover=document.elementFromPoint(p.clientX,p.clientY)?.closest('.slot')
     if(hover!==b)hover?.classList.add('over')
    }
    b.onpointercancel=b.onlostpointercapture=clear
    b.onpointerup=p=>{
     const to=document.elementFromPoint(p.clientX,p.clientY)?.closest('.slot')
     clear()
     if(!ghost)return
     b.onclick=null
     if(to&&to!==b){selected=id;pickSlot(Number(to.dataset.unit))}else renderDeck()
    }
   }
   return b
  }
  $('activeSlots').replaceChildren(...order.map((id,j)=>slot(id,j,true)))
  $('reserveSlots').replaceChildren(...reserve.map((id,j)=>slot(id,j,false)))
  $('avg').textContent='평균 비용 '+avgCost()
  $('unitSummary').textContent=selected===null?'1~4번은 전투 시작 시 손에 들어옵니다.':deck[selected][0]+'　·　'+skills[selected][0]+'　 /　체력 '+deck[selected][2]+'　공격 '+deck[selected][3]
  $('deckHelp').textContent=result||(selected===null?'카드를 끌어 놓거나 두 영웅을 차례로 누르세요.':order.includes(selected)?'자리를 바꿀 영웅을 선택하세요.':'교체할 전투 덱 카드를 선택하세요.')
 }
 function page(tab){
  selected=null;mode='lobby';paused=false
  $('battleUI').hidden=true;lobby.hidden=false
  lobby.dataset.page=tab
  for(const b of tabs){
   const current=b.dataset.tab===tab
   b.setAttribute('aria-pressed',current);$(b.dataset.tab+'Page').hidden=!current
  }
  sync();refreshHome();configure()
  if(tab==='deck')renderDeck()
  lobby.querySelector('.lobbyScroll').scrollTop=0
 }
 tabs.forEach(b=>b.onclick=()=>page(b.dataset.tab))
 lobby.addEventListener('pointerdown',()=>{if(prefs.sound)unlock()})
 $('lineup').onclick=()=>page('deck')
 $('defaultDeck').onclick=()=>{order.splice(0,8,...initial);selected=null;save();sync();renderDeck('기본 덱으로 복원했습니다.')}
 $('doneDeck').onclick=$('settingsDone').onclick=()=>page('home')
 $('library').onclick=()=>openBook(selected??order[0])
 $('play').onclick=()=>{
  if(prefs.sound||prefs.vibrate)unlock()
  play()
 }
 $('exitBattle').onclick=()=>{$('panel').hidden=true;page('home')}
 page('home')
 return {sync,refreshHome,back:()=>page('home')}
}
