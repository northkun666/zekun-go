import {ice} from './direct.js'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const randomCode=(size=10)=>Array.from(crypto.getRandomValues(new Uint8Array(size)),n=>alphabet[n%32]).join('')
export const validCode=s=>/^[A-HJ-NP-Z2-9]{10}$/.test(s)
const options={serialization:'json',reliable:true}
let loading
function peerLibrary(){
  if(window.Peer)return Promise.resolve()
  if(!loading)loading=new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src=new URL('../assets/peerjs.min.js',import.meta.url).href
    script.onload=resolve
    script.onerror=()=>{loading=null;reject(Error('无法加载联机模块'))}
    document.head.append(script)
  })
  return loading
}
export function connect({code,owner,ticket,seat,onStatus,onReceive,onJoin}){
  const name='zekungo-19-'+code
  let peer,channel,stopped=false,reconnect,timeout,failures=0,watch,latest
  function send(msg){
    if(!channel?.open)return false
    try{channel.send(msg);return true}catch{return false}
  }
  function clear(){
    clearTimeout(reconnect);clearTimeout(timeout);clearInterval(watch)
    const p=peer
    channel=peer=null
    p?.destroy()
  }
  function retry(message){
    if(stopped)return
    if(owner&&channel?.open)return
    clear()
    if(failures++>=3){onStatus('failed',message);return}
    onStatus('loading',message+'，正在重试…')
    reconnect=setTimeout(open,1700+failures*600)
  }
  function receive(c){
    if(stopped||!peer){c.close();return}
    let admitted=false
    const expire=setTimeout(()=>{if(!admitted)c.close()},12000)
    c.on('open',()=>{
      if(!owner)c.send({type:'hello',ticket})
    })
    c.on('data',m=>{
      if(stopped||!m||typeof m.type!=='string')return
      if(!admitted){
        if(!owner&&m.type==='busy'){
          clear();onStatus('failed','房间已有两人，或座位由原对手保留。');return
        }
        if(owner){
          if(m.type!=='hello'||typeof m.ticket!=='string'||m.ticket.length!==24||channel?.open||(seat&&m.ticket!==seat)){
            if(c.open)c.send({type:'busy'})
            setTimeout(()=>c.close(),450);return
          }
          seat=m.ticket
        }else if(m.type!=='sync')return
        admitted=true;channel=c;failures=0
        clearTimeout(expire);clearTimeout(timeout)
        onJoin(seat)
        latest=Date.now()
        clearInterval(watch)
        watch=setInterval(()=>{
          if(Date.now()-latest>50000)c.close()
          else send({type:'ping'})
        },12000)
      }
      if(channel!==c)return
      latest=Date.now()
      if(m.type==='ping'){send({type:'pong'});return}
      if(m.type!=='pong'&&m.type!=='hello')onReceive(m)
    })
    function lost(){
      clearTimeout(expire)
      if(channel!==c||stopped)return
      channel=null;clearInterval(watch)
      if(owner&&peer?.open)onStatus('waiting','对手已断线，等待重新连接…')
      else retry('连接中断')
    }
    c.on('close',lost)
    c.on('error',lost)
  }
  async function open(){
    if(stopped)return
    clear()
    onStatus('loading',failures?'正在重新连接…':'正在连接房间…')
    try{await peerLibrary()}catch{if(!stopped)onStatus('failed','联机模块暂不可用，可切换到备用连接。');return}
    if(stopped||peer)return
    const p=new window.Peer(owner?name:'zk-guest-'+randomCode(16),{debug:0})
    // Keep PeerJS's bundled relays. Discovery should not depend on Google STUN.
    const config=p.options.config
    p.options.config={...config,iceServers:[{urls:ice},...config.iceServers.filter(s=>String(s.urls).startsWith('turn'))]}
    peer=p
    timeout=setTimeout(()=>retry('连接超时，请检查网络或房间码'),18000)
    p.on('open',()=>{
      if(peer!==p)return
      if(owner){
        clearTimeout(timeout)
        failures=0
        if(!channel?.open)onStatus('waiting',seat?'房间已恢复，等待对手重连…':'等待好友加入…')
      }else if(!channel?.open)receive(p.connect(name,options))
    })
    p.on('connection',c=>{
      if(!owner||p!==peer)c.close()
      else receive(c)
    })
    p.on('disconnected',()=>{
      if(peer!==p||stopped)return
      if(channel?.open)return // The open RTC channel does not need signaling.
      retry('信令服务已断开')
    })
    p.on('error',e=>{
      if(peer!==p||channel?.open)return
      const msg={'peer-unavailable':'房间暂未找到','unavailable-id':'房间码暂时被占用','webrtc':'网络限制了直连'}[e.type]
      retry(msg||'联机连接失败')
    })
  }
  queueMicrotask(open)
  return {send,stop(){stopped=true;clear()},retry(){failures=0;open()}}
}
