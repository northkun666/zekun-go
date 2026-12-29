import {readCards} from './mistake-bank.js'
import {noteTry} from './progress.js'
import {study} from './study.js'
import {stages,order} from './course.js'
import {read,save,btn,icon,$,modal} from './ui.js'
const legacy=read('progress',{ids:[1,0],solved:[[],[]]})
export const db=read('month',{
 day:!legacy.ids[0]&&!legacy.solved[0].length?0:Math.max(0,order.indexOf(legacy.ids[0]+1)),practice:legacy.ids[1],
 placed:legacy.solved[0].map(i=>order.indexOf(i+1)),puzzles:legacy.solved[1],
 notes:{},correct:[],missed:[],reviewed:[],finished:{}
})
export const persist=()=>save('month',db)
export const num=n=>String(n).padStart(2,'0')
export const doneDay=i=>db.placed.includes(i)&&db.correct.includes(i*2)&&db.correct.includes(i*2+1)&&db.reviewed.includes(i)
export const completed=()=>study.filter((_,i)=>doneDay(i)).length
const ten=[
 ['不得贪胜',29,'领先时先补漏洞'],['入界宜缓',25,'先想侵入后的退路'],
 ['攻彼顾我',23,'进攻之前数自己的气'],['弃子争先',13,'送掉一子换取主动'],
 ['舍小就大',26,'衡量救子的代价'],['逢危须弃',26,'识别可以舍弃的残子'],
 ['慎勿轻速',14,'先读完征子的路线'],['动须相应',20,'让拆边的棋相互照应'],
 ['彼强自保',25,'强敌面前先求安定'],['势孤取和',30,'孤棋以联络、做活为先']
]
export const passQuiz=i=>db.correct.includes(i*2)&&db.correct.includes(i*2+1)
export function mark(list,id){
  if(!list.includes(id))list.push(id)
  persist()
}
const units=['落子与数气','连接、死活与计分','手筋与计算','棋形与布局','方向与攻防','取舍与收官']
const checks=[
 ['先看四个角','从空盘出发，认出四颗星位。每下一手，先数自己的气。',0],
 ['完成一次计分','接手最后两手，观察公气 O13，试着标记死子，再比较双方得分。',353],
 ['实战里的最后一气','接手第 241 手，找到既能提子又能救棋的落点。想清楚再请求提示。',240],
 ['从点三三开始','四角各有所属。观察对手挡在哪边，再决定进角后的发展方向。',4],
 ['中盘如何选择方向','接手第 93 手，先找出最需要照应的棋，再比较攻击和防守的价值。',92],
 ['独立下完一局','尝试关闭每手指导。终局后在复盘室比较关键手，隔天重练自己的错题。',null]
]
export function plan(){
 const due=readCards().filter(c=>!c.mastered).length
 const total=completed()
 const next=doneDay(db.day)?study.findIndex((_,i)=>!doneDay(i)):db.day
 const dates=new Set(Object.values(db.finished))
 $('#plan').innerHTML=`<div class="schedule">
   <div class="summary-head"><div><div class="kicker">泽坤围棋　/　学习计划</div><h1>三十天学围棋</h1><p>每天约 20–30 分钟，每十天一次实战检验。目标是独立下完一盘十九路，并学会复盘。</p></div>
   <div class="stats paper"><div><em>${total}</em> / 30 天　·　已打卡 ${dates.size} 天</div><div class="track"><span style="width:${100*total/30}%"></span></div>
    ${next>=0?`<a class="primary" href="#day-${next+1}">${total?'继续':'开始'}第 ${next+1} 天 ${icon('arrow')}</a>`:'<a class="primary" href="#review">进入复盘室</a>'}
    ${btn('mistakes','错题回练 · '+db.missed.length,'reset','outline')}</div></div>
   <div class="pathways">
     <a class="paper" href="#demo">${icon('demo',24)}<div><b>看一盘完整示范</b><small>355 手 · 9 个关键阶段</small></div>${icon('right')}</a>
     <a class="paper" href="./play/#coach">${icon('hint',24)}<div><b>跟 AI 下完全盘</b><small>每手提示 · 预演 · 数棋</small></div>${icon('right')}</a>
     <a class="paper" href="#drills">${icon('puzzle',24)}<div><b>实战错题</b><small>${due?'还有 '+due+' 题待练':'复盘后自动收录'}</small></div>${icon('right')}</a>
   </div>
   <div class="stage-list">${stages.map((stage,g)=>`<section class="paper stage">
    <div class="kicker">${stage.name}篇　/　第 ${10*g+1}–${10*g+10} 天</div>
    <h2>${stage.title}</h2><p>${stage.goal}</p>
    ${study.slice(g*10,g*10+10).map((d,j)=>{
      const i=10*g+j
      const unit=Math.floor(i/5),[exam,task,move]=checks[unit]
      return `${j%5===0?'<h3 class="unit-title">'+units[unit]+'<small>'+study.slice(i,i+5).filter((_,k)=>doneDay(i+k)).length+' / 5</small></h3>':''}
      <a href="#day-${i+1}" class="item ${i===db.day?'chosen':''}"><span>${num(i+1)}</span>${d.title}${doneDay(i)?icon('check'):i===db.day?'<small>学习中</small>':icon('right',15)}</a>
      ${j%5===4?`<a class="checkpoint" href="./play/#${move===null?'ai':'follow-'+move}"><b>实战 · ${exam} ${icon('arrow',15)}</b><small>${task}</small></a>`:''}`
    }).join('')}</section>`).join('')}</div>
   <section class="paper classics"><h2>围棋十诀</h2><p>选一句棋诀，回到对应棋形，看看什么时候适用。</p>
     <div>${ten.map(([idea,n,how])=>`<a href="#day-${n}"><strong>${idea}</strong><span>${how}</span><small>第 ${n} 天</small></a>`).join('')}</div>
   </section>
   <p class="footnote">打卡条件为亲手完成例题、答对两道自测、完成复盘任务。学习记录只保存在这个浏览器。没有连续打卡要求，可按自己的节奏补课。</p>
  </div>`
}
export function mistakes(){
 modal('错题回练',db.missed.length?`<p class="summary">重新答对后自动移出。点击问题，回到当日自测。</p>`+db.missed.map(k=>btn('retryQuiz-'+k,'第 '+(Math.floor(k/2)+1)+' 天 · '+study[Math.floor(k/2)].quiz[k%2].prompt,'','item missed')).join(''):'<p>目前没有待回练的错题。自测答错的题目会自动收在这里。</p>')
}
export function quizHTML(i,j,pick){
 const q=study[i].quiz[j],key=i*2+j
 const correct=pick!==null&&q.options[pick]===q.answer
 return `<div class="quiz"><h3>${j+1} / 2　${q.prompt}</h3>${q.options.map((v,k)=>btn('answer-'+k,'<span>'+String.fromCharCode(65+k)+'</span>'+v,'','answer '+(pick===k?(correct?'yes':'no'):''))).join('')}
   <p role="status" class="feedback">${pick===null?db.correct.includes(key)?'本题已答对，可以再次练习。':'选择一项，看看判断依据。':(correct?'答对了。':'再想想。')+q.reason}</p></div>`
}
export function answer(i,j,k){
 const key=i*2+j,q=study[i].quiz[j]
 noteTry('q'+key,i+1,q.options[k]===q.answer)
 if(q.options[k]===q.answer){
  db.missed=db.missed.filter(x=>x!==key)
  mark(db.correct,key)
 }else{
  db.correct=db.correct.filter(x=>x!==key)
  mark(db.missed,key)
 }
}
export function recap(i){
 const d=study[i]
 return `<div class="recap"><h3>${icon('flag')} 今日任务</h3><p>${d.work}</p>
   <textarea maxlength="1400" id="notes" placeholder="写下你的发现，自动保存在这台设备…" aria-label="当天的复盘笔记"></textarea>
   <div class="row small-links">${btn('trial','自由试下','grid')}${btn('line','参考变化','demo')}${i>=9?'<a href="./play/" target="_blank" rel="noopener">去实战 ↗</a>':''}<a href="#review">复盘室</a></div>
   <p class="fine">${db.placed.includes(i)?'✓ 例题已完成':'请先亲手完成例题'}　·　${passQuiz(i)?'✓ 自测已通过':'请答对两道自测'}</p></div>`
}
