import {chapters,lessons,setup} from './lessons.js'
import {puzzles,topics,variant} from './puzzles.js'
import {index,play,count,label,group,nameOf} from './engine.js'
import {$,icon,stone,btn,renderBoard,modal,toast,close,header,read,save,bind,boardExtras,clickStone} from './ui.js'

const memory=read('progress',{ids:[0,0],solved:[[],[]]})
const total=[lessons.length,puzzles.length]
const num=v=>String(v).padStart(2,'0')
let mode,id,q,h,step,rotation,hint,wrong,error,done,auto,busy,pending,forget,inspect
const solved=m=>memory.solved[m].length
function enter(){
  mode=Number(location.hash==='#practice')
  document.title='泽坤围棋 · '+['互动课堂','棋力训练'][mode]
  header(mode)
  load(memory.ids[mode]||0)
}
function load(next,rot=0){
  clearTimeout(pending);clearTimeout(forget);close()
  id=next;rotation=rot
  q=mode?variant(id,rotation):lessons[id]
  h=setup(q);step=0
  wrong=error=inspect=null;hint=busy=done=auto=false
  memory.ids[mode]=id;save('progress',memory)
  render()
}
function resetTrial(){
  clearTimeout(forget);wrong=null;error=null;inspect=null
}
const current=value=>Array.isArray(value)?value[Math.floor(step/2)]:value
function draw(animate=false){
  const s=h.at(-1)
  const target=!busy&&!done&&(hint||q.guide||auto)?index(q.n,q.line[step]):null
  renderBoard(s,{animate,wrong,target:inspect?null:target,inspect,canPlay:!busy&&!done&&!auto,owners:done&&q.area?count(s).owners:null})
}
function move(p,byDemo=false){
  if(done||busy||(auto&&!byDemo))return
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
    if(!auto&&!memory.solved[mode].includes(id)){
      memory.solved[mode].push(id);save('progress',memory)
    }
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
  if(step===0||auto){load(id,rotation);return}
  step=2*Math.floor((step-1)/2);h=h.slice(0,setup(q).length+step)
  busy=done=hint=false;render()
}
function render(animate=false){
  draw(animate)
  const pos=Math.floor(step/2)+1, len=Math.ceil(q.line.length/2)
  const end=id===total[mode]-1
  const topic=mode?topics[Math.floor(id/3)]+'训练':chapters[Math.floor(id/5)]
  const note=inspect?('这块'+inspect.color+'棋有 '+inspect.points.size+' 颗子，共 '+inspect.liberties.size+' 口气。青色圆点标出了它的气。'):done?q.win:busy?'白棋正在应手，请观察棋形变化。':error||(hint?current(q.hint):current(q.task))
  const state=inspect?'观察棋形':done?(auto?'演示结束':'挑战成功'):busy?'白棋应手':error?'再想一想':hint?'落子提示':mode?'解题目标':'动手试一试'
  const action=done&&auto?'自己试试':end?(mode?'查看成绩':'进入训练'):mode?'下一题':'下一课'
  const previous=mode?'上一题':'上一课'
  $('#tools').innerHTML=`<div class="whose">${stone(busy?2:1)}${done?(auto?'演示结束':'已完成'):busy?'白棋落子':'黑棋落子'}</div>
    <div class="row">${btn('undo','悔棋','undo','',step===0)}${btn('reset','重置','reset')}<b></b>${boardExtras()}</div>`
  $('#panel').innerHTML=`
    <div class="eyebrow"><div class="lesson-tag"><span>${topic}</span><i></i>第 ${num(id+1)} ${mode?'题':'课'}</div>${btn('menu',mode?'题目列表':'课程目录','list','catalog')}</div>
    <div class="intro"><h1>${q.title}</h1>
    <p>${q.desc.replace(/「(.*?)」/g,'<strong>「$1」</strong>')}</p></div>
    <div class="exercise ${error?'retry':done?'won':''}">
      <div class="row"><h3>${icon(done?'check':hint?'hint':'target',21)}${state}</h3>
      ${len>1?`<small>第 ${Math.min(pos,len)} / ${len} 步</small>`:mode?btn('rotate','转动棋形','shuffle','rotate'):''}</div>
      <p role="status">${note}</p>
      <div class="row helps">${done?btn('reset','再练一次','reset'):btn('hint',hint?'收起提示':'查看提示','hint','',auto||busy)}<i></i>${btn('demo',auto&&!done?'停止演示':'落子演示','demo')}</div>
    </div>
    <div class="bottom"><div class="progress-label"><span>${mode?'训练':'课程'}进度</span><span><em>${num(id+1)}</em> / ${total[mode]}</span></div>
      <div class="track"><div style="width:${100*(id+1)/total[mode]}%"></div></div>
      <div class="steps">${btn('prev',previous,'back','outline',id===0)}${btn('next',action+icon('arrow',19),'','primary')}</div>
    </div>`
}
function catalog(m=mode){
  const data=m?puzzles:lessons, per=m?3:5
  const completed=memory.solved[m]
  modal(m?'训练题目':'课程目录',`<p class="summary">已独立完成 ${solved(m)} / ${total[m]} ${m?'题':'课'} · 可以自由选择${m?'题目':'课程'}</p>`+
    (m?topics:chapters).map((title,g)=>`<div class="category"><h3>${num(g+1)}　${title}</h3>`+data.slice(g*per,(g+1)*per).map((l,j)=>{
      const k=g*per+j,active=m===mode&&id===k
      return btn('pick-'+m+'-'+k,`<span>${num(k+1)}</span> ${l.title}${completed.includes(k)?icon('check'):active?'<small>当前</small>':icon('right',15)}`,'','item'+(active?' chosen':''))
    }).join('')+'</div>').join(''))
  $('dialog .chosen')?.scrollIntoView({block:'nearest'})
}
function progress(){
  modal('学习进度',`<p class="summary">进度保存在当前浏览器中。独立答对最后一步后记为完成，观看演示不会计入。</p>`+
   ['互动课堂','棋力训练'].map((t,m)=>`<button class="progress-link" data-act="catalog-${m}"><span>${t}</span><em>${solved(m)} / ${total[m]}</em>${icon('right')}<span class="track"><span style="width:${100*solved(m)/total[m]}%"></span></span></button>`).join('')+
   '<a class="primary" href="./play/">去双人对弈 '+icon('arrow')+'</a>')
}
bind(move,a=>{
  if(a==='menu')catalog()
  if(a==='progress')progress()
  if(a==='hint'){resetTrial();hint=!hint;render()}
  if(a==='demo'){
    const cancel=auto&&!done
    load(id,rotation)
    if(!cancel){auto=true;render();pending=setTimeout(demoStep,840)}
  }
  if(a==='reset')load(id,rotation)
  if(a==='rotate')load(id,(rotation+1)%4)
  if(a==='undo')undo()
  if(a==='prev'&&id>0)load(id-1)
  if(a==='next'){
    if(done&&auto)load(id,rotation)
    else if(id<total[mode]-1)load(id+1)
    else if(!mode)location.hash='practice'
    else progress()
  }
  if(a.startsWith('catalog-'))catalog(Number(a.at(-1)))
  if(a.startsWith('pick-')){
    const [,m,k]=a.split('-').map(Number)
    if(m!==mode){memory.ids[m]=k;location.hash=m?'practice':''}
    else load(k)
  }
})
window.addEventListener('hashchange',enter)
enter()
