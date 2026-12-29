import {compute,cancelAI,levels} from './ai/client.js'
import {collect} from './mistake-bank.js'
import {archived} from './progress.js'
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
let record,seq,cursor,line,saved

let active=false,picks=[],rank=0,mode=0,withReply=false,progress='',failed=false,session=0
const principles={2:'气与提子',3:'金角银边',5:'打吃与长气',7:'断点与连接',18:'急所与大场',23:'攻守次序',26:'弃子与先手',28:'官子的出入'}
const coord=p=>p<0?'停一手':label(19,p)
const hasCoach=()=>record?.mode==='ai'&&[1,2].includes(record.side)
export function closeReview(){
 session++
 cancelAI()
 active=false
}
async function analyse(){
 const token=++session
 failed=false
 progress='正在加载本机模型…'
 const memo=read('analysis',null),{date,moves,side,startAt=0}=record
 if(active)report()
 if(!moves.some((v,i)=>v>=0&&i>=startAt&&i%2===side-1))progress=''
 else if(memo?.date===date&&Array.isArray(memo.notes)){
   picks=memo.notes;progress=''
 }else{
   try{
     const update=({done,total,notes})=>{
       if(token!==session)return
       progress='已分析你的 '+done+' / '+total+' 手'
       if(active){
         const status=$('#report-status')
         if(status)status.textContent=progress
         if(notes.length&&status&&!picks.length){picks=notes;report()}
       }
     }
     const results=await compute({type:'review',moves,side,startAt},update)
     if(token!==session)return
     const old=picks[rank]?.ply
     picks=results
     rank=Math.max(0,picks.findIndex(n=>n.ply===old))
     save('analysis',{date,notes:picks})
     progress=''
   }catch{
     if(token!==session)return
     failed=true;progress=''
   }finally{
     if(token===session)cancelAI()
   }
 }
 if(!failed&&picks.length)saved=collect(record,picks)
 if(active)report()
}
function report(){
 const note=picks[rank]
 const title='你执'+nameOf(record.side)+' · '+(levels[record.level]||'人机')+' · 共 '+(seq.length-1)+' 手'
 let position=seq.at(-1),content=''
 if(note){
   const {ply,p,loss,answer}=note,original=seq[ply].last
   const before=seq.slice(0,ply)
   const reply=mode===0?answer:note.reply
   const term=Number(note.lesson)
   const after=mode===0?seq[ply]:play(before,p)
   position=withReply?play([...before,after],reply):after
   content=`<div class="key-moves">${picks.map((r,i)=>btn('note-'+i,'第 '+r.ply+' 手','',rank===i?'picked':'')).join('')}</div>
     <div class="exercise diagnosis">
       <h3>第 ${ply} 手 <small>预计可改善约 ${Math.round(loss)} 点</small></h3>
       <div class="tabs">${btn('actual','实战 '+coord(original),'',mode===0?'picked':'')}${btn('instead','建议 '+coord(p),'',mode===1?'picked':'')}${btn('answer-ai',withReply?'收起应手':'看应手','',withReply?'showing':'')}</div>
       <p id="reason"></p>
       <small>${mode===0?'实战后':'建议后'}对方可能${reply<0?'停一手':'应在 '+coord(reply)}${withReply?' · 已显示':''}</small>
       ${principles[term]?'<a href="#atlas-'+term+'" class="atlas-link">看图解 · '+principles[term]+icon('arrow',15)+'</a>':''}
     </div>`
 }else if(!failed){
   const played=seq.some((s,i)=>i>(record.startAt||0)&&s.turn!==record.side&&s.last>=0)
   content=`<div class="exercise diagnosis"><h3>${progress?'正在逐手比较':played?'没有发现明显失误':'还没有可分析的落子'}</h3>
   <p>${progress?'分别计算你当时的走法与模型建议的走法。可以先回看原谱，分析会继续。':played?'本局没有筛出改善明显的替代手。你可以在原谱里试试自己想过的其他走法。':'在下一局落子后，再来看看可以怎么改进。'}</p></div>`
 }
 const status=failed?'加载未完成，请检查网络后重试。':progress||('已完成 · '+picks.length+' 处值得回看')
 renderBoard(position,{canPlay:false,thinking:!!progress})
 $('#tools').innerHTML=`<span class="whose">${stone(3-position.turn)} ${note?(withReply?'可能的应手':['实战','建议'][mode])+' · '+coord(position.last):'终局'}</span><div class="row">${boardExtras()}</div>`
 $('#panel').innerHTML=`<div class="eyebrow"><div class="lesson-tag"><span>AI 复盘</span>${title}</div></div>
   <div class="report-head"><h1>关键手回看</h1><p id="report-status" role="status">${status}</p></div>
   ${content}
   ${note&&!progress&&!failed?saved?`<a class="drill-link" href="#drills-${record.date}-${note.ply}">${icon('puzzle')} 已存入 ${picks.length} 道错题 · 重练这手 ${icon('arrow',16)}</a>`:'<p class="fine">未能保存错题，请检查本机存储空间。</p>':'<a class="atlas-link" href="#drills">我的实战错题 →</a>'}
   <div class="row small-links"><a href="#academy">按失误选课 ${icon('right',14)}</a><small>最多 6 手 · 本机估算</small></div>
   <div class="steps">${btn('original','逐手回看','reset','outline')}${failed?btn('retry-review','重试','','primary'):note?btn('try-it','从这手前试下','','primary'):'<a class="primary" href="./play/#ai">再来一局</a>'}</div>`
 if(note)$('#reason').textContent=note.reason
}

export function openReview(demo=false,archiveDate=null){
 closeReview();picks=[];rank=mode=0;failed=withReply=false;progress=''
 record=demo?null:archiveDate?archived().find(g=>g.date===archiveDate):read('record',null)
 if(archiveDate&&!record){location.hash='games';return}
 if(record?.n!==19)record=null
 seq=[start(19)]
 for(const p of record?.moves??tutorial.map(x=>index(19,x[0]))){
  const s=play(seq,p)
  if(s.error)break
  seq.push(s)
 }
 line=null;cursor=record?seq.length-1:1
 if(hasCoach()){
   active=true;analyse()
 }else show()
}
function show(animate=false){
 const n=seq.length-1,s=line?.at(-1)??seq[cursor]
 const who=s.last==null?'开局':nameOf(3-s.turn)+'棋 '+(s.last<0?'停一手':label(19,s.last))
 renderBoard(s,{canPlay:!!line,animate})
 $('#tools').innerHTML=`<span class="whose">${stone(s.turn)} ${line?'试下 · '+nameOf(s.turn)+'棋':'第 '+cursor+' 手'}</span><div class="row">${line?btn('revert','撤回','undo','',line.length===cursor+1):''}${boardExtras()}</div>`
 $('#panel').innerHTML=`<div class="eyebrow"><div class="lesson-tag"><span>复盘室</span>十九路</div>
 ${read('record',null)?btn('switch',record?'教学示例':'最近对局','book','catalog'):''}</div>
 <div class="intro"><h1>${line?'变化图':record?location.hash.startsWith('#review-')?'棋谱回看':'最近一局':'布局示范'}</h1>
 <p>${line?'从第 '+cursor+' 手后另走了 '+(line.length-1-cursor)+' 手，原谱不变。':record?'本机记录 · '+new Date(record.date).toLocaleDateString():'跟着这段开局逐手看方向。完成对局后，可在「我的棋院」查看历史棋谱。'}</p></div>
 <div class="exercise"><h3>${who}</h3><p>${line?'点击空点交替落子，比较不同选择。':!cursor?'黑先，想一想第一手要放在哪个角。':record?'看对手上一手的目的。回退一步，再试一个你当时考虑过的落点。':tutorial[cursor-1][1]}</p>
 <input type="range" id="seek" min="0" max="${n}" value="${cursor}" aria-label="回看第几手" ${line?'disabled':''}>
 <div class="row playback">${btn('backward','上一手','left','',!!line||!cursor)}<small>${cursor} / ${n}</small>${btn('forward','下一手','right','',!!line||cursor===n)}</div></div>
 <div class="row small-links"><a href="#drills">我的实战错题 →</a><a href="#demo">355 手完整示范 →</a></div>
 <textarea maxlength="2000" id="notes" aria-label="棋局复盘笔记" placeholder="第几手想改？如果重来，你会怎么下？"></textarea>
 <div class="steps">${btn('branch',line?'返回原谱':'从这里试下','grid','outline')}${hasCoach()?btn('report','AI 复盘','','primary'):'<a href="#lesson" class="primary">回到课堂</a>'}</div>`
 const key=record?'review-'+record.date:'review-demo'
 $('#notes').value=read(key,'')
 $('#notes').oninput=e=>save(key,e.target.value)
 $('#seek').onchange=e=>{cursor=Number(e.target.value);show();$('#seek').focus({preventScroll:true})}
}
export function reviewMove(p){
 if(active)return
 if(!line){toast('选择「从这里试下」，就可以另摆变化');return}
 const next=play(line,p)
 if(next.error){toast(next.error);return}
 line.push(next);clickStone(next.turn===1);show(true)
}
export function reviewAction(a){
 if(a==='report'){active=true;line=null;return report()}
 if(active){
   if(a==='retry-review'){analyse();return}
   if(a==='original'||a==='try-it'){
     active=false
     if(picks[rank])cursor=picks[rank].ply-(a==='try-it'?1:0)
     line=a==='try-it'?seq.slice(0,cursor+1):null
     return show()
   }
   if(a.startsWith('note-')){rank=Number(a.slice(5));mode=0;withReply=false}
   else if(a==='answer-ai')withReply=!withReply
   else if(a==='actual'||a==='instead'){mode=a==='actual'?0:1;withReply=false}
   else return
   return report()
 }
 if(a==='switch')return openReview(!!record)
 if(a==='backward')cursor--
 else if(a==='forward')cursor++
 else if(a==='branch')line=line?null:seq.slice(0,cursor+1)
 else if(a==='revert'&&line.length>cursor+1)line.pop()
 else return
 show(a==='forward')
}
