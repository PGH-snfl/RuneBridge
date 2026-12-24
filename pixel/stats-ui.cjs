const {chromium}=require('playwright'),assert=require('node:assert/strict')
const rules=require('./sim')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
 try{
  const p=await b.newPage({viewport:{width:420,height:820},hasTouch:true})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  await p.goto('http://127.0.0.1:8083/?portrait=1&deck=muradin')
  await p.waitForFunction(()=>typeof buttons!=='undefined'&&buttons.length>10)
  const measurements=await p.evaluate(()=>{
    const calls=[],text=c.fillText.bind(c)
    c.fillText=(label,x,y,...args)=>{
      if(y>=238&&y<=354){
        const width=c.measureText(label).width
        const left=x-(c.textAlign==='left'?0:c.textAlign==='right'?width:width/2)
        calls.push({label,x,y,left,right:left+width})
      }
      text(label,x,y,...args)
    }
    const measured=deck.map((d,i)=>{
      hero=i
      calls.length=0
      draw()
      const overflow=calls.filter(a=>a.left<17||a.right>403||calls.some(b=>a!==b&&a.y===b.y&&a.left<b.right&&a.right>b.left))
      return {name:d[0],values:calls.map(a=>a.label),overflow}
    })
    c.fillText=text
    return measured
  })
  for(const [i,card] of measurements.entries()){
    assert.deepEqual(card.overflow,[])
    assert(card.values.includes('세 번째 공격  ·  '+rules.heroicText(i)))
    for(const stat of rules.deck[i].slice(2,6))assert(card.values.includes(stat))
  }
  assert.deepEqual(errors,[])
  console.log('PASS 12 rendered stat cards and heroic descriptions')
 }finally{await b.close()}
})()
