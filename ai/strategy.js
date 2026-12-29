import {play,group,around,label} from '../engine.js'

const edge=p=>Math.min(p%19,18-p%19,Math.floor(p/19),18-Math.floor(p/19))
const distance=(p,q)=>Math.abs(p%19-q%19)+Math.abs(Math.floor(p/19)-Math.floor(q/19))

// Rank only moves that pass the same capture, suicide and superko checks as human moves.
export function candidates(h,net,k){
  const s=h.at(-1),order=Array.from(net.logits.keys()).filter(p=>!s.b[p])
  order.sort((a,b)=>net.logits[b]-net.logits[a])
  const result=[]
  for(const i of order){
    const p=i===361?-1:i
    if(p<0&&h.length<60)continue
    const next=play(h,p)
    if(next.error)continue
    result.push({p,next,logit:net.logits[i]})
    if(result.length===k)break
  }
  return result.length?result:[{p:-1,next:play(h,-1),logit:0}]
}
function sample(rows,temp){
  const weights=rows.map(r=>Math.exp((r.logit-rows[0].logit)/temp))
  let r=Math.random()*weights.reduce((v,w)=>v+w,0)
  return rows.find((_,i)=>(r-=weights[i])<=0)||rows[0]
}

// A deliberately short-sighted opponent. It notices immediate captures and
// connections but often follows the last stone instead of taking a big point.
export function beginner(h){
  const {b,turn,last,caps}=h.at(-1)
  let best=-Infinity,choice=-1
  for(let p=0;p<361;p++){
    if(b[p])continue
    const near=around(19,p)
    if(near.every(q=>b[q]===turn))continue
    const s=play(h,p)
    if(s.error)continue
    const captured=s.caps[turn]-caps[turn]
    const libs=group(s.b,p).liberties.size
    const local=last!=null&&last>=0&&distance(last,p)<=3
    let value=Math.random()*5+Math.min(4,captured*2.7)+Number(local)*1.6
    if(near.some(q=>b[q]===turn))value+=.6
    if(!captured&&libs===1)value-=4
    if(edge(p)<2)value-=2-edge(p)
    if(h.length<24&&[2,3].includes(edge(p)))value+=1
    if(value>best){best=value;choice=p}
  }
  return choice
}

// A small policy-guided search. The value stored in each node is always
// from the viewpoint of the player to move in that position.
function search(h,evaluate,limit){
  const root={visits:0,total:0}
  function visit(path,node){
    let value
    if(!node.children){
      const net=evaluate(path)
      value=(net.win*2-1)*.8+Math.tanh(net.score/12)*.2
      const rows=candidates(path,net,node===root?8:5)
      const w=rows.map(r=>Math.exp((r.logit-rows[0].logit)/1.25))
      const sum=w.reduce((v,a)=>v+a,0)
      node.children=rows.map((r,i)=>({...r,prior:w[i]/sum,visits:0,total:0}))
      node.initial=value
    }else{
      let chosen,best=-Infinity
      for(const child of node.children){
        const q=child.visits?-child.total/child.visits:node.initial-.08
        const u=q+1.15*child.prior*Math.sqrt(node.visits)/(1+child.visits)
        if(u>best){chosen=child;best=u}
      }
      if(chosen.p===-1&&chosen.visits){
        value=-chosen.total/chosen.visits
        chosen.total-=value;chosen.visits++
      }else value=-visit([...path,chosen.next],chosen)
    }
    node.total+=value;node.visits++
    return value
  }
  const start=performance.now()
  for(let i=0;i<limit;i++){
    visit(h,root)
    if(i>=3&&performance.now()-start>2500)break
  }
  return root.children.sort((a,b)=>b.visits-a.visits||b.prior-a.prior)[0].p
}
export function choose(h,level,evaluate){
  if(h.at(-1).passes)return -1
  if(level===0)return beginner(h)
  if(level===1&&Math.random()<.47)return beginner(h)
  if(level===4)return search(h,evaluate,18)
  const rows=candidates(h,evaluate(h),[0,18,7,1][level])
  if(rows[0].p===-1)return -1
  return level===3?rows[0].p:sample(rows.filter(r=>r.p>=0),level===1?2.8:1.15).p
}

function explain(before,actual,alt){
  const {turn,b}=before,p=actual.last,q=alt.last
  const gain=alt.caps[turn]-before.caps[turn]
  const facts=[]
  let lesson=18
  const own=group(actual.b,p)
  if(own.liberties.size===1){
    lesson=5
    facts.push('实战这串 '+own.points.size+' 子只剩 '+label(19,[...own.liberties][0])+' 一口气，先看对方能否提掉。')
  }else if(gain===0&&edge(p)<=1&&edge(q)>=2&&b.filter(Boolean).length<40){
    lesson=3
    facts.push('实战贴近边界，向外发展的方向少。'+label(19,p)+' 落下后有 '+own.liberties.size+' 口气，改在 '+label(19,q)+' 有 '+group(alt.b,q).liberties.size+' 口气。布局时多比较三、四线的大场。')
  }
  if(gain){
    lesson=2
    facts.push('改下 '+label(19,q)+' 能立即提掉 '+gain+' 子。')
  }
  else{
    const touching=around(19,q),saved=new Set(),attacked=new Set()
    for(const a of touching){
      if(b[a]===turn&&group(b,a).liberties.size===1&&group(alt.b,q).liberties.size>1)
        for(const v of group(b,a).points)saved.add(v)
      if(b[a]===3-turn&&group(alt.b,a).liberties.size===1)
        for(const v of group(alt.b,a).points)attacked.add(v)
    }
    if(saved.size||attacked.size)lesson=5
    if(saved.size)facts.push('建议手能让被打吃的 '+saved.size+' 子增加到 '+group(alt.b,q).liberties.size+' 口气。')
    else if(attacked.size)facts.push('建议手直接打吃对方 '+attacked.size+' 子，迫使对方权衡救棋与脱先。')
    else if(!facts.length){
      const area=edge(q)<4?(Math.min(q%19,18-q%19)<5&&Math.min(Math.floor(q/19),18-Math.floor(q/19))<5?'角部':'边上'):'中腹'
      if(touching.some(a=>b[a]===turn)){
        lesson=7
        facts.push('建议手与己子相连，连成一串后有 '+group(alt.b,q).liberties.size+' 口气。对比两图中己方的断点。')
      }
      else if(distance(p,q)>7)facts.push('建议把视线移到另一处的'+area+'。对照两种应手，看看实战是否把这个要点留给了对方。')
      else facts.push('两个落点都值得推演。建议手走在'+area+'，落下后有 '+group(alt.b,q).liberties.size+' 口气。比较对手应手后双方的出路。')
    }
  }
  if(lesson===18&&b.filter(Boolean).length>=175){
    lesson=28
    facts.push('收官时还要比较双方先走能改变多少空点。')
  }else if(lesson===18&&b.filter(Boolean).length>=44){
    lesson=distance(p,q)>7?26:23
    facts.push(lesson===26?'脱先前，检查原处的棋能否承受对方连走一手。':'先确认哪块棋需要照应，再决定攻守顺序。')
  }
  return {reason:facts.join(''),lesson}
}

// Evaluate both continuations from the opponent's perspective, on the same
// pre-move history. Avoid calling every non-policy move a mistake.
export function assess(h,actual,evaluate){
  if(actual.last<0)return null
  const options=candidates(h,evaluate(h),2)
  if(options[0].p===actual.last||options[0].p===-1)return null
  const {next:alt,p}=options[0]
  const a=[...h,actual],b=[...h,alt],played=evaluate(a),better=evaluate(b)
  const loss=played.score-better.score,prob=played.win-better.win
  if(loss<1.5||prob<-.015)return null
  return {ply:h.length,p,loss,prob,reply:candidates(b,better,1)[0].p,answer:candidates(a,played,1)[0].p,
    ...explain(h.at(-1),actual,alt)}
}
