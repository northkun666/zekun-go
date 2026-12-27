import {start,label,index,nameOf,play} from './engine.js'
import {$,icon,stone,read,save,btn,boardExtras,renderBoard,toast,clickStone} from './ui.js'
const tutorial=[
 ['D4','黑先占左下星，向上边和右边都能发展。'],
 ['Q16','白占对角，保留两条边的方向。'],
 ['Q4','黑两颗星位遥相呼应。下边仍然开阔，尚不能直接算实地。'],
 ['D16','双方先分占四角。现在要决定从哪一侧接近对方。'],
 ['O17','黑从上边小飞挂。观察白棋会从右边守还是从上边夹。'],
 ['R14','白小飞回应，在右侧保留发展空间。'],
 ['K17','黑沿上边拆开。试把它改为其他间距，看看哪里可能被断开。'],
 ['F3','白转到左下挂角，限制黑棋把下边连成一片。'],
 ['C6','黑小飞护角，重视左边。此刻下边仍有很大的空档。'],
 ['J3','白向右展开，让 F3 有同伴。检查白棋是否留给黑棋打入的空间。'],
 ['R6','黑加强右下角。下一处要点在角、边还是中腹？进入试下，摆出你的选择。']
]
let record,seq,cursor,line
export function openReview(demo=false){
 record=demo?null:read('record',null)
 if(record?.n!==19)record=null
 seq=[start(19)]
 for(const p of record?.moves??tutorial.map(x=>index(19,x[0]))){
  const s=play(seq,p)
  if(s.error)break
  seq.push(s)
 }
 line=null;cursor=record?seq.length-1:1
 show()
}
function show(){
 const n=seq.length-1,s=line?.at(-1)??seq[cursor]
 const who=s.last==null?'开局':nameOf(3-s.turn)+'棋 '+(s.last<0?'停一手':label(19,s.last))
 renderBoard(s,{canPlay:!!line})
 $('#tools').innerHTML=`<span class="whose">${stone(s.turn)} ${line?'试下 · '+nameOf(s.turn)+'棋':'第 '+cursor+' 手'}</span><div class="row">${line?btn('revert','撤回','undo','',line.length===cursor+1):''}${boardExtras()}</div>`
 $('#panel').innerHTML=`<div class="eyebrow"><div class="lesson-tag"><span>复盘室</span>十九路</div>
 ${read('record',null)?btn('switch',record?'教学示例':'最近对局','book','catalog'):''}</div>
 <div class="intro"><h1>${line?'变化图':record?'最近一局':'布局示范'}</h1>
 <p>${line?'从第 '+cursor+' 手后另走了 '+(line.length-1-cursor)+' 手，原谱不变。':record?'本机最近结束的对局 · '+new Date(record.date).toLocaleDateString():'跟着这段开局逐手看方向。完成对局后，这里会保留最近一局。'}</p></div>
 <div class="exercise"><h3>${who}</h3><p>${line?'点击空点交替落子，比较不同选择。':!cursor?'黑先，想一想第一手要放在哪个角。':record?'看对手上一手的目的。回退一步，再试一个你当时考虑过的落点。':tutorial[cursor-1][1]}</p>
 <input type="range" id="seek" min="0" max="${n}" value="${cursor}" aria-label="回看第几手" ${line?'disabled':''}>
 <div class="row playback">${btn('backward','上一手','left','',!!line||!cursor)}<small>${cursor} / ${n}</small>${btn('forward','下一手','right','',!!line||cursor===n)}</div></div>
 <textarea maxlength="2000" id="notes" aria-label="棋局复盘笔记" placeholder="第几手想改？如果重来，你会怎么下？"></textarea>
 <div class="steps">${btn('branch',line?'返回原谱':'从这里试下','grid','outline')}<a href="#lesson" class="primary">回到课堂</a></div>`
 const key=record?'review-'+record.date:'review-demo'
 $('#notes').value=read(key,'')
 $('#notes').oninput=e=>save(key,e.target.value)
 $('#seek').onchange=e=>{cursor=Number(e.target.value);show();$('#seek').focus({preventScroll:true})}
}
export function reviewMove(p){
 if(!line){toast('选择「从这里试下」，就可以另摆变化');return}
 const next=play(line,p)
 if(next.error){toast(next.error);return}
 line.push(next);clickStone(next.turn===1);show()
}
export function reviewAction(a){
 if(a==='switch')return openReview(!!record)
 if(a==='backward')cursor--
 else if(a==='forward')cursor++
 else if(a==='branch')line=line?null:seq.slice(0,cursor+1)
 else if(a==='revert'&&line.length>cursor+1)line.pop()
 else return
 show()
}
