// Controlled training scene. Uses release, hits, delays, movement and VFX
// from the actual game. Towers are silenced and dummies have high HP.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
try{
 const p=await b.newPage()
 await p.goto('http://127.0.0.1:8083/?portrait=1')
 await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>4)
 await p.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1000
   const ctx=canvas.getContext('2d')
   const scenes=deck.map((d,i)=>{
     const s=Rune.create(i,-1,[[i,...deck.map((_,k)=>k).filter(k=>k!==i).slice(0,7)]])
     s.towers.forEach(t=>t.cd=999)
     Rune.step(s,[{t:0,p:0,x:134,y:422}])
     const a=s.units[0]
     s.units=[a];s.fx=[]
     a.hits=2;a.cd=16;a.hp-=Math.min(110,a.hp-10)
     if(i===5){s.towers[3].x=180;s.towers[3].y=422}
     const x=134+Math.min(91,d[4]-3)
     for(let j=i===5?1:0;j<3;j++){
       const u={...a,id:s.next++,x:x+(j===1?38:0),y:422+(j===2?-39:0),t:1,i:3,cd:999,hits:0,hp:480,max:620,root:8,facing:3}
       s.units.push(u)
     }
     return s
   })
   const seen=new Set()
   window.shot=frame=>{
     const saveC=c,saveS=state;c=ctx
     rect(0,0,1200,1000,'#051225')
     txt('R U N E   B R I D G E    /    궁극기 훈련장',23,36,26,gold,0,'left')
     txt('세 번째 공격   ·   0.5배속',1175,36,20,light,0,'right')
     scenes.forEach((s,i)=>{
       state=s
       Rune.step(s)
       if(s.fx.some(f=>f.kind==='skill'&&f.i===i))seen.add(i)
       const a=s.units[0]
       if(a.hits>=3)a.cd=999
       at(12+(i%4)*296,70+Math.floor(i/4)*307)
       box(0,0,288,296,10,ink,tones[i],2)
       c.beginPath();c.rect(3,3,282,290);c.clip()
       at(145,169,1.27);c.translate(-185,-422)
       arenaFloor(frame/30)
       if(i===5)tower(s.towers[3],180,422,true,frame/30)
       for(const u of s.units.slice().sort((a,b)=>a.y-b.y)){
          const h=troopHeight[u.i]
          oval(u.x,u.y,14,5,'#00000060',u.t?red:blue,1.2)
          character(u,u.x,u.y,h,u.facing,frame/30,0)
          box(u.x-15,u.y-h-7,30,5,2,ink)
          box(u.x-14,u.y-h-6,28*u.hp/u.max,3,1,u.t?red:blue)
          if(u.root>0&&u.root<=1.4)oval(u.x,u.y,20,7,'#96fbff66',white)
          if(u.stun>0)spark(u.x,u.y-h,6,gold)
       }
       for(const f of s.fx)fxArt(f,X,Y,0)
       end()
       rect(0,0,288,40,'#06162be9')
       txt(deck[i][0],15,21,18,white,2,'left')
       txt(skills[i][0],272,21,18,tones[i],2,'right')
       rect(0,258,288,38,'#06162bf2')
       txt(skills[i][1],144,277,14,white)
       end()
     })
     c=saveC;state=saveS
     return [canvas.toDataURL('image/jpeg',.92).split(',')[1],seen.size]
   }
 })
 for(let j=0;j<91;j++){
   const [data,n]=await p.evaluate(j=>shot(j),j)
   fs.writeFileSync('/tmp/rb-ult-'+String(j).padStart(3,'0')+'.jpg',Buffer.from(data,'base64'))
   if(j===90)assert.equal(n,12)
 }
 console.log('All 12 ultimates triggered')
}finally{await b.close()}
})()
