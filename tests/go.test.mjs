import test from 'node:test'
import assert from 'node:assert/strict'
import {start,index,play,group,count,sgf,label} from '../engine.js'
import {lessons,setup} from '../lessons.js'
import {puzzles,variant} from '../puzzles.js'
import {fresh,replay,apply} from '../play/session.js'

test('Coordinates round trip on all sizes, skipping I',()=>{
  for (const n of [9,13,19]) for(let p=0;p<n*n;p++) assert.equal(index(n,label(n,p)),p)
  assert.equal(label(19,18),'T19')
})
test('All initial shapes and teaching lines are legal, including the four puzzle orientations',()=>{
  const variants=puzzles.flatMap((_,i)=>Array.from({length:4},(_,r)=>variant(i,r)))
  for(const q of [...lessons,...variants]){
    const h=setup(q)
    assert.equal(q.line.length%2,1)
    const b=h.at(-1).b
    for(let p=0;p<b.length;p++)if(b[p])assert.ok(group(b,p).liberties.size,q.title)
    for(const coord of q.line){
      const next=play(h,index(q.n,coord))
      assert.ok(!next.error,q.title+' '+coord+' '+next.error)
      h.push(next)
    }
    assert.equal(h.at(-1).turn,2)
  }
})
test('Illegal occupancy, suicide, legal capture into a surrounded point',()=>{
  const h=setup(lessons[5])
  assert.match(play(h,index(9,'F4')).error,/禁入点/)
  assert.match(play(h,index(9,'C6')).error,/已经/)
  const state=play(h,index(9,'C5'))
  assert.equal(state.caps[1],1)
  assert.equal(state.b[index(9,'C6')],0)
  assert.equal(h[0].b[index(9,'C6')],2)
})
test('Positional superko rejects an immediate recapture, a ko threat changes the board',()=>{
  const h=setup(lessons[8])
  assert.match(play(h,index(9,'E5')).error,/重现/)
  for(const coord of lessons[8].line)h.push(play(h,index(9,coord)))
  assert.deepEqual(h.at(-1).caps,[0,1,1])
})
test('Ladder, snapback, double atari and shared liberties',()=>{
  for(const [id,caps] of [[13,[0,6,0]],[12,[0,3,1]],[7,[0,1,0]]]){
    const h=setup(lessons[id])
    for(const coord of lessons[id].line)h.push(play(h,index(9,coord)))
    assert.deepEqual(h.at(-1).caps,caps)
  }
  assert.equal(group(setup(lessons[3])[0].b,index(9,'E5')).liberties.size,1)
})
test('Area scoring includes stones, eyes and komi but excludes neutral points',()=>{
  const board=play(setup(lessons[9]),index(9,'D5'))
  assert.deepEqual(count(board).scores,[9,36,43.5])
  assert.deepEqual(count(start()).scores,[81,0,7.5])
})
test('Online turns, mutual undo, both passes, score agreement reset and SGF',()=>{
  const g=fresh(19),h=replay(g)
  const action=(who,op,p)=>apply(g,h,who,op,p)
  assert.ok(action(2,'move',0))
  assert.equal(action(1,'move',0),undefined)
  action(2,'move',9)
  action(1,'undo')
  assert.ok(action(1,'yes'))
  action(2,'yes')
  assert.deepEqual(g.moves,[0])
  action(2,'move',20);action(1,'move',-1);action(2,'move',-1)
  assert.ok(g.scoring)
  action(1,'agree');action(2,'mark',20)
  assert.deepEqual(g.dead,[20]);assert.equal(g.confirm,0)
  action(2,'resume')
  assert.deepEqual(g.moves,[0,20])
  action(1,'move',-1);action(2,'move',-1);action(2,'agree')
  assert.ok(action(2,'agree'));action(1,'agree')
  assert.equal(g.result,'白胜 7.5 点')
  assert.match(sgf(h,g.result),/RE\[W\+7.5\];B\[aa\];W\[bb\];B\[\];W\[\]/)
  assert.ok(action(1,'move',2))
  assert.deepEqual(h,replay(g))
})
