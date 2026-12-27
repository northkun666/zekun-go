let network
const cache=new Map()
async function loadNet(){
  if(!network){
    importScripts('./runtime/tf-core.min.js','./runtime/tf-backend-wasm.min.js')
    network=await import('./network.js')
    await network.initNetwork(self.tf)
  }
}
function evaluate(h){
  const key=h.slice(1).map(s=>s.last).join(',')
  if(!cache.has(key)){
    if(cache.size>=512)cache.delete(cache.keys().next().value)
    cache.set(key,network.predict(h))
  }
  return cache.get(key)
}
self.onmessage=async({data})=>{
  const {id,type,moves,side,level}=data
  try{
    const [{replay},{choose,assess}]=await Promise.all([import('../play/session.js'),import('./strategy.js')])
    const h=replay({n:19,host:side,moves})
    if(type==='move'){
      if(level>0&&!h.at(-1).passes)await loadNet()
      postMessage({id,result:choose(h,level,evaluate)})
      return
    }
    await loadNet()
    const turns=h.map((s,i)=>i).filter(i=>i&&h[i].turn!==side&&h[i].last>=0)
    const notes=[]
    for(const [j,i] of turns.entries()){
      const note=assess(h.slice(0,i),h[i],evaluate)
      if(note){
        notes.push(note)
        notes.sort((a,b)=>b.loss+20*b.prob-a.loss-20*a.prob)
        if(notes.length>6)notes.pop()
      }
      postMessage({id,progress:{done:j+1,total:turns.length,notes}})
    }
    postMessage({id,result:notes})
  }catch(e){
    console.warn('围棋计算未完成',e.message)
    postMessage({id,error:true})
  }
}
