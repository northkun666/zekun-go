// g170e b10c128, model v8. Only the 19x19 area ruleset is used here.
import {group,around,count,play} from '../engine.js'

const weights={}
let tf
async function weightsFile(progress){
  const url=new URL('g170.bin',import.meta.url)
  let cache
  try{cache=await caches.open('zkgo-g170-f16-v1')}catch{}
  const total=5989006,stride=1000000,bytes=new Uint8Array(total)
  const parts=Array.from({length:Math.ceil(total/stride)},(_,i)=>new URL('parts/g170-'+i+'.bin',url))
  async function get(key,length){
    try{
      const stored=await cache?.match(key)
      if(!stored)return null
      const data=await stored.arrayBuffer()
      if(data.byteLength===length)return new Uint8Array(data)
      await cache.delete(key)
    }catch{}
    return null
  }
  const stored=await get(url,total)
  if(stored){
    progress({loading:'读取本机模型',percent:100})
    return stored.buffer
  }
  let received=0,last=-1
  function report(delta){
    received+=delta
    const percent=Math.floor(100*received/total)
    if(percent!==last)progress({loading:'下载棋力模型',percent})
    last=percent
  }
  report(0)
  async function load(key,offset,length){
    const partial=await get(key,length)
    if(partial){bytes.set(partial,offset);report(length);return}
    let credited=0
    for(let attempt=0;attempt<2;attempt++){
      const controller=new AbortController()
      let timer
      const watch=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),30000)}
      watch()
      try{
        const response=await fetch(key,{signal:controller.signal})
        if(!response.ok)throw Error('模型分块下载失败')
        const reader=response.body?.getReader()
        let size=0
        while(true){
          const {value,done}=reader?await reader.read():{value:new Uint8Array(await response.arrayBuffer())}
          if(done)break
          watch()
          if(size+value.length>length)throw Error('模型分块过大')
          bytes.set(value,offset+size)
          size+=value.length
          if(size>credited){report(size-credited);credited=size}
          if(!reader)break
        }
        if(size!==length)throw Error('模型分块不完整')
        try{await cache?.put(key,new Response(bytes.slice(offset,offset+length)))}catch{}
        return
      }catch(err){
        if(attempt)throw err
      }finally{clearTimeout(timer)}
    }
  }
  // A bounded queue keeps three downloads in flight. Completed parts survive
  // interruption. Existing installations can still use their whole-file cache.
  let next=0
  async function lane(){
    while(next<parts.length){
      const i=next++,offset=i*stride
      await load(parts[i],offset,Math.min(stride,total-offset))
    }
  }
  await Promise.all([lane(),lane(),lane()])
  progress({loading:'初始化棋力模型'})
  if(cache)cache.put(url,new Response(bytes)).then(()=>Promise.all(parts.map(p=>cache.delete(p)))).catch(()=>{})
  return bytes.buffer
}
export async function initNetwork(backend,progress=()=>{}){
  tf=backend
  tf.wasm.setWasmPaths(new URL('./runtime/',import.meta.url).href)
  tf.wasm.setThreadsCount(1)
  const [shapes,bytes,ready]=await Promise.all([
    fetch(new URL('g170.json',import.meta.url)).then(r=>r.json()),
    weightsFile(progress),
    tf.setBackend('wasm')
  ])
  if(!ready||bytes.byteLength!==5989006)throw Error('模型资源不完整')
  const lut=new Float32Array(65536)
  for(let i=0;i<65536;i++){
    const e=i>>10&31,f=i&1023
    lut[i]=(i>>15?-1:1)*(e?(1024+f)*2**(e-25):f*2**-24)
  }
  const packed=new Uint16Array(bytes)
  let offset=0
  for(const [key,shape] of Object.entries(shapes)){
    const data=new Float32Array(shape.reduce((a,b)=>a*b))
    for(let i=0;i<data.length;i++)data[i]=lut[packed[offset++]]
    weights[key]=tf.tensor(data,shape)
  }
  if(offset!==packed.length)throw Error('模型尺寸不符')
}

// Bound tactical reading by branch count. If a ladder remains unclear leave
// its feature off. Escape by capturing the attacking chain is also considered.
const shapes=new WeakMap()
function readShape(state){
  if(shapes.has(state))return shapes.get(state)
  const {b}=state,libs=new Uint8Array(361),threats=[],seen=new Set()
  let budget=400
  for(let p=0;p<361;p++){
    if(!b[p]||seen.has(p))continue
    const g=group(b,p),defender=b[p]
    for(const v of g.points){seen.add(v);libs[v]=g.liberties.size}
    if(g.liberties.size>2)continue
    const moves=new Set()
    function caught(stack,depth){
      const s=stack.at(-1)
      if(!s.b[p])return true
      if(depth>34||--budget<0)return false
      const target=group(s.b,p)
      if(target.liberties.size>=3)return false
      const escape=s.turn===defender
      if(!escape&&target.liberties.size===1)return true
      const candidates=new Set(target.liberties)
      if(escape){
        for(const v of target.points)for(const a of around(19,v)){
          if(s.b[a]&&s.b[a]!==defender){
            const l=group(s.b,a).liberties
            if(l.size===1)candidates.add([...l][0])
          }
        }
      }
      let win=false
      for(const a of candidates){
        const next=play(stack,a)
        if(next.error)continue
        const result=caught([...stack,next],depth+1)
        if(escape&&!result)return false
        if(!escape&&result){
          if(depth)return true
          moves.add(a);win=true
        }
      }
      return escape||win
    }
    budget=Math.max(18,budget)
    if(caught([{...state,turn:g.liberties.size===1?defender:3-defender}],0))
      threats.push({points:g.points,moves,defender})
  }
  const result={libs,threats}
  shapes.set(state,result)
  return result
}

export function encode(h){
  const state=h.at(-1),{b,turn}=state
  const x=new Float32Array(361*22),g=new Float32Array(19)
  const put=(p,f)=>{x[p*22+f]=1}
  const {libs}=readShape(state),{owners}=count(state)
  for(let p=0;p<361;p++){
    put(p,0)
    if(b[p]){
      put(p,b[p]===turn?1:2)
      if(libs[p]<=3)put(p,2+libs[p])
    }
    if(owners[p])put(p,owners[p]===turn?18:19)
  }
  // A board repetition requires a capture. Only check points adjacent to
  // opponents in atari instead of copying the board for every intersection.
  for(let p=0;p<361;p++){
    if(b[p]===3-turn&&libs[p]===1){
      for(const a of around(19,p)){
        if(!b[a]&&play(h,a).error?.includes('重现'))put(a,6)
      }
    }
  }
  for(let i=0;i<5&&i<h.length-1;i++){
    const move=h.at(-1-i).last
    if(move===-1)g[i]=1
    else if(move!=null)put(move,9+i)
  }
  for(let i=0;i<3;i++){
    for(const t of readShape(h[Math.max(0,h.length-1-i)]).threats){
      for(const p of t.points)put(p,14+i)
      if(!i&&t.defender!==turn)for(const p of t.moves)put(p,17)
    }
  }
  const sign=turn===1?-1:1
  g[5]=sign*7.5/20
  g[6]=1;g[7]=.5;g[14]=state.passes?1:0;g[18]=sign*.5
  return {x,g}
}

const conv=(x,key)=>tf.conv2d(x,weights[key],1,'same')
const mul=(x,key)=>tf.matMul(x,weights[key])
function norm(x,key){
  const gain=weights[key+'/scale']
  return tf.relu(tf.add(gain?tf.mul(x,gain):x,weights[key]))
}
function pool(x,value=false){
  const means=tf.mean(x,[1,2])
  return tf.concat([means,tf.mul(means,.5),value?tf.mul(means,.15):tf.max(x,[1,2])],1)
}
export function predict(h,ownership=false){
  const {x,g}=encode(h)
  return tf.tidy(()=>{
    let r=tf.add(conv(tf.tensor4d(x,[1,19,19,22]),'conv1'),mul(tf.tensor2d(g,[1,19]),'ginputw'))
    for(let i=1;i<=10;i++){
      const k='rconv'+i+'/'
      const a=norm(r,k+'norm1')
      let z
      if(i===5||i===8){
        const summary=pool(norm(conv(a,k+'w1b'),k+'norm1b'))
        z=tf.add(conv(a,k+'w1a'),mul(summary,k+'w1r'))
      }else z=conv(a,k+'w1')
      r=tf.add(r,conv(norm(z,k+'norm2'),k+'w2'))
    }
    r=norm(r,'trunk/norm')
    const summary=pool(norm(conv(r,'g1/w'),'g1/norm'))
    const p=norm(tf.add(conv(r,'p1/intermediate_conv/w'),mul(summary,'matmulg2w')),'p1/norm')
    const logits=new Float32Array(362)
    logits.set(conv(p,'p2/w').dataSync())
    logits[361]=mul(summary,'matmulpass').dataSync()[0]
    const v=norm(conv(r,'v1/w'),'v1/norm')
    const v2=tf.relu(tf.add(mul(pool(v,true),'v2/w'),weights['v2/b']))
    const win=tf.softmax(tf.add(mul(v2,'v3/w'),weights['v3/b'])).dataSync()[0]
    const score=tf.add(mul(v2,'sv3/w'),weights['sv3/b']).dataSync()[0]*20
    if(!Number.isFinite(win+score+logits[0]))throw Error('无法计算局面')
    if(ownership)return {logits,win,score,ownership:tf.tanh(conv(v,'vownership/w')).dataSync()}
    return {logits,win,score}
  })
}
