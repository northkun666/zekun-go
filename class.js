import {setup} from './lessons.js'
import {noteTry} from './progress.js'
import {study} from './study.js'
import {lines,playLine} from './lines.js'
import {boards,stages} from './course.js'
import {db,num,passQuiz,plan,persist,completed,quizHTML,answer,recap,mark,doneDay,mistakes} from './learning.js'
const sections={4:()=>import('./review.js'),5:()=>import('./atlas.js'),6:()=>import('./drills.js'),7:()=>import('./demo.js'),8:()=>import('./welcome.js'),9:()=>import('./academy.js')}
let section,epoch=0
import {puzzles,topics,variant} from './puzzles.js'
import {index,play,count,label,group,nameOf} from './engine.js'
import {$,icon,stone,btn,renderBoard,modal,toast,close,header,bind,boardExtras,clickStone,read,save} from './ui.js'

let mode,id,q,h,step,rotation,hint,wrong,error,done,auto,busy,pending,forget,inspect
let phase,quiz,pick,trial,reference
const puzzleLessons=[2,4,2,5,6,7,12,13,14,9,11,9]
let helped=false
const panel=$('#panel')
// Explicit lesson links and the separate match page always take priority.
if(!location.hash&&!['guide-seen','month','progress','record','demo-step'].some(key=>read(key,null)!=null)){
  history.replaceState(null,'','#guide')
}
async function enter(){
  const current=++epoch
  clearTimeout(pending);clearTimeout(forget);close();trial=null
  document.body.classList.remove('full')
  section?.closeReview?.()
  section?.closeDrills?.()
  section?.closeDemo?.()
  section=null
  const route=location.hash
  const term=/^#atlas(?:-(\d+))?$/.exec(route)
  const drills=/^#drills(?:-(\d+-\d+))?$/.exec(route)
  const old=/^#review-(\d+)$/.exec(route)
  mode=term?5:drills?6:old?4:({'#practice':1,'#plan':3,'#review':4,'#demo':7,'#guide':8,'#academy':9,'#games':9,'#weekly':9})[route]||0
  $('main').hidden=[3,5,8,9].includes(mode);$('#plan').hidden=!$('main').hidden
  if($('#plan').hidden)$('#plan').replaceChildren()
  $('#plan').setAttribute('aria-label',term?'棋理图解':mode===9?'我的棋院':mode===8?'新手指南':'三十天学习计划')
  document.body.classList.toggle('school',mode===0)
  document.title='泽坤围棋 · '+['互动课堂','专项练习','','学习计划','复盘室','棋理图解','实战错题','全局示范','新手指南','我的棋院'][mode]
  header(mode===6?1:mode===7?3:mode)
  document.body.dataset.page=mode
  window.scrollTo(0,0)
  if(sections[mode]){
    const el=$('main').hidden?$('#plan'):panel
    if(!$('main').hidden)$('#tools').replaceChildren()
    el.innerHTML='<p class="section-status" role="status">正在打开…</p>'
    try{
      const next=await sections[mode]()
      if(current!==epoch)return
      section=next
      if(mode===9)return next.academy(el,route.slice(1))
      if(mode===8){
        next.welcome(el)
        save('guide-seen',true)
        return
      }
      if(term)return next.atlas(Number(term[1]))
      if(drills)return next.openDrills(drills[1])
      if(mode===7)return next.openDemo()
      return next.openReview(false,old?Number(old[1]):null)
    }catch(error){
      if(current!==epoch)return
      console.warn('页面加载失败',error.message)
      el.innerHTML='<p class="section-status">暂时打不开此页，请检查网络。<button class="outline">刷新重试</button></p>'
      el.querySelector('button').onclick=()=>location.reload()
      return
    }
  }
  if(mode===3)return plan()
  const target=/^#day-(\d+)$/.exec(route)
  const day=target?Math.min(29,Math.max(0,+target[1]-1)):db.day
  load(mode?db.practice:day)
}
function load(next,rot=0,tab=0){
  clearTimeout(pending);clearTimeout(forget);close()
  id=next;rotation=rot;phase=mode?1:tab;trial=reference=null;quiz=0;pick=null
  helped=false
  q=mode?variant(id,rotation):boards[id]
  h=setup(q);step=0
  wrong=error=inspect=null;hint=busy=done=auto=false
  db[mode?'practice':'day']=id;persist()
  render()
}
function go(i){
  if(mode===1){load(i);return}
  if(location.hash==='#day-'+(i+1))load(i)
  else location.hash='day-'+(i+1)
}
function resetTrial(){
  clearTimeout(forget);wrong=null;error=null;inspect=null
}
const current=value=>Array.isArray(value)?value[Math.floor(step/2)]:value
function draw(animate=false){
  const s=h.at(-1)
  const target=phase<2&&!busy&&!done&&(hint||q.guide||auto)?index(q.n,q.line[step]):null
  renderBoard(s,{animate,wrong,target:inspect?null:target,inspect,canPlay:phase<2&&!busy&&!done&&!auto,owners:done&&q.area?count(s).owners:null})
}
function move(p,byDemo=false){
  if(mode===6)return section?.drillMove(p)
  if(mode===7)return section?.demoMove()
  if(mode===4)return section?.reviewMove(p)
  if(reference){toast('点击「接着试下」可从这一步另摆变化');return}
  if(trial){
    const state=play(trial,p)
    if(state.error){toast(state.error);return}
    trial.push(state);if(p>=0)clickStone(state.turn===1);trialView();return
  }
  if(done||busy||(auto&&!byDemo)||phase>1)return
  if(!mode)phase=1
  const deselect=inspect?.points.has(p)
  resetTrial()
  if(!byDemo&&h.at(-1).b[p]){
    if(!deselect){
      inspect=group(h.at(-1).b,p)
      inspect.color=nameOf(h.at(-1).b[p])
    }
    render()
    return
  }
  const s=play(h,p),answer=index(q.n,q.line[step])
  if(s.error||p!==answer){
    if(mode===1&&!byDemo)noteTry('p'+id,puzzleLessons[id],false)
    wrong=p
    error=s.error||('落在 '+label(q.n,p)+' 是合法的，但还没达到这一步的目标。')
    if(q.pre&&s.error?.includes('重现'))error='这里是劫，不能立刻提回。先在左上角找劫材。'
    render()
    forget=setTimeout(()=>{resetTrial();render()},3000)
    return
  }
  clickStone();h.push(s);step++;hint=false
  if(step===q.line.length){
    done=true
    if(mode===1&&!auto)noteTry('p'+id,puzzleLessons[id],!helped)
    if(!auto)mark(mode?db.puzzles:db.placed,id)
    render(true)
    return
  }
  busy=true;render(true)
  pending=setTimeout(()=>{
    h.push(play(h,index(q.n,q.line[step++])))
    clickStone(true);busy=false;render(true)
    if(auto)pending=setTimeout(demoStep,940)
  },660)
}
function demoStep(){move(index(q.n,q.line[step]),true)}
function undo(){
  clearTimeout(pending);resetTrial()
  if(step===0||auto){load(id,rotation,1);return}
  step=2*Math.floor((step-1)/2);h=h.slice(0,setup(q).length+step)
  busy=done=hint=false;render()
}

function boardTools(){
  $('#tools').innerHTML=`<div class="whose">${stone(busy?2:1)}${done?(auto?'演示结束':'已完成'):busy?'白棋应手':'黑棋落子'}</div>
  <div class="row">${btn('undo','悔棋','undo','',step===0)}${btn('reset','重置','reset')}${btn('trial','试下','shuffle','',busy||auto&&!done)}<b></b>${boardExtras()}</div>`
}
function coaching(){
  const pos=Math.floor(step/2)+1, len=Math.ceil(q.line.length/2)
  const note=inspect?('这块'+inspect.color+'棋有 '+inspect.points.size+' 颗子，共 '+inspect.liberties.size+' 口气。青点是气，再点棋子取消。'):done?q.win:busy?'白棋正在应手，请观察棋形变化。':error||(hint?current(q.hint):current(q.task))
  const state=inspect?'观察棋形':done?(auto?'演示结束':'挑战成功'):busy?'白棋应手':error?'再想一想':hint?'落子提示':mode?'解题目标':'动手试一试'
  return `<div class="exercise ${error?'retry':done?'won':''}">
      <div class="row"><h3>${icon(done?'check':hint?'hint':'target',21)}${state}</h3>
      ${len>1?`<small>第 ${Math.min(pos,len)} / ${len} 步</small>`:mode?btn('rotate','转动棋形','shuffle','rotate'):''}</div>
      <p role="status">${note}</p>
      <div class="row helps">${done?btn('reset','再练一次','reset'):btn('hint',hint?'收起提示':'查看提示','hint','',auto||busy)}<i></i>${btn('demo',auto&&!done?'停止演示':'落子演示','demo')}</div>
    </div>`
}
function render(animate=false){
  draw(animate);boardTools()
  const d=study[id]
  const intro=`<div class="intro"><h1>${mode?q.title:d.title}</h1><p>${q.desc.replace(/「(.*?)」/g,'<strong>「$1」</strong>')}</p></div>`
  const topic=mode?topics[Math.floor(id/3)]+'训练':d.stage.name+'篇'
  const head=`<div class="eyebrow"><div class="lesson-tag"><span>${topic}</span><i></i>第 ${num(id+1)} ${mode?'题':'天'}${mode?'':' · '+d.minutes+' 分钟'}</div>${btn('menu',mode?'题目列表':'课程目录','list','catalog')}</div>`
  if(mode){
    panel.innerHTML=head+'<a class="drill-link" href="#drills">'+icon('puzzle')+' 实战错题 · 针对性练习 '+icon('arrow',16)+'</a>'+intro+coaching()+`<div class="bottom"><div class="progress-label"><span>已解题</span><span><em>${db.puzzles.length}</em> / ${puzzles.length}</span></div>
      <div class="track"><div style="width:${100*db.puzzles.length/puzzles.length}%"></div></div>
      <div class="steps">${btn('prev','上一题','back','outline',id===0)}${btn('next',(done&&auto?'自己试试':id===puzzles.length-1?'查看题目':'下一题')+icon('arrow'),'','primary')}</div></div>`
    return
  }
  const tabs=`<div class="tabs study-tabs">${['棋理','落子','自测','复盘'].map((t,i)=>btn('tab-'+i,t,'',phase===i?'picked':'')).join('')}</div>`
  const top=`<div class="unit"><h1>${d.title}</h1><span>${icon('book',16)} ${d.idea}<a class="atlas-link" href="#atlas-${id+1}">看图解 ${icon('arrow',15)}</a></span></div>`
  let content,caption
  if(phase===0){
    content=top+`<div class="principle"><p>${d.why}</p><p>${d.contrast}</p></div>`
    caption='开始落子'
  }else if(phase===1){
    content=intro+coaching()
    caption=done&&auto?'自己试试':done||db.placed.includes(id)?'进入自测':'查看提示'
  }else if(phase===2){
    content=quizHTML(id,quiz,pick)
    caption=quiz===0?'下一题':'去复盘'
  }else{
    content=recap(id)
    caption=doneDay(id)?(id<29?'下一天':'学习总结'):!db.placed.includes(id)?'补做例题':!passQuiz(id)?'完成自测':'完成打卡'
  }
  const back=phase===2&&quiz===1?'上一题':phase?'上一步':'前一天'
  const see=phase<2?btn('line','推演 · '+lines[id][0]+icon('right',15),'demo','study-line',busy||auto&&!done):''
  const bridge=phase===0?`<div class="course-bridge"><a href="#demo">${icon('demo',17)}全局示范</a><a href="./play/#coach">${icon('hint',17)}AI 带我下 ${icon('arrow',15)}</a></div>`:''
  panel.innerHTML=head+tabs+content+see+bridge+`<div class="steps">${btn('prev',back,'back','outline',!phase&&!id)}${btn('next',caption+icon('arrow'),'','primary',busy||auto&&!done||phase===2&&!db.correct.includes(id*2+quiz))}</div>`
  if(phase===3){
    $('#notes').value=db.notes[id]||''
    $('#notes').oninput=e=>{db.notes[id]=e.target.value;persist()}
  }
}
function referenceView(){
  const {moves,at}=reference
  const row=moves[at],s=row.s
  renderBoard(s,{animate:s.last>=0,canPlay:false})
  $('#tools').innerHTML=`<div class="whose">${stone(3-s.turn)}${nameOf(3-s.turn)}棋 · ${s.last===-1?'停一手':row.coord}</div><div class="row">${btn('line-end','回到课堂','back')}${boardExtras()}</div>`
  panel.innerHTML=`<div class="lesson-tag"><span>参考变化</span>第 ${num(id+1)} 天</div>
  <div class="intro"><h1>${lines[id][0]}</h1><p>${study[id].goal}</p></div>
  <div class="exercise"><h3>第 ${at+1} 手　${nameOf(3-s.turn)}棋${s.last===-1?'停一手':' · '+row.coord}</h3>
  <p role="status">${row.comment}</p><div class="row playback">${btn('line-prev','上一手','left','',!at)}<small>${at+1} / ${moves.length}</small>${btn('line-next','下一手','right','',at===moves.length-1)}</div></div>
  <div class="steps">${btn('branch','接着试下','shuffle','outline')}${btn('line-end','回到课堂','back','primary')}</div>`
}
function trialView(){
  const s=trial.at(-1),moves=trial.length-setup(q).length
  renderBoard(s,{animate:moves>0})
  $('#tools').innerHTML=`<span class="whose">${stone(s.turn)}${nameOf(s.turn)}棋落子</span><div class="row">${btn('trial-undo','撤回','undo','',!moves)}${btn('trial-reset','重置','reset')}${boardExtras()}</div>`
  panel.innerHTML=`<div class="lesson-tag"><span>自由试下</span><i></i>${moves} 手</div>
    <div class="intro"><h1>${mode?q.title:study[id].title}</h1><p>${mode?q.task instanceof Array?q.task[0]:q.task:study[id].work}</p></div>
    <div class="exercise"><h3>黑提 ${s.caps[1]} 子　白提 ${s.caps[2]} 子</h3><p>交替为双方落子，可停一手或撤回。试下不计成绩，退出后恢复原进度。</p><div class="row helps">${btn('trial-pass','停一手','right')}</div></div>
    ${btn('trial-end','退出试下','back','primary')}`
}
function catalog(){
 const data=mode?puzzles:study,per=mode?3:10
 modal(mode?'训练题目':'课程目录',`<p class="summary">${mode?'已完成 '+db.puzzles.length+' / 12 题':'已打卡 '+completed()+' / 30 天　<a href="#plan">查看完整计划 →</a>'}</p>`+
 (mode?topics:stages.map(g=>g.name+' · '+g.title)).map((name,g)=>`<div class="category"><h3>${name}</h3>`+data.slice(g*per,g*per+per).map((item,j)=>{
   const k=g*per+j
   return btn('pick-'+k,`<span>${num(k+1)}</span> ${item.title}${(mode?db.puzzles.includes(k):doneDay(k))?icon('check'):k===id?'<small>当前</small>':icon('right',15)}`,'','item'+(k===id?' chosen':''))
 }).join('')+'</div>').join(''))
 $('dialog .chosen')?.scrollIntoView({block:'nearest'})
}
function switchTab(p){
  if(busy||auto&&!done){load(id,0,p);return}
  phase=p;quiz=0;pick=null;resetTrial();render()
}
function next(){
  if(mode){
    if(done&&auto)load(id,rotation)
    else if(id===puzzles.length-1)catalog()
    else go(id+1)
  }else if(phase===0)switchTab(1)
  else if(phase===1){
    if(done&&auto)load(id,0,1)
    else if(done||db.placed.includes(id))switchTab(2)
    else{resetTrial();hint=true;render()}
  }else if(phase===2){
    if(quiz===0){quiz=1;pick=null;render()}
    else switchTab(3)
  }else if(doneDay(id)){
    if(id<29)go(id+1)
    else location.hash='plan'
  }else if(!db.placed.includes(id))load(id,0,1)
  else if(!passQuiz(id))switchTab(2)
  else{
    const date=new Date()
    db.finished[id]=[date.getFullYear(),date.getMonth()+1,date.getDate()].join('-')
    mark(db.reviewed,id);render()
    toast('第 '+(id+1)+' 天已完成，累计 '+completed()+' / 30 天')
  }
}
bind(move,a=>{
  if(a==='mistakes')return mistakes()
  if(a.startsWith('retryQuiz-')){
    const k=+a.split('-')[1]
    db.day=Math.floor(k/2);persist()
    history.replaceState(null,'','#day-'+(db.day+1));enter()
    phase=2;quiz=k%2;render();return
  }
  if(mode===4)return section?.reviewAction(a)
  if(mode===6)return section?.drillAction(a)
  if(mode===7)return section?.demoAction(a)
  if(mode===9)return section?.academyAction(a)
  if(mode===3||mode===5||mode===8)return
  if(a==='line'){
    clearTimeout(forget);resetTrial()
    reference={moves:playLine(id),at:0};referenceView()
  }
  if(a==='line-prev'){reference.at--;referenceView()}
  if(a==='line-next'){reference.at++;referenceView()}
  if(a==='line-end'){reference=null;render()}
  if(a==='branch'){
    trial=setup(q).concat(reference.moves.slice(0,reference.at+1).map(m=>m.s))
    reference=null;trialView()
  }
  if(a.startsWith('tab-'))switchTab(+a.at(-1))
  if(a.startsWith('answer-')){pick=+a.at(-1);answer(id,quiz,pick);render()}
  if(a==='trial'){clearTimeout(forget);resetTrial();trial=setup(q);trialView()}
  if(a==='trial-pass')move(-1)
  if(a==='trial-undo'){trial.pop();trialView()}
  if(a==='trial-reset'){trial=setup(q);trialView()}
  if(a==='trial-end'){trial=null;render()}
  if(a==='menu')catalog()
  if(a==='hint'){resetTrial();hint=!hint;if(hint)helped=true;render()}
  if(a==='demo'){
    const cancel=auto&&!done
    load(id,rotation,1)
    if(!cancel){auto=true;render();pending=setTimeout(demoStep,840)}
  }
  if(a==='reset')load(id,rotation,1)
  if(a==='rotate')load(id,(rotation+1)%4)
  if(a==='undo'){phase=1;undo()}
  if(a==='prev'){
    if(mode||!phase)go(id-1)
    else if(phase===2&&quiz===1){quiz=0;pick=null;render()}
    else switchTab(phase-1)
  }
  if(a==='next')next()
  if(a.startsWith('pick-'))go(+a.slice(5))
})
window.addEventListener('hashchange',enter)
enter()
