import test from 'node:test'
import assert from 'node:assert/strict'
import {makeClock,switchClock,remaining,flagFall,timeLabel,validClock} from '../play/clock.js'
import {dayKey,offsetDay,monday,skillOf,assistance,suggestions,tallies,daily,trends} from '../progress.js'
import {weeklySet} from '../assessment.js'
import {guide,compareLines,endCheck} from '../ai/coach.js'
import {setup} from '../lessons.js'
import {start,play,index,sgf} from '../engine.js'

test('Cross into byo-yomi, consume multiple periods, reset the partial one, never refund a lost one',()=>{
 const c=makeClock({minutes:1,seconds:10,periods:3})
 assert.ok(validClock(c))
 switchClock(c,1,false,100)
 assert.equal(timeLabel(remaining(c,1,100)),'01:00')
 assert.equal(remaining(c,1,60100).extra,10000)
 assert.deepEqual(remaining(c,1,75600),{main:0,extra:4500,left:2})
 switchClock(c,2,true,75600)
 assert.deepEqual(remaining(c,1,78000),{main:0,extra:10000,left:2})
 assert.equal(remaining(c,2,78000).main,57600)
 switchClock(c,1,true,78000)
 assert.equal(remaining(c,1,97999).left,1)
 assert.equal(remaining(c,1,98000).left,0)
})
test('Pause and sync preserve elapsed time. A timeout finishes the game exactly once',()=>{
 const game={clock:makeClock({minutes:0,seconds:5,periods:2}),rev:2}
 switchClock(game.clock,2,false,1000)
 switchClock(game.clock,0,false,2500)
 assert.equal(remaining(game.clock,2,90000).extra,3500)
 switchClock(game.clock,2,false,90000)
 assert.equal(flagFall(game,98499),false)
 assert.equal(flagFall(game,98500),true)
 assert.equal(flagFall(game,98501),false)
 assert.equal(game.result,'黑胜（白超时）')
 assert.equal(game.rev,3)
 assert.match(sgf([start(19)],game.result),/RE\[B\+T\]/)
 assert.ok(!makeClock({minutes:0,seconds:0,periods:5}))
 assert.ok(!validClock({...game.clock,players:[null,null,null]}))
})
test('Every rotating weekly set has a legal, graded question pair in each subject',()=>{
 for(let i=0;i<60;i++){
   const set=weeklySet(offsetDay('2026-01-05',7*i))
   assert.equal(set.length,10)
   for(const [j,q] of set.entries()){
     assert.equal(q.skill,j%5)
     assert.equal(skillOf(q.lesson),j%5)
     assert.ok(q.prompt&&q.reason)
     if(q.example){
       const h=setup(q.example),s=play(h,index(q.example.n,q.answer))
       assert.ok(!s.error)
     }else assert.ok(q.options.includes(q.answer))
   }
 }
})
test('Calendar days use local time across month and year boundaries',()=>{
 assert.equal(dayKey(new Date(2025,0,1,23,59)),'2025-01-01')
 assert.equal(monday(new Date(2025,0,1)),'2024-12-30')
 const log={'2025-01-01':{q:2,d:-2,p:5}}
 const activity=daily(log,{0:'2024-12-31'},[],'2025-01-02')
 assert.equal(activity.streak,2)
 assert.equal(activity.current.questions,0)
 const {points,radar}=trends(log)
 assert.equal(points[0].value,67)
 assert.deepEqual(radar[3],[1,2])
 assert.deepEqual(radar[0],[0,0])
})
test('Exclude passes, opponents, inherited moves and same-device games from personal denominators',()=>{
 const a=assistance([1,2,3,-1,5,6,7],1,2,{0:3,2:1,3:3,6:3})
 assert.deepEqual(a,{turns:3,help:2,exact:1})
 const games=[{...a,side:1,result:'黑胜 2.5 点',mode:'ai'},{side:2,result:'白胜（黑认输）',mode:'shared'}]
 assert.deepEqual(tallies(games),{...a,rated:1,wins:1})
 const rec=suggestions([{lesson:5},{lesson:5},{lesson:3,mastered:true}],[0,1],[9])
 assert.equal(rec[0].lesson,5)
 assert.equal(rec[0].game,2)
 assert.ok(!rec.some(x=>x.lesson===3))
})
test('Two clues do not reveal the coordinate, branches share the original board and remain legal',()=>{
 const h=[start(19,'C5 D6 E5','D5')]
 const evaluate=h=>{
   const logits=new Float32Array(362)
   logits[index(19,'D4')]=20
   return {logits,score:h.at(-1).last===0?6:1}
 }
 const hint=guide(h,evaluate)
 assert.ok(hint.clues.every(c=>!/[A-HJ-T]\d/.test(c)))
 assert.match(hint.clues[0],/左下角/)
 const r=compareLines(h,0,evaluate)
 assert.equal(r.difference,5)
 assert.equal(r.mine[0].p,0)
 assert.equal(r.line[0].p,index(19,'D4'))
 for(const line of [r.line,r.mine]){
   const seq=h.slice()
   for(const {p} of line){const s=play(seq,p);assert.ok(!s.error);seq.push(s)}
 }
 assert.equal(h[0].b[index(19,'D5')],2)
 assert.match(endCheck(h)[1][1],/一口气/)
 assert.throws(()=>compareLines(h,index(19,'D5'),evaluate))
})
