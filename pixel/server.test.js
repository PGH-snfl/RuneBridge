'use strict'
// Run with Node 20+. No network outside loopback; two independent clients.
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const {once}=require('node:events')
const {createServer,command,validOrder}=require('./server')
const order=[3,1,0,2,4,6,5,7]
assert(!validOrder([0,0,1,2,3,4,5,6]))
assert(validOrder(order))
const dwarf=[8,...order.slice(1)]
assert(validOrder(dwarf))
assert(!validOrder([12,...order.slice(1)]))
assert.deepEqual(command(1,{x:97,y:450,p:0}),{t:1,p:0,x:323,y:244})
assert.equal(command(0,{x:100,y:320,p:0}),null)
const source=fs.readFileSync(__dirname+'/online.js','utf8')
function client(base){
  const world={fetch:(path,opts)=>fetch(base+path,opts),location:new URL(base),
    performance,AbortController,TextDecoder,addEventListener(){}}
  vm.runInNewContext(source,world)
  return world.Online
}
async function test(){
  const server=createServer()
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const base='http://127.0.0.1:'+server.address().port
  const clients=[client(base),client(base)]
  let timer
  try{
    assert.equal((await fetch(base+'/')).status,200)
    assert.equal((await fetch(base+'/server.js')).status,404)
    const headers={'content-type':'application/json'}
    const bad=(path,body)=>fetch(base+'/api/'+path,{method:'POST',headers,body:JSON.stringify(body)})
    assert.equal((await bad('join',{order:[]})).status,400)
    assert.equal((await bad('play',{token:'unknown'})).status,410)
    const playing=new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(Error('Match timeout')),5000)
      let quit=false,everSeen=[false,false]
      clients.forEach((client,i)=>{
        client.join(i?order:dwarf,(state,t)=>{
          try{
            assert.equal(state.hands[t].length,5)
            assert.equal(state.hands[1-t].length,0)
            if(!everSeen[i]){
              assert(client.play(0,97,440))
              everSeen[i]=true
            }
            if(state.result!=null){
              assert.equal(i,0)
              assert.equal(state.result,t)
              assert(state.forfeit)
              return resolve()
            }
            if(!quit&&state.units.length===2){
              assert(state.units.some(a=>a.i===8))
              assert(state.units.some(a=>a.t===1&&a.x>210&&a.y<347))
              assert(state.units.some(a=>a.t===0&&a.x<210&&a.y>347))
              assert.equal(state.hands[t][0],1)
              quit=true
              clients[1].leave()
            }
          }catch(e){reject(e)}
        },msg=>reject(Error(msg)))
      })
    })
    await playing
    console.log('PASS: allowlist, validation, two clients, mirrored deployment, hand rotation, forfeit')
  }finally{
    clearTimeout(timer)
    clients.forEach(c=>c.leave())
    server.close()
    server.closeAllConnections()
  }
}
test().catch(err=>{console.error(err);process.exitCode=1})
