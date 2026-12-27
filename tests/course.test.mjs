import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,replay} from '../play/session.js'
import {index,group,play,count} from '../engine.js'
import {lines,playLine} from '../lines.js'
import {study} from '../study.js'
import {setup} from '../lessons.js'

test('Online and shared-screen matches accept only 19 by 19',()=>{
  assert.equal(replay(fresh())[0].b.length,361)
  for(const n of [9,13]){
    assert.throws(()=>fresh(n))
    assert.throws(()=>replay({...fresh(),n}))
  }
})
test('Three stages, 30 original explanations, 60 unambiguous questions',()=>{
  assert.equal(study.length,30)
  assert.equal(new Set(study.map(d=>d.title)).size,30)
  assert.equal(new Set(study.flatMap(d=>d.quiz.map(q=>q.prompt))).size,60)
  for(const stage of ['入门','进阶','高级'])assert.equal(study.filter(d=>d.stage.name===stage).length,10)
  for(const d of study){
    assert.equal(d.quiz.length,2)
    for(const q of d.quiz){
      assert.ok(q.reason&&q.options.includes(q.answer))
      assert.equal(new Set(q.options).size,3)
    }
  }
})
test('Every teaching position is valid and both paths can be played to completion',()=>{
  assert.equal(lines.length,30)
  for(const [i,d] of study.entries()){
    const q=d.board,h=setup(q)
    const b=h.at(-1).b
    b.forEach((v,p)=>{if(v)assert.ok(group(b,p).liberties.size,d.title)})
    assert.equal(q.line.length%2,1)
    if(Array.isArray(q.task))assert.equal(q.task.length,(q.line.length+1)/2)
    for(const coord of q.line){
      const next=play(h,index(q.n,coord))
      assert.ok(!next.error,d.title+' '+coord)
      h.push(next)
    }
    const path=playLine(i)
    assert.ok(path.length>=2)
    assert.ok(path.every(m=>m.comment))
    assert.equal(path.length,lines[i].length-2)
  }
})
test('Variation outcomes agree with the written explanations',()=>{
  const final=n=>playLine(n-1).at(-1).s
  assert.deepEqual(final(6).caps,[0,1,1])
  assert.deepEqual(final(9).caps,[0,1,14])
  assert.deepEqual(count(final(10)).scores,[7,37,44.5])
  assert.deepEqual(final(13).caps,[0,3,1])
  assert.ok(group(final(14).b,index(9,'E8')).liberties.size>=3)
  assert.deepEqual(final(15).caps,[0,0,3])
  const h=setup(study[14].board)
  for(const move of ['F6','D3','E4'])h.push(play(h,index(9,move)))
  assert.deepEqual(h.at(-1).caps,[0,3,0])
  assert.deepEqual(final(16).caps,[0,0,1])
  assert.deepEqual(final(17).caps,[0,2,0])
  assert.deepEqual(final(23).caps,[0,0,3])
  assert.deepEqual(final(26).caps,[0,0,2])
  assert.deepEqual(final(27).caps,[0,1,1])
  assert.deepEqual(count(final(30)).scores,[17,172,179.5])
})
