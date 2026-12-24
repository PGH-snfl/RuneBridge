import {save,order} from './lobby.js'
const $=id=>document.getElementById(id)
export const maps=['별빛 균열','잿불 성채','서리 왕국','고대 정원','심연 사원']
export const kinds=['AI 대전','자유 연습','전투 훈련','로컬 1대1','리플레이']
export const bonuses=['수정 획득 시 에너지 +3','다리 진입 시 용암 피해 22','다리 진입 시 1.2초 둔화','다리 진입 시 체력 45 회복','다리 진입 시 반대편 다리로 이동']
const rules=['자가 대전으로 학습한 AI가 상대합니다. 양쪽의 시작 에너지와 충전 속도는 같습니다.',
 '적 영웅이 없는 전장에서 자유롭게 배치하세요. 포탑은 정상적으로 공격합니다.',
 '카드 배치부터 수정 획득과 궁극기 발동까지 안내합니다.',
 '같은 컴퓨터에서 두 창으로 대전합니다. 두 참가자가 모두 프로필을 저장하면 순위에 반영됩니다. 대전을 떠나면 기권입니다.']
const replayKey='runebridge:last:v2',device='runebridge:player'
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function write(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}
 catch{$('storageWarning').hidden=false;return false}
}
export function saveFilm(film){write(replayKey,film)}
export function options({play,stage}){
 const dialog=$('modes'),places=$('places'),buttons=[...$('kinds').children]
 let kind=0,candidate=0,map=0,key=read(device),film
 function label(){
  $('gameKind').textContent=kinds[kind]+(prefs.variant&&kind<2?' ✦':'')
  $('mapName').textContent=kind===0&&!prefs.map?'2분 30초':maps[prefs.map]
  $('aiLevel').hidden=kind!==0
 }
 async function request(path,body){
  const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  if(!res.ok)throw Error(res.status===409?'이미 사용 중인 이름입니다.':'한글, 영문, 숫자, 밑줄로 2~12자를 입력하세요.')
  return res.json()
 }
 async function board(){
  try{
   const {self,top}=await request('board',{key})
   $('account').textContent=self?self.name+' · '+self.rating+'점 · '+self.games+'전 '+self.wins+'승':'현재 게스트입니다. 저장한 프로필은 이 브라우저에 연결됩니다.'
   $('ranks').replaceChildren(...top.map(p=>{
    const li=document.createElement('li')
    li.textContent=p.name+'　'+p.rating+'점　'+p.wins+'승 / '+p.games+'전'
    return li
   }))
   if(!self)key=null
  }catch{$('account').textContent='순위를 불러올 수 없습니다.'}
 }
 $('identity').onsubmit=async e=>{
  e.preventDefault()
  try{
   const data=await request('profile',{key,name:$('nick').value})
   key=data.key;write(device,key);$('nick').value='';await board()
  }catch(err){$('account').textContent=err.message}
 }
 function highlight(){
  Array.from(places.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===map))
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===candidate))
  $('rule').textContent=rules[candidate]
  $('rankBox').hidden=candidate!==3
  $('variantBox').hidden=candidate>=2
  $('bonus').hidden=!$('variant').checked
  $('bonus').textContent=bonuses[map]+(map?' (영웅마다 1회)':'')+' · 전열 → 근접 → 원거리 → 전열 순으로 영웅 직접 피해 +10%. 대상 근처에 다른 역할의 아군이 있으면 +5%.'
 }
 buttons.forEach((b,i)=>b.onclick=()=>{candidate=i;highlight();if(i===3)board()})
 ;['sanctum','ember','frost','grove','deep'].forEach((id,j)=>{
  const b=document.createElement('button'),img=new Image(),name=document.createElement('span')
  img.loading='lazy';img.dataset.source='art/'+id+'.png';img.alt=''
  name.textContent=maps[j].replace(' ','\n')
  b.append(img,name);places.append(b);b.onclick=()=>{map=j;highlight();cue('pick')}
 })
 $('variant').onchange=highlight
 $('choose').onclick=()=>{
  candidate=kind;map=prefs.map;$('variant').checked=prefs.variant;highlight()
  for(const img of places.querySelectorAll('img:not([src])'))img.src=img.dataset.source
  if(kind===3)board()
  film=read(replayKey)
  $('watch').disabled=!film||!Rune.validOrder(film.deck)||!Array.isArray(film.actions)
  dialog.showModal()
 }
 $('watch').onclick=()=>{dialog.close();play(4,film)}
 $('closeModes').onclick=()=>dialog.close()
 $('ready').onclick=async()=>{
  $('ready').disabled=true
  const choice=map
  try{
   await stage(choice)
   prefs.map=choice;prefs.variant=$('variant').checked;kind=candidate;label();save();dialog.close()
  }catch{$('rule').textContent='선택한 전장을 불러올 수 없습니다.'}
  finally{$('ready').disabled=false}
 }
 function cancel(){
  Online.leave();$('queue').hidden=true;$('options').hidden=false
  if(dialog.open)dialog.close()
 }
 $('cancel').onclick=cancel
 dialog.oncancel=()=>{if(!$('queue').hidden)cancel()}
 function begin(){
  if(kind!==3){play(kind);return}
  $('options').hidden=true;$('queue').hidden=false;dialog.showModal()
  let first=true
  Online.join(order.slice(),(s,t,name,profile)=>{
   if(first){first=false;dialog.close();$('queue').hidden=true;$('options').hidden=false}
   play(3,null,orient(s,t),name,profile)
  },error=>{
   $('queue').hidden=true;$('options').hidden=false
   $('rule').textContent=error
   if(!dialog.open){$('exitBattle').click();dialog.showModal()}
  },key)
 }
 return {label,begin}
}
// Both local players see their own team at the bottom. Never send mirrored
// coordinates to the server except through its team-aware input API.
function orient(s,t){
 if(!t)return s
 for(const b of [...s.towers,...s.units,...s.fx,...s.numbers]){
  b.x=420-b.x;b.y=694-b.y
  if(b.t!=null)b.t=1-b.t
  if(b.u!=null){b.u=420-b.u;b.v=694-b.v}
  if(b.l<2)b.l=1-b.l
 }
 s.towers=[4,3,5,1,0,2].map(k=>s.towers[k])
 for(const key of ['hands','energy','runes','totals'])s[key].reverse()
 if(s.result!==null&&s.result!==2)s.result=1-s.result
 return s
}
