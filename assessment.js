import {study} from './study.js'
import {boards} from './course.js'
import {monday} from './progress.js'

// Rotate one concept and one prescribed board task in each of five skills.
// Only self-contained questions are used in the text round.
const pairs=[
  [[34,35,36,37,38,39,40,41,42,43],[18,19,20,21,22]],
  [[10,11,16,17,20,21,29,31],[9,11,16,6,15]],
  [[8,9,12,13,22,45,46,47,48,49,50,51],[5,7,12,17,23,24,25,26]],
  [[2,3,6,7,14,15,26,27,53],[2,4,13,14,27]],
  [[18,54,55,56,57,59],[10,28,29,30]]
]
export function weeklySet(week=monday()){
 const offset=Math.floor(Date.parse(week)/604800000)
 const questions=[],positions=[]
 pairs.forEach(([quiz,board],i)=>{
   const id=quiz[offset%quiz.length],lesson=board[offset%board.length]
   const q=study[Math.floor(id/2)].quiz[id%2]
   const example=boards[lesson-1]
   questions.push({skill:i,lesson:Math.floor(id/2)+1,...q})
   positions.push({skill:i,lesson,example,answer:example.line[0],
     prompt:Array.isArray(example.task)?example.task[0]:example.task,
     reason:example.line.length>1?'从这手开始，进课堂可以接着推演。':example.win})
 })
 return [...questions,...positions]
}
