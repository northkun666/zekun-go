import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {replay} from '../play/session.js'
import {start,play,index,label,count,group} from '../engine.js'
import {guide,phaseOf,describe,deadCandidates} from '../ai/coach.js'
import {modelGame,modelDead} from '../game-data.js'
import {mergeCards,restoreCard,validCard} from '../mistake-bank.js'
import {packet,unpack} from '../play/direct.js'
const point=c=>index(19,c)
const states=moves=>replay({moves,n:19,host:1})
const full=states(modelGame)
test('Six network chunks reproduce the original model exactly',()=>{
 const files=Array.from({length:6},(_,i)=>readFileSync(new URL('../ai/parts/g170-'+i+'.bin',import.meta.url)))
 assert.ok(Buffer.concat(files).equals(readFileSync(new URL('../ai/g170.bin',import.meta.url))))
})
test('Complete annotated game, terminal score and shared liberty demonstration',()=>{
 assert.equal(modelGame.length,355)
 assert.equal(full.at(-1).passes,2)
 for(let i=1;i<full.length;i++){
   const note=describe(full.slice(0,i),full[i])
   assert.ok(note.why.length>10&&note.theme&&note.lesson>0&&note.lesson<=30)
 }
 assert.deepEqual([1,68,255,356].map(n=>phaseOf(full.slice(0,n))),[0,1,2,3])
 assert.equal(count(full.at(-1),modelDead).result,'黑胜 48.5 点')
 for(const [skip,total] of [[0,23],[1,26]]){
   const h=full.slice(0,354+skip)
   const s=play(h,point('O13'))
   const g=group(s.b,s.last)
   assert.equal(g.liberties.size,1)
   const r=play([...h,s],[...g.liberties][0])
   assert.equal(r.caps[s.turn]-s.caps[s.turn],total)
 }
})
test('Three-ply teaching line is legal, explains a capture, skips occupied points and leaves history unchanged',()=>{
 const h=full.slice(0,241),key=h.at(-1).key
 const result=guide(h,seq=>{
   const logits=new Float32Array(362)
   logits[seq.at(-1).last]=20
   logits[modelGame[seq.length-1]]=10
   return {logits}
 })
 assert.equal(result.line.length,3)
 assert.equal(label(19,result.line[0].p),'L10')
 assert.match(result.line[0].why,/3 子/)
 assert.match(result.line[0].why,/4 子/)
 assert.equal(h.length,241)
 assert.equal(h.at(-1).key,key)
 const pass=guide(full.slice(0,354),()=>({logits:Float32Array.from({length:362},(_,i)=>i)}))
 assert.equal(pass.line.length,1)
 assert.equal(pass.line[0].p,-1)
})
test('Dead stone guidance is conservative and treats a chain as a unit',()=>{
 const s=start(19,'A1 A2','D4',1)
 const ownership=new Float32Array(361)
 ownership[point('A1')]=-.97;ownership[point('D4')]=.88
 assert.deepEqual(deadCandidates(s,ownership),[point('D4')])
 ownership[point('A2')]=-.9
 assert.equal(deadCandidates(s,ownership).length,3)
 assert.equal(deadCandidates({...s,turn:2},ownership).length,0)
})
test('Review cards retain the full prefix, never duplicate on reload and preserve learning status',()=>{
 const note={ply:3,p:point('Q4'),loss:5,lesson:3,reason:'比较两边'}
 const record={date:123,side:1,moves:['D4','Q16','A1'].map(point)}
 const cards=mergeCards([],record,[note,note])
 assert.equal(cards.length,1)
 assert.ok(validCard(cards[0]))
 cards[0].mastered=true
 assert.deepEqual(mergeCards(cards,record,[note]),cards)
 assert.deepEqual(restoreCard(cards[0]),states(record.moves.slice(0,2)))
 assert.equal(mergeCards([],{...record,side:2},[note]).length,0)
 assert.equal(mergeCards([],record,[{...note,p:point('Q16')}]).length,0)
})
test('Turn transfer preserves all 355 moves, rejects illegal points, altered prefixes and moves after passes',()=>{
 assert.deepEqual(unpack(packet(modelGame)).moves,modelGame)
 assert.deepEqual(unpack(packet([360,0,-1]),[360,0]).moves,[360,0,-1])
 assert.throws(()=>unpack(packet([1,2,3]),[3,4]))
 assert.throws(()=>unpack(packet([1,2,3]),[1]))
 assert.throws(()=>unpack(packet([1,1])))
 assert.throws(()=>unpack(packet([-1,-1,0])))
 assert.throws(()=>unpack('ZKG.__'))
 assert.throws(()=>unpack('ZKG.A'))
})
