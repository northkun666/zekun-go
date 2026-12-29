import {around,group,label,play} from '../engine.js'
import {candidates} from './strategy.js'

const xy=p=>[p%19,Math.floor(p/19)]
const distance=(p,q)=>Math.max(Math.abs(p%19-q%19),Math.abs(Math.floor(p/19)-Math.floor(q/19)))
const coord=p=>label(19,p)
const corners=[0,18,342,360]
const cornerName=['左上','右上','左下','右下']
export const phases=['布局','中盘','收官','计分']
export const goals=[
 '先看四角，再看两边。趁对方还没围牢，选一处能向两边发展的地方。',
 '先数双方弱棋的气，再选攻守方向。每下一手，都想想对手怎么反击。',
 '逐段检查边界。先走对方必须应的地方，再比较双方都能抢的空点。',
 '检查双方死子，填完公气后再数活子和围空。白棋另加 7.5 点。'
]
export function phaseOf(h){
 const s=h.at(-1)
 if(s.passes>=2)return 3
 const stones=s.b.filter(Boolean).length
 if(h.length<47&&stones<44)return 0
 return stones>=175||h.length>=211||s.passes&&h.length>140?2:1
}
function adjacent(b,p,color){
 const seen=new Set(),groups=[]
 for(const a of around(19,p)){
   if(b[a]!==color||seen.has(a))continue
   const g=group(b,a)
   for(const q of g.points)seen.add(q)
   groups.push({...g,anchor:a})
 }
 return groups
}
const total=gs=>gs.reduce((sum,g)=>sum+g.points.size,0)
function sector(p){
 const [x,y]=xy(p),l=Math.min(x,18-x),t=Math.min(y,18-y)
 const v=y<9?'上':'下',u=x<9?'左':'右'
 return Math.max(l,t)<=5?u+v+'角':Math.min(l,t)<=4?(l<t?u:v)+'边':'中腹'
}
// The first two hints deliberately contain no coordinates or point markers.
export function clues(history,pick){
 const area=pick.p<0?'全盘':sector(pick.p)
 const opening=phaseOf(history)===0
 const hints={
  2:['对方有一串棋已经很紧。它还有几口气？','找出它最后的气，算一算提完后自己的气。'],
  5:['哪一块棋的气最少？先分清是谁有危险。','先试算打吃和逃跑。若能同时延长自己的气、压缩对手的气，优先考虑。'],
  7:['找找相邻但还没连在一起的两块棋。','假设让对方先走，哪一个断点最难补？'],
  12:['附近有两块弱棋，哪处能同时影响它们？','试找一个能同时打吃两块的点，再算对方能救几块。'],
  21:['角里的空间都属于对方了吗？','比较从角内取地和让对方外围走厚的得失。'],
  28:['先检查双方边界，还有哪段没有封住？','分别设想黑先和白先，比较哪些空点会易手。'],
  30:['还有必须救的棋或没收完的边界吗？','核对双方死活和安全的公气。若继续下也不再得分，就可以考虑停手。']
 }
 const fallback=opening?['这里还有多大空间？比较角、边和中腹的效率。','先在容易围地的地方立足，同时给两边留出发展方向。']:
  ['哪块棋需要照应？若对方先走会怎样？','找能兼顾自身安全和限制对方的着手，先算对方最强的应手。']
 const [observe,idea]=hints[pick.lesson]||fallback
 return ['看看'+area+'。'+observe,idea]
}
export function endCheck(h){
 const {b,turn}=h.at(-1),seen=new Set(),atari=[],mixed=[]
 for(let p=0;p<b.length;p++){
   if(!b[p]){
     const colors=around(19,p).map(q=>b[q])
     if(colors.includes(1)&&colors.includes(2))mixed.push(p)
   }else if(!seen.has(p)){
     const g=group(b,p)
     for(const q of g.points)seen.add(q)
     if(g.liberties.size===1)atari.push({p,side:b[p],size:g.points.size})
   }
 }
 atari.sort((a,b)=>Number(b.side===turn)-Number(a.side===turn)||b.size-a.size)
 const danger=atari[0],late=phaseOf(h)>=2
 return [
   ['先看全局',late?'棋盘已较密。若大块棋都已安定，比较双方抢到边界后相差多少点，先走对方必须应的官子。':'还有较大开放区域的可能。先检查弱棋和大场，别急着用一手填自己的空。'],
   ['核对死活',danger?(danger.side===1?'黑':'白')+'棋 '+coord(danger.p)+' 附近的 '+danger.size+' 子只剩一口气。先算能否提子、接回或做眼，一口气也不等于死棋。':'未发现只剩一口气的棋串。仍需检查两只真眼、对杀和双活。'],
   ['再决定停手',mixed.length?'检查 '+mixed.slice(0,3).map(coord).join('、')+' 等黑白相邻的空点。它们未必是可填的公气，先排除双活和劫争。':'未找到紧邻双方的空点。再沿四边检查缺口，若没有安全得分的手段，再停一手。']
 ]
}
export function describe(h,after){
 const {b,turn,caps,last}=h.at(-1),p=after.last
 const phase=phaseOf(h)
 const say=(theme,why,lesson)=>({theme,why,lesson})
 if(p<0)return say('准备数棋','模型倾向停一手。先看边界有没有缺口、公气是否收完，再核对死活。有争议就继续下。',30)
 const own=adjacent(b,p,turn),enemies=adjacent(b,p,3-turn)
 const freed=own.filter(g=>g.liberties.size===1)
 const captures=after.caps[turn]-caps[turn]
 const out=group(after.b,p),libs=out.liberties.size
 const attack=enemies.filter(g=>after.b[g.anchor]&&group(after.b,g.anchor).liberties.size===1)
 const tag=sector(p),pt=coord(p)
 const warn=libs===1?'这串也只剩一气，要防反提。':''
 if(captures){
   const detail=freed.length&&libs>1?'提子时还能救出被打吃的 '+total(freed)+' 子。':'提走后，这串棋有 '+libs+' 口气。'
   return say('收紧最后一气',pt+' 是对方 '+captures+' 子的最后一口气。'+detail+warn,2)
 }
 if(freed.length&&libs>1)return say('救出被打吃的棋',coord(freed[0].anchor)+' 这块只剩 '+pt+' 一口气。'+(own.length>1?'接回同伴':'向外长出')+'后共有 '+libs+' 口气。'+(attack.length?'还同时打吃了对方。':'留意对方能否继续追。'),5)
 if(attack.length){
   const escape=[...group(after.b,attack[0].anchor).liberties][0]
   return say(attack.length>1?'一手双打吃':'打吃，争取先手','压缩对方 '+total(attack)+' 子的气。'+coord(attack[0].anchor)+' 这块只剩 '+coord(escape)+' 一口气。'+(attack.length>1?'比较对方救不同棋块的后果。':'先看它逃跑时能否接回同伴。')+warn,attack.length>1?12:5)
 }
 if(own.length>1)return say('补断点，连成一块','把 '+own.map(g=>coord(g.anchor)).join('、')+' 的棋连起来，合计 '+out.points.size+' 子共享 '+libs+' 口气。若让对手先占这里，两边可能被分开攻。',7)
 if(enemies.length>1)return say('抢占联络点','这里挨着对方 '+enemies.length+' 块不同的棋。先占住，限制它们直接相连。落下后自己有 '+libs+' 口气。'+warn,7)
 const c=corners.findIndex(q=>distance(p,q)<=5)
 const near=b.flatMap((v,q)=>v&&distance(p,q)<=3?[q]:[])
 const ally=near.filter(q=>b[q]===turn),rival=near.filter(q=>b[q]!==turn)
 if(c>=0&&phase<2){
   const corner=corners[c],[x,y]=xy(p),lines=[Math.min(x,18-x)+1,Math.min(y,18-y)+1].sort().join('')
   const star=corner+[60,54,-54,-60][c]
   const local=b.flatMap((v,q)=>v&&distance(q,corner)<=5?[q]:[])
   const where=cornerName[c]+'角'
   if(!local.length){
     const name=({'44':'星位','34':'小目','33':'三三','35':'目外','45':'高目'})[lines]
     const n=corners.filter(k=>!b.some((v,q)=>v&&distance(k,q)<=5)).length
     return say('先占'+where+(name?'的'+name:''),'还有 '+n+' 个空角可选。借两条边围地更省子。'+(lines==='44'?'星位在两条四线上，方便向两边展开。角里的三三仍可被点入。':'先在这里立足，下一步看看邻边还有多大空间。'),3)
   }
   if(lines==='33'&&b[star]===3-turn)return say('点三三，争取角地','对方占了 '+coord(star)+' 星位，角里还有空间。先进去找眼位，观察对手从哪侧挡。代价是可能让对方在外围走厚。',21)
   if(!local.some(q=>b[q]===turn)&&rival.length)return say('挂角，限制对方','靠近'+where+'的 '+coord(rival[0])+'，减少对方从容守角的空间。对方若从一侧夹击，先找退路或进角。',22)
   if(local.every(q=>b[q]===turn)&&ally.length&&!rival.length)return say('照应'+where,'和 '+coord(ally[0])+' 配合，限制对方从这侧进入角里。两颗棋之间还有空隙，下回要看对方能从哪里穿过。',19)
 }
 if(phase===2&&rival.length)return say('收紧'+tag+'的边界','这里距对方 '+coord(rival[0])+' 很近。把这一段先走到，再设想让对方先走，比较两图中哪些空点会易手。'+warn,28)
 if(own.length){
   const n=own[0].liberties.size
   return say('沿'+tag+'长出','与 '+coord(own[0].anchor)+' 相连，整块棋从 '+n+' 口气变为 '+libs+' 口气。'+(libs>n?'多出的出口能减轻被围攻的压力。':'还要看边界和出路，防止走成重棋。')+warn,4)
 }
 if(ally.length&&rival.length)return say('攻守兼顾','一边照应 '+coord(ally[0])+'，一边靠近对方 '+coord(rival[0])+'。先看这两处之间有没有能被切断的空点。'+warn,23)
 if(rival.length)return say('限制对方在'+tag+'展开','对方在 '+coord(rival[0])+' 附近有子。走近这里可以限制它扩张，但周围缺少接应，下一步要留出逃路。'+warn,25)
 if(ally.length)return say('在'+tag+'展开','附近的 '+coord(ally[0])+' 可以相互照应。沿空旷方向扩大活动范围，同时检查两处之间会不会被打入。',20)
 const far=last!=null&&last>=0&&distance(last,p)>6
 return say(far?'脱先，转向'+tag:'抢占'+tag+'的大场',(far?'上一手在 '+coord(last)+'，现在把视线移远。':'')+'这里周围三路内还没有棋子，先手占住能打开新的发展方向。别急着把周围都算成实地。',far?26:18)
}

// A variation uses the exact pre-move history, including ko, without mutating a game.
export function guide(history,evaluate,depth=3){
 const h=history.slice(),line=[]
 for(let i=0;i<depth;i++){
   const pick=candidates(h,evaluate(h),1)[0],next=pick.next
   line.push({p:pick.p,side:h.at(-1).turn,...describe(h,next)})
   h.push(next)
   if(pick.p===-1)break
 }
 return {line,phase:phaseOf(history),clues:clues(history,line[0])}
}
export function compareLines(history,p,evaluate){
 const first=play(history,p)
 if(first.error||p<0)throw Error('请选择合法落点')
 const recommended=guide(history,evaluate)
 const best=recommended.line[0].p
 const line=[{p,side:history.at(-1).turn,...describe(history,first)},...guide([...history,first],evaluate,2).line]
 // The model evaluates from the next player's perspective, so reverse the sign.
 const mine=evaluate([...history,first]).score
 const other=evaluate([...history,play(history,best)]).score
 return {...recommended,mine:line,difference:Math.round((mine-other)*10)/10}
}
export function deadCandidates(state,ownership){
 const seen=new Set(),dead=[]
 for(let p=0;p<361;p++){
   const color=state.b[p]
   if(!color||seen.has(p))continue
   const points=[...group(state.b,p).points]
   points.forEach(q=>seen.add(q))
   const sign=color===state.turn?1:-1
   if(points.every(q=>sign*ownership[q]<-.76))dead.push(...points)
 }
 return dead
}
