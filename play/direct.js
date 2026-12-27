import {replay} from './session.js'

export const ice='stun:stun.cloudflare.com:3478'
// Manual data-channel negotiation. Only data sessions are accepted, no audio/video.
export function direct({host,local,ready,receive,error}){
 const pc=new RTCPeerConnection({iceServers:local?[]:[{urls:ice}]})
 let channel,stopped=false,alarm,expiry
 function fail(){
   if(stopped)return
   stop()
   error()
 }
 function stop(){
   stopped=true;clearTimeout(alarm);clearTimeout(expiry)
   channel?.close();pc.close()
 }
 function attach(c){
   if(channel||c.label!=='zkgo'){c.close();return}
   channel=c
   c.onmessage=e=>{
     if(stopped||typeof e.data!=='string'||e.data.length>60000)return
     let data
     try{data=JSON.parse(e.data)}catch{return}
     if(data&&typeof data.type==='string')receive(data)
   }
   c.onopen=()=>{if(!stopped){clearTimeout(expiry);ready()}}
   c.onclose=fail
   c.onerror=fail
 }
 pc.onconnectionstatechange=()=>{
   clearTimeout(alarm)
   if(pc.connectionState==='failed')fail()
   if(pc.connectionState==='disconnected')alarm=setTimeout(fail,15000)
 }
 if(host)attach(pc.createDataChannel('zkgo'))
 else pc.ondatachannel=e=>attach(e.channel)
 async function accept(input,type){
   const text=input.replace(/\s/g,'')
   if(text.length>20000||!text.startsWith(type==='offer'?'ZKO.':'ZKA.'))throw Error('连接码格式不正确')
   const sdp=atob(text.slice(4))
   if(!/^v=0\r?\n/.test(sdp)||!/^m=application /m.test(sdp)||(sdp.match(/^m=/gm)||[]).length!==1)throw Error('无效的连接码')
   await pc.setRemoteDescription({sdp,type})
 }
 async function gather(){
   await new Promise(resolve=>{
     let timer
     const done=()=>{clearTimeout(timer);pc.onicegatheringstatechange=null;resolve()}
     timer=setTimeout(done,local?1800:4200)
     pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')done()}
     if(pc.iceGatheringState==='complete')done()
   })
   const desc=pc.localDescription
   if(!desc||stopped||!desc.sdp.includes('a=candidate:'))throw Error('未获得可用地址')
   return (host?'ZKO.':'ZKA.')+btoa(desc.sdp)
 }
 return {
   async create(input){
     if(!host)await accept(input,'offer')
     await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer())
     return gather()
   },
   async finish(input){
     await accept(input,'answer')
     if(channel?.readyState!=='open')expiry=setTimeout(fail,25000)
   },
   send(data){
     if(stopped||channel?.readyState!=='open')return false
     try{channel.send(JSON.stringify(data));return true}catch{return false}
   },
   retry:fail,stop
 }
}

// A complete, portable move list. It carries no user or network information.
const digits='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
export function packet(moves){
 return 'ZKG.'+moves.map(p=>digits[(p+1)>>6]+digits[(p+1)&63]).join('')
}
export function unpack(message,prior=[]){
 const text=message.replace(/\s/g,'')
 if(!/^ZKG\.[a-zA-Z0-9_-]+$/.test(text)||text.length%2||text.length>10004)throw Error('传棋码不完整')
 const moves=[]
 for(let i=4;i<text.length;i+=2){
   if(moves.at(-1)===-1&&moves.at(-2)===-1)throw Error('已终局')
   const p=digits.indexOf(text[i])*64+digits.indexOf(text[i+1])-1
   if(p>=361)throw Error('棋盘外的落点')
   moves.push(p)
 }
 if(prior.length&&(moves.length!==prior.length+1||prior.some((p,i)=>moves[i]!==p)))throw Error('需要对方接着本局走出的下一手')
 const states=replay({n:19,host:1,moves})
 return {states,moves}
}
