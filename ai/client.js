export const levels=['新手','初级','进阶','强手','高手']
let worker,pending,serial=0,timer
function stop(){
  signal(null)
  clearTimeout(timer)
  worker?.terminate()
  worker=null
}
export function cancelAI(){
  serial++
  stop()
  pending?.reject(new Error('取消计算'))
  pending=null
}
function failure(){
  stop()
  pending?.reject(new Error('本机计算未完成'))
  pending=null
}
function watchdog(){
  clearTimeout(timer)
  timer=setTimeout(failure,90000)
}
export function compute(data,progress){
  if(pending)cancelAI()
  return new Promise((resolve,reject)=>{
    if(!worker){
      worker=new Worker(new URL('./worker.js',import.meta.url))
      worker.onerror=e=>{if(e.currentTarget===worker)failure()}
      worker.onmessage=({data})=>{
        if(!pending||data.id!==serial)return
        if(data.error)return failure()
        if(data.progress){
          watchdog()
          if(data.progress.loading)signal(data.progress)
          else pending.progress?.(data.progress)
          return
        }
        clearTimeout(timer)
        signal(null)
        const done=pending
        pending=null
        done.resolve(data.result)
      }
    }
    pending={resolve,reject,progress}
    watchdog()
    worker.postMessage({...data,id:++serial})
  })
}
function signal(detail){
  window.dispatchEvent(new CustomEvent('zkgo:loading',{detail}))
}
