import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {start,play,index,group,count} from '../engine.js'
import {encode} from '../ai/network.js'
import {choose,assess} from '../ai/strategy.js'
import {topics,diagram} from '../atlas-data.js'

const at=coord=>index(19,coord)
const net=(p,score=0,win=.5)=>{
  const logits=new Float32Array(362).fill(-30)
  logits[p]=10
  return {logits,score,win}
}

test('All 30 illustrated lessons contain two reproducible positions, valid marks and explanations',()=>{
  assert.equal(topics.length,30)
  for(const [i,[name,tags,meaning,why,trap,figures]] of topics.entries()){
    assert.ok(name&&tags&&meaning&&why&&trap)
    assert.equal(figures.length,2)
    for(const f of figures){
      const {s,red,teal,owners,caption}=diagram(i+1,f)
      assert.ok(caption.length)
      assert.equal(s.b.length,s.n**2)
      for(const p of [...red,...teal])assert.ok(Number.isInteger(p)&&p>=0&&p<s.b.length)
      if(f[5])assert.ok(s.b[index(s.n,f[5])])
      if(owners)assert.deepEqual(owners,count(s).owners)
      for(const [p,c] of s.b.entries())if(c)assert.ok(group(s.b,p).liberties.size>0)
    }
  }
  const fig=(day,i)=>diagram(day,topics[day-1][5][i])
  assert.equal(fig(2,0).teal.size,1)
  assert.equal(fig(2,1).s.b[index(9,'E5')],0)
  assert.equal(fig(16,1).s.b[index(9,'G6')],0)
  assert.deepEqual(count(fig(30,0).s).scores.slice(1),[171,178.5])
  assert.deepEqual(count(fig(30,1).s).scores.slice(1),[172,179.5])
})

test('Half precision weights, input encoding, current color, liberties and history',()=>{
  const sizes=JSON.parse(readFileSync(new URL('../ai/g170.json',import.meta.url)))
  const values=Object.values(sizes).reduce((s,shape)=>s+shape.reduce((a,b)=>a*b,1),0)
  assert.equal(readFileSync(new URL('../ai/g170.bin',import.meta.url)).length,values*2)
  const h=[start(19,'E6 D5 F5','E5')]
  const {x,g}=encode(h)
  assert.equal(x.length,361*22)
  assert.equal(x[at('E5')*22+2],1)
  assert.equal(x[at('E5')*22+3],1)
  assert.equal(g[5],-.375)
  h.push(play(h,at('E4')))
  const next=encode(h)
  assert.equal(next.x[at('E4')*22+9],1)
  assert.equal(next.x[at('E4')*22+2],1)
  assert.equal(next.g[5],.375)
  h.push(play(h,-1))
  assert.equal(encode(h).g[14],1)
})

test('All strengths ignore illegal moves, pass for scoring and leave history unchanged',()=>{
  const h=[start(19,'D4','A2 B1')]
  const before=JSON.stringify(h)
  let calls=0
  function fake(){
    calls++
    const result=net(at('D4'))
    result.logits[at('A1')]=9
    result.logits[at('Q16')]=8
    return result
  }
  for(let level=0;level<5;level++){
    calls=0
    const move=choose(h,level,fake)
    assert.notEqual(move,-1)
    assert.ok(!play(h,move).error)
    if(level===0)assert.equal(calls,0)
    if(level===4)assert.ok(calls>2)
    if(level>=3)assert.equal(move,at('Q16'))
    assert.equal(choose([...h,play(h,-1)],level,fake),-1)
    assert.equal(JSON.stringify(h),before)
  }
})

test('Review compares both moves from the same side, reports captures and filters tiny changes',()=>{
  for(const color of [1,2]){
    const walls='D5 F5 E6'
    const h=[start(19,color===1?walls:'E5',color===1?'E5':walls,color)]
    const actual=play(h,at('K10')),better=at('E4')
    const evaluate=path=>path.length===1?net(better):
      path.at(-1).last===better?net(at('D4'),-3,.37):net(at('Q4'),2,.61)
    const note=assess(h,actual,evaluate)
    assert.equal(note.loss,5)
    assert.equal(note.p,better)
    assert.equal(note.reply,at('D4'))
    assert.equal(note.answer,at('Q4'))
    assert.match(note.reason,/提掉 1 子/)
    assert.equal(assess(h,play(h,better),evaluate),null)
    assert.equal(assess(h,actual,()=>net(better)),null)
    assert.equal(assess(h,play(h,-1),evaluate),null)
  }
})
