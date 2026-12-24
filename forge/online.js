;(function(){
  let session
  const post=(path,data,opts={})=>fetch('/api/'+path,{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(data),cache:'no-store',...opts
  })
  function leave(){
    const s=session
    session=null
    if(!s)return
    if(s.token)post('leave',{token:s.token},{keepalive:true}).catch(()=>{})
    s.controller.abort()
  }
  async function listen(s,order,onState){
    const response=await post('join',{order,key:s.key},{signal:s.controller.signal})
    if(response.status===409)return s.fail('같은 프로필로 이미 접속 중입니다.')
    if(!response.ok || !response.body)throw Error('join')
    const reader=response.body.getReader(),decoder=new TextDecoder()
    let buffer=''
    while(session===s){
      const packet=await reader.read()
      if(packet.done)throw Error('closed')
      buffer+=decoder.decode(packet.value,{stream:true})
      const lines=buffer.split('\n')
      buffer=lines.pop()
      for(const line of lines){
        if(session!==s)return
        const msg=JSON.parse(line)
        if(msg.token){s.token=msg.token;continue}
        if(msg.error)return s.fail(msg.error)
        s.ready=true
        if(msg.state.result!=null){
          session=null
          reader.cancel().catch(()=>{})
        }
        onState(msg.state,msg.team,msg.enemy,msg.profile)
      }
    }
  }
  function join(order,onState,onError,key){
    leave()
    if(!/^https?:$/.test(location.protocol))return onError('서버에서 게임을 열어 주세요.')
    const s=session={key,controller:new AbortController(),last:-Infinity,fail(message){
      if(session!==s)return
      leave()
      onError(message)
    }}
    listen(s,order,onState).catch(()=>s.fail('대전 서버에 연결할 수 없습니다.'))
  }
  function play(p,x,y){
    const s=session, now=performance.now()
    if(!s||!s.ready||now-s.last<110)return false
    s.last=now
    post('play',{token:s.token,p,x,y}).then(r=>{
      if(!r.ok&&![410,429].includes(r.status))s.fail('배치 요청이 거부되었습니다.')
    }).catch(()=>s.fail('대전 연결이 끊어졌습니다.'))
    return true
  }
  addEventListener('pagehide',leave)
  globalThis.Online={join,play,leave}
})()
