// Local, authoritative two-player matches. All state and credentials live in memory.
'use strict'
const http = require('http')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const {performance} = require('perf_hooks')
const assets = new Set(('index.html Balance-0.11.html Muradin.html Muradin.png Muradin-steps.png hero8.webp hero9.webp hero10.webp hero11.webp classic.webp pass0.webp pass4.webp unit0.webp unit1.webp unit2.webp unit3.webp unit4.webp unit5.webp unit6.webp unit7.webp diag0.webp diag2.webp diag4.webp diag6.webp atlas.js classic.js badges.webp Jua.ttf rig.js battlefield.js motion.js art.js sim.js game.js online.js audio.js sw.js manifest.webmanifest ' +
  'icon.png small.png meadow.webp props.webp oak.webp faces.webp cover.webp').split(' '))
const mime = {ttf:'font/ttf',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',
  webmanifest:'application/manifest+json',png:'image/png',webp:'image/webp'}

function send(res, status, text = '') {
  res.writeHead(status, {'Content-Type':'text/plain; charset=utf-8'})
  res.end(text)
}
const {validOrder}=require('./sim.js')
function command(team,{p,x,y}) {
  if(!Number.isInteger(p)||p<0||p>3||!Number.isFinite(x)||!Number.isFinite(y)||
    x<24||x>396||y<377||y>605) return null
  return {p,t:team,x:team?420-x:x,y:team?694-y:y}
}

function createServer(sim) {
  if(!sim){ require('./sim.js'); sim=globalThis.Rune }
  const peers = new Map(), matches = new Set()
  let waiting = null
  function emit(peer,data,important=false){
    if(peer.stream.destroyed) return
    // Skip old snapshots if the connection can't drain; don't buffer whole battles.
    if(peer.stream.writableNeedDrain && !important) {
      if(++peer.skipped > 75) peer.stream.destroy()
      return
    }
    peer.skipped=0
    peer.stream.write(JSON.stringify(data)+'\n')
  }
  function publish(match){
    const s = match.state, done = s.result != null
    if(done) matches.delete(match)
    match.players.forEach((peer,t)=>{
      const view={...s, hands:s.hands.map((h,i)=>i===t?h.slice(0,5):[])}
      emit(peer,{team:t,state:view},done)
      if(done){
        peers.delete(peer.token)
        peer.stream.end()
      }
    })
  }
  function disconnect(peer){
    if(!peers.delete(peer.token)) return
    if(waiting===peer) waiting=null
    const m=peer.match
    if(m && matches.has(m)){
      m.state.result=1-peer.team
      m.state.forfeit=true
      publish(m)
    }else peer.stream.end()
  }
  function join(stream,order){
    if(!validOrder(order)) return send(stream,400)
    if(peers.size>=64) return send(stream,503)
    const token=crypto.randomBytes(24).toString('hex')
    const peer={stream,token,order,team:waiting?1:0,joined:performance.now(),last:-Infinity}
    peers.set(token,peer)
    stream.writeHead(200,{'Content-Type':'application/x-ndjson','X-Accel-Buffering':'no'})
    stream.on('close',()=>disconnect(peer))
    emit(peer,{token})
    if(!waiting){ waiting=peer; return }
    const state=sim.create(crypto.randomBytes(4).readUInt32LE(0),-1,[waiting.order,order])
    const m={state,players:[waiting,peer],queue:[],next:performance.now()+1000/30}
    peer.match=waiting.match=m
    waiting=null
    matches.add(m)
    publish(m)
  }
  function route(url,data,res){
    if(!data || typeof data!=='object') return send(res,400)
    if(url==='/api/join') return join(res,data.order)
    const peer=peers.get(data.token)
    if(!peer) return send(res,410)
    if(url==='/api/leave'){ disconnect(peer); return send(res,204) }
    const cmd=command(peer.team,data)
    if(!cmd||!peer.match) return send(res,400)
    const now=performance.now()
    if(now-peer.last<90) return send(res,429)
    peer.last=now
    peer.match.queue.push(cmd)
    send(res,202)
  }
  const timer=setInterval(()=>{
    const now=performance.now()
    if(waiting && now-waiting.joined>=120000){
      emit(waiting,{error:'매칭 시간이 초과되었습니다.'},true)
      disconnect(waiting)
    }
    for(const m of matches){
      for(let i=0;i<5 && m.next<=now;i++){
        m.next+=1000/30
        sim.step(m.state,m.queue.splice(0))
        if(m.state.result!=null){publish(m);break}
        if(m.state.frame%2===0) publish(m)
      }
    }
  },12)
  timer.unref()
  const server=http.createServer((req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Cache-Control','no-store')
    const url=req.url.split('?')[0]
    if(req.method==='GET'){
      const name=url==='/'?'index.html':url.slice(1)
      if(!assets.has(name)) return send(res,404)
      return fs.readFile(path.join(__dirname,name==='Muradin.html'?'RuneBridge.html':name),(err,file)=>{
        if(err) return send(res,404)
        res.writeHead(200,{'Content-Type':mime[name.split('.').pop()]})
        res.end(file)
      })
    }
    if(req.method!=='POST'||!['/api/join','/api/play','/api/leave'].includes(url)) return send(res,404)
    if(req.headers.origin && req.headers.origin!=='http://'+req.headers.host) return send(res,403)
    if(req.headers['content-type']!=='application/json') return send(res,415)
    let body=''
    req.setEncoding('utf8')
    req.on('data',chunk=>{
      if(res.headersSent) return
      if(body.length+chunk.length>1024) return send(res,413)
      body+=chunk
    })
    req.on('end',()=>{
      if(res.headersSent||res.destroyed) return
      let data
      try{ data=JSON.parse(body) }catch{ return send(res,400) }
      route(url,data,res)
    })
  })
  server.on('close',()=>clearInterval(timer))
  return server
}
module.exports={createServer,command,validOrder}
if(require.main===module){
  const port=Number(process.env.PORT||8083)
  createServer().listen(port,'127.0.0.1',()=>console.log('Rune Bridge http://127.0.0.1:'+port))
}
