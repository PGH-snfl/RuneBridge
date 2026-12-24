// Local, authoritative two-player matches. All state and credentials live in memory.
'use strict'
const http = require('http')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const {performance} = require('perf_hooks')
const assets=new Set(['ai/model.js','ai/policy.js','ai/opponent.js','lobby.css','lobby.js','atlas.js','online.js','rise.js','rise.css','index.html','style.css','world.js','sim.js','units.js','shapes.js','audio.js','main.js','Jua.ttf','vendor/three.module.min.js','vendor/three.core.min.js',...fs.readdirSync(path.join(__dirname,'art')).map(n=>'art/'+n)])
const mime={svg:'image/svg+xml',png:'image/png',webp:'image/webp',js:'application/javascript',css:'text/css',ttf:'font/ttf',html:'text/html; charset=utf-8'}
function send(res, status, text = '') {
  res.writeHead(status, {'Content-Type':'text/plain; charset=utf-8'})
  res.end(text)
}
const validOrder=order=>globalThis.Rune.validOrder(order)
function command(team,{p,x,y}) {
  if(!Number.isInteger(p)||p<0||p>3||!Number.isFinite(x)||!Number.isFinite(y)||
    x<24||x>396||y<377||y>605) return null
  return {p,t:team,x:team?420-x:x,y:team?694-y:y}
}

// Local device profiles. Only opaque server-issued keys can resume a profile.
const dbPath=process.env.RUNE_DB||path.join(__dirname,'.duel-profiles.json')
const profiles=new Map(fs.existsSync(dbPath)?JSON.parse(fs.readFileSync(dbPath,'utf8')):[])
const persist=()=>{
 fs.writeFileSync(dbPath+'.tmp',JSON.stringify([...profiles]),{mode:0o600})
 fs.renameSync(dbPath+'.tmp',dbPath)
}
function board(data,res){
 const rows=[...profiles.values()].filter(p=>p.games).sort((a,b)=>b.rating-a.rating||b.wins-a.wins)
 send(res,200,JSON.stringify({self:profiles.get(data.key),top:rows.slice(0,12)}))
}
function identity(data,res){
 const name=typeof data.name==='string'?data.name.trim():''
 if(!/^[a-zA-Z0-9가-힣_]{2,12}$/.test(name))return send(res,400)
 const key=profiles.has(data.key)?data.key:crypto.randomBytes(24).toString('hex')
 for(const [id,p] of profiles)if(p.name===name&&id!==key)return send(res,409)
 const profile=profiles.get(key)||{rating:1000,games:0,wins:0}
 profile.name=name;profiles.set(key,profile);persist()
 send(res,200,JSON.stringify({key,profile}))
}
function rank(match){
 const [a,b]=match.players.map(p=>profiles.get(p.key))
 if(!a||!b||a===b)return
 const result=match.state.result,score=result===2?.5:result===0?1:0
 const delta=Math.round(24*(score-1/(1+10**((b.rating-a.rating)/400))))
 a.rating+=delta;b.rating-=delta;a.games++;b.games++
 if(result<2)[a,b][result].wins++
 persist()
}
function createServer(sim) {
  if(!sim)sim=globalThis.Rune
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
    if(done&&matches.delete(match))rank(match)
    match.players.forEach((peer,t)=>{
      const view={...s, hands:s.hands.map((h,i)=>i===t?h.slice(0,5):[])}
      emit(peer,{team:t,state:view,enemy:profiles.get(match.players[1-t].key)?.name,profile:done?profiles.get(peer.key):undefined},done)
      if(done){
        peers.delete(peer.token)
        peer.stream.end()
      }
    })
    s.numbers.length=0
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
  function join(stream,order,key){
    if(key&&!profiles.has(key))return send(stream,403)
    if(key&&[...peers.values()].some(p=>p.key===key))return send(stream,409)
    if(!validOrder(order)) return send(stream,400)
    if(peers.size>=64) return send(stream,503)
    const token=crypto.randomBytes(24).toString('hex')
    const peer={stream,token,key,order,team:waiting?1:0,joined:performance.now(),last:-Infinity}
    peers.set(token,peer)
    stream.writeHead(200,{'Content-Type':'application/x-ndjson','X-Accel-Buffering':'no'})
    stream.on('close',()=>disconnect(peer))
    emit(peer,{token})
    if(!waiting){ waiting=peer; return }
    const state=sim.create(crypto.randomBytes(4).readUInt32LE(0),-1,[waiting.order,order])
    state.numbers=[];state.totals=[{},{}]
    sim.observe(state,(v,a,n)=>{
      const row=state.totals[a.t][a.i]??={damage:0,heal:0}
      if(n<0)row.damage-=n;else row.heal+=n
      state.numbers.push({x:v.x,y:v.y,n,id:v.id})
    })
    const m={state,players:[waiting,peer],queue:[],next:performance.now()+1000/30}
    peer.match=waiting.match=m
    waiting=null
    matches.add(m)
    publish(m)
  }
  function route(url,data,res){
    if(!data || typeof data!=='object') return send(res,400)
    if(url==='/api/join') return join(res,data.order,data.key)
    if(url==='/api/profile')return identity(data,res)
    if(url==='/api/board')return board(data,res)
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
      return fs.readFile(path.join(__dirname,name),(err,file)=>{
        if(err) return send(res,404)
        res.writeHead(200,{'Content-Type':mime[name.split('.').pop()]})
        res.end(file)
      })
    }
    if(req.method!=='POST'||!['/api/join','/api/play','/api/leave','/api/profile','/api/board'].includes(url)) return send(res,404)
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
import('./sim.js').then(()=>createServer().listen(Number(process.env.PORT||8084),'127.0.0.1'))
