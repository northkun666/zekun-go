// Points are represented internally by row-major indices. Black is 1, white is 2.
export const letters = 'ABCDEFGHJKLMNOPQRST'
export const nameOf = c => ['', '黑', '白'][c]
export function index(n, coord) {
  const x = letters.indexOf(coord[0]), y = n - Number(coord.slice(1))
  if (x < 0 || x >= n || !Number.isInteger(y) || y < 0 || y >= n) throw Error(coord)
  return y * n + x
}
export const label = (n, p) => letters[p % n] + (n - Math.floor(p / n))
export function around(n, p) {
  const a = []
  if (p >= n) a.push(p-n)
  if (p < n*n-n) a.push(p+n)
  if (p % n) a.push(p-1)
  if (p % n !== n-1) a.push(p+1)
  return a
}
export function group(b, p) {
  const points = new Set([p]), liberties = new Set(), borders = new Set()
  const n = Math.sqrt(b.length)
  for (const q of points) {
    for (const a of around(n, q)) {
      if (b[a] === b[p]) points.add(a)
      else if (!b[a]) liberties.add(a)
      else borders.add(b[a])
    }
  }
  return {points, liberties, borders}
}
export function start(n = 9, black = '', white = '', turn = 1) {
  const b = Array(n*n).fill(0)
  for (const [color, list] of [[1,black],[2,white]]) {
    for (const coord of list.split(/\s+/).filter(Boolean)) {
      const p = index(n,coord)
      if (b[p]) throw Error('重复摆子 ' + coord)
      b[p] = color
    }
  }
  return {n, b, turn, caps:[0,0,0], last:null, passes:0, key:b.join('')}
}
// A history of immutable snapshots also provides undo and positional superko.
export function play(history, p) {
  const prev = history.at(-1)
  const {n, b, turn} = prev, next = 3-turn
  if (p === -1) return {...prev, last:p, turn:next, passes:prev.passes+1}
  if (!Number.isInteger(p) || p<0 || p>=n*n) return {error:'请在棋盘的交叉点上落子。'}
  if (b[p]) return {error:'这里已经有棋子了，请选择空的交叉点。'}
  const board = b.slice(), caps = prev.caps.slice()
  board[p] = turn
  for (const a of around(n,p)) {
    if (board[a] !== next) continue
    const chain = group(board, a)
    if (!chain.liberties.size) {
      caps[turn] += chain.points.size
      for (const q of chain.points) board[q] = 0
    }
  }
  if (!group(board,p).liberties.size) return {error:'禁入点。这一手既不能提子，也没有气。'}
  const key = board.join('')
  if (history.some(s => s.key === key)) return {error:'这里会重现之前的局面。遇到劫，请先到别处落子。'}
  return {n, b:board, turn:next, last:p, passes:0, caps, key}
}
export function count(state, dead = [], komi = 7.5) {
  const b = state.b.slice(), scores = [0,0,komi]
  for (const p of dead) b[p]=0
  const owners = b.slice()
  const seen = new Set()
  for (let p=0;p<b.length;p++) {
    if (b[p]) { scores[b[p]]++; continue }
    if (seen.has(p)) continue
    const {points,borders} = group(b,p)
    const c = borders.size === 1 ? [...borders][0] : 0
    for (const q of points) { seen.add(q); owners[q]=c }
    scores[c] += points.size
  }
  const delta = scores[1]-scores[2]
  return {owners,scores,result:delta===0?'和棋':nameOf(delta>0?1:2)+'胜 '+Math.abs(delta)+' 点'}
}
export function sgf(history, result) {
  const n = history[0].n
  const point = p => p < 0 ? '' : String.fromCharCode(97+p%n,97+Math.floor(p/n))
  const moves = history.slice(1).map(s => ';'+(s.turn===2?'B':'W')+'['+point(s.last)+']').join('')
  const re = result ? 'RE['+ (result==='和棋'?'0': (result[0]==='黑'?'B':'W')+'+'+(result.includes('超时')?'T':result.includes('认输')?'R':parseFloat(result.slice(2)))) +']' : ''
  return '(;GM[1]FF[4]CA[UTF-8]SZ['+n+']KM[7.5]RU[Chinese]AP[ZekunGo:1]'+re+moves+')'
}
