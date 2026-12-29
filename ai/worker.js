let network
const cache=new Map()
async function loadNet(id){
  if(!network){
    const progress=progress=>postMessage({id,progress})
    progress({loading:'加载本机计算组件'})
    importScripts('./runtime/tf-core.min.js','./runtime/tf-backend-wasm.min.js')
    network=await import('./network.js')
    await network.initNetwork(self.tf,progress)
    progress({loading:'模型已就绪',percent:100})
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
      if(level>0&&!h.at(-1).passes)await loadNet(id)
      postMessage({id,result:choose(h,level,evaluate)})
      return
    }
    await loadNet(id)
    if(type==='branches'){
      const {compareLines}=await import('./coach.js')
      postMessage({id,result:compareLines(h,data.p,evaluate)})
      return
    }
    if(type==='compare'){
      const {play}=await import('../engine.js')
      const {describe}=await import('./coach.js')
      const candidate=play(h,data.p),reference=play(h,data.reference)
      if(candidate.error||reference.error)throw Error('无效的比较手')
      const a=evaluate([...h,candidate]),b=evaluate([...h,reference])
      postMessage({id,result:{close:a.score-b.score<=1.5&&a.win-b.win<=.045,clue:'试着'+describe(h,reference).theme+'。'}})
      return
    }
    if(type==='hint'||type==='score'){
      const {guide,deadCandidates}=await import('./coach.js')
      if(type==='hint'){
        postMessage({id,result:guide(h,evaluate)})
      }else{
        const before=h.slice(0,h.length-h.at(-1).passes)
        const estimate=network.predict(before,true)
        postMessage({id,result:deadCandidates(before.at(-1),estimate.ownership)})
      }
      return
    }
    const turns=h.map((s,i)=>i).filter(i=>i>(data.startAt||0)&&h[i].turn!==side&&h[i].last>=0)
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
