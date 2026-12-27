import {lessons} from './lessons.js'
import {index, label} from './engine.js'
export const topics = ['提子','救棋','手筋','死活']
const puzzle = (title,black,white,line,task,hint,win) =>
  ({title,n:9,black,white,line:line.split(' '),task,hint,win})
const practice = i => ({...lessons[i-1],guide:false})
export const puzzles = [
  puzzle('边线追击','B6 B5 A4 G3','A6 A5 D4 C7','A7','吃掉贴着左边线的两颗白子。','看白棋能沿着边线向哪里走。','棋盘边缘不算气。两颗白子共用的最后一口气已被堵住。'),
  puzzle('弯三的缺口','C6 D6 E5 E4 D3 B5','C5 D5 D4 G6','C4','提掉弯成一角的三颗白子。','看三颗白子折角的内侧。','一个空点挨着两颗白子，也只算一口气。'),
  puzzle('一举两得','B5 C6 C4 E6 E4 F5','C5 E5 F3','D5','哪一手可以同时提掉两颗互不相连的白子？','两块棋的最后一口气重合了。','两块棋必须分别数气，最后的气却可能是同一个点。'),
  puzzle('角上突围','A8 A9 C9 F5','A7 B8 C7 G4','B9','救出挤在角里的两颗黑子。','看看最上方的边线。','延伸之后，黑棋多了向外发展的机会。'),
  puzzle('反提解围','C5 E6 F5 E4','E5 B5 C6 C4 G5 F6','D5','左边一颗黑子被打吃了，救它的同时提掉一颗白子。','中央有一颗白子同样只剩一口气。','先吃掉对方，就能把白子原处变成黑棋的气。'),
  puzzle('接住断点','E4 E6 F6 E3','D4 F4 D3 F3 E2 D6 F5','E5','连接上下两块黑棋，救出危险的下方两颗。','下方两子最后的气在上面。','连上后，两个方向的黑棋就可以共享气。'),
  practice(8), practice(13), practice(14),
  practice(11),practice(12),
  puzzle('曲三做活','C6 D6 E6 F6 C5 F5 C4 E4 F4 C3 D3 E3','B6 B5 B4 B3 C7 D7 E7 F7 G6 G5 G4 F3 E2 D2 C2','D5','内侧三个空点拐了一个弯，怎样做出两个独立的眼？','填在弯曲的转角处，将两个端点分开。','和直三一样，曲三的要点也在正中间。')
]

// Rotate the position and its full variation together.
export function variant(i,rot) {
  const q = {...puzzles[i]}
  const rotate = coord => {
    let p = index(q.n,coord)
    for(let j=0;j<rot;j++) p=(p%q.n)*q.n+q.n-1-Math.floor(p/q.n)
    return label(q.n,p)
  }
  if(rot) {
    for(const color of ['black','white']) q[color] = q[color].split(' ').map(rotate).join(' ')
    q.line = q.line.map(rotate)
    q.task = ['提掉目标白子。','救出危险的黑棋。','执黑找出战术要点。','找出决定死活的关键点。'][Math.floor(i/3)]
    q.hint = '棋形旋转后，气的数量没有变化。请看红圈标出的要点。'
    q.win = '换个方向依然正确！回到原题可以重温这手棋的思路。'
  }
  q.desc = ['先找只有一口气的白棋，再确认整块棋是否相连。','找出黑棋中最紧急的一块。除了向外逃，也可以考虑提子。','先计算自己的气，再想一想白棋最有力的应手。','从对方的角度想一想。对手最想抢的点，往往也是你的要点。'][Math.floor(i/3)]
  return q
}
