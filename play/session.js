import {start,play,count,group,nameOf} from '../engine.js'

export function fresh(n=19,host=1){
  if(n!==19)throw Error('仅支持十九路对局')
  return {n,host,moves:[],rev:0,dead:[],confirm:0,request:0,result:'',final:false,scoring:false}
}
export function replay(g){
  if(g.n!==19||![1,2].includes(g.host)||!Array.isArray(g.moves))throw Error('无效对局')
  const h=[start(g.n)]
  for(const p of g.moves){
    const state=play(h,p)
    if(state.error)throw Error(state.error)
    h.push(state)
  }
  return h
}
// The room owner validates every command, including turn, revision and phase.
export function apply(g,h,who,op,p,local=false){
  const s=h.at(-1)
  if(g.result||![1,2].includes(who))return '本局已经结束'
  if(op==='resign'){
    g.result=nameOf(3-who)+'胜（'+nameOf(who)+'认输）'
    g.request=0;g.scoring=false;g.dead=[]
  }else if(g.request){
    if(who===g.request&&op==='cancel')g.request=0
    else if(who!==g.request&&(op==='yes'||op==='no')){
      if(op==='yes'){g.moves.pop();h.pop()}
      g.request=0
    }else return '请先处理悔棋申请'
  }else if(g.scoring){
    if(op==='mark'){
      if(!Number.isInteger(p)||!s.b[p])return '请点选需要移除的死子'
      const {points}=group(s.b,p)
      g.dead=g.dead.includes(p)?g.dead.filter(v=>!points.has(v)):[...g.dead,...points]
      g.confirm=0
    }else if(op==='agree'){
      if(g.confirm===who)return '等待对方确认'
      if(g.confirm||local){
        g.result=count(s,g.dead).result
        g.scoring=false;g.final=true
      }else g.confirm=who
    }else if(op==='resume'){
      g.scoring=false;g.dead=[];g.confirm=0
      // Discard the two passes that triggered scoring, keeping the same turn.
      g.moves.splice(-2);h.splice(-2)
    }else return '请先确认计分或继续对局'
  }else if(op==='move'){
    if(who!==s.turn)return '还没轮到你'
    const next=play(h,p)
    if(next.error)return next.error
    h.push(next);g.moves.push(p)
    if(next.passes===2)g.scoring=true
  }else if(op==='undo'){
    if(h.length===1)return '棋盘上还没有着手'
    if(local){g.moves.pop();h.pop()}
    else g.request=who
  }else return '当前不能这样操作'
  g.rev++
}
