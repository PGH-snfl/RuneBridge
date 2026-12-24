const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
 try{
 const dir=process.argv[2]||'final';fs.mkdirSync('reviews/'+dir,{recursive:true})
 for(const [w,h] of [[420,747],[960,540]]){
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true})
 p.setDefaultTimeout(8500)
 const issues=[]
 p.on('pageerror',e=>{console.error(e.message);issues.push(e.message)})
 p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
 await p.goto(dir==='before'?'file://'+require('path').resolve('../reforged/RuneBridge.html'):'http://127.0.0.1:8083/')
 await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>4)
 const snap=async name=>{await p.waitForTimeout(290);await p.screenshot({path:'reviews/'+dir+'/'+name+w+'.png'})}
 await snap('lobby')
 await p.evaluate(()=>{hero=3;go('deck')});await snap('deck')
 await p.evaluate(()=>{start();state=Rune.create(1234,-1,[prefs.order,prefs.order]);state.difficulty=1;state.time=65;state.towers[3].hp=state.towers[4].hp=0;state.towers[5].hp=1148})
 await snap('clear')
 await p.evaluate(()=>{state.frame=2550;Rune.step(state,[{t:0,p:2,x:88,y:390},{t:1,p:1,x:98,y:300},{t:0,p:1,x:315,y:446},{t:1,p:2,x:321,y:256}]);state.energy[0]=7;paused=false;window.requestAnimationFrame=()=>0;for(let t=0;t<5;t++)Rune.step(state);state.time=65;now=5;draw()})
 await snap('action')
 assert.deepEqual(issues,[])
 await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
