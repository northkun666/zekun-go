import {btn,icon,paintBoard,clickStone} from './ui.js'
import {start,play,index,group} from './engine.js'
import {topics,groups} from './guide-topics.js'

const steps=[
 ['试试落子','欢迎来到泽坤围棋','棋子要下在两条线的交叉点上。上下左右紧挨棋子的空点叫作「气」。最后一口气被堵住，棋子就要离开棋盘。','你执黑，点红圈 E4 提走中央白子。','去第一课','#day-1'],
 ['跟课学习','每天学会一个要点','学习计划分入门、进阶和高级，每五天有一次实战任务。打开当天课堂，跟着四个环节练习。','点击示例里的四个环节，看看每天该做什么。','看学习计划','#plan'],
 ['AI 陪练','让 AI 带你下完全盘','第一次下十九路，建议执黑，打开「每手指导」。陪练会圈出落点、讲解理由，还能预演后续变化。想独立思考时，切换到「按需提示」。','试试请求提示，看看四角已经被占后，黑棋可以下在哪里。','开始 AI 陪练','./play/#coach'],
 ['好友对弈','选一种合适的联机方式','对弈厅支持在线和同屏下棋。对局结束时，双方各停一手，标记死子后确认得分。想长期保留棋局，离开前记得下载棋谱。','选一项符合你们的情况，看看怎么开局。','进入对弈厅','./play/'],
 ['复盘重练','从自己的棋里找答案','人机对局后打开 AI 复盘，选择关键手，对比实战和建议。分析结束后，值得改进的落子会自动成为实战错题。','试着切换两种走法。正式练习时，不看提示独立答对就能标为已掌握。','看复盘室','#review']
]
const units=[
 ['棋理','先看懂为什么','读当天的棋理。遇到陌生词，点「看图解」对照两幅棋图。'],
 ['落子','自己走一遍','点棋子查看它的气。拿不准时，先看提示或演示，再亲手完成题目。'],
 ['自测','做两道小测验','选完答案就能看到解析。答错的题会放进学习计划里的「错题回练」。'],
 ['复盘','留一句自己的心得','按当天任务试下一遍，记下一个判断。落子和自测完成后，确认复盘并打卡。']
]
const ways=[
 ['各用一台设备','在线对弈','房主创建房间，把邀请链接或房间码发给好友。两人都要保持页面开启。','./play/'],
 ['共用一台设备','同屏对弈','选「同屏对弈」后轮流点击棋盘。黑先白后，棋盘下方会提示轮到谁。','./play/#local'],
 ['房间连不上','交换码直连','双方交换邀请连接码和应答码。同一 Wi-Fi 可勾选「仅局域网」。连接码只发给信任的人。','./play/#direct'],
 ['只能发消息','逐手传棋','黑方先下，复制传棋码发给白方。此后双方每走一手就把新的传棋码发给对方。','./play/#mail']
]
const groupIcons=['book','users','reset','layers']
const pad=n=>String(n).padStart(2,'0')
const exercise=start(9,'C7 F6 D5 E6 F5 G3 C3','C6 E5 G7 F3 D2')
const answer=index(9,'E4')
const opening=start(19,'D4 Q4','Q16 D16')
const action=(a,t,style='')=>`<button type="button" data-tour="${a}" class="${style}">${t}</button>`
const go=(href,text,cls='')=>`<a class="${cls}" href="${href}">${text}${icon('arrow',16)}</a>`
function launch([,,,label,dest]){
  if(dest==='top')return action('top',label+icon('arrow',16))
  if(dest==='music'||dest==='wood'||dest==='quiz')return btn(dest==='quiz'?'mistakes':dest,label+icon('arrow',16))
  if(dest.endsWith('.html'))return '<a href="'+dest+'" download="泽坤围棋-双人版.html">'+label+icon('download',16)+'</a>'
  if(dest==='./play/#coach')return go(dest,label)+go('./play/#ai','人机对弈')
  return go(dest,label)
}
function entry(topic){
 const [,title,subtitle,,,instructions]=topic
 return `<details><summary><span>${title}</span><small>${subtitle}</small>${icon('right',17)}</summary>
  <div class="quick-body">${instructions.map(t=>'<p>'+t+'</p>').join('')}${launch(topic)}</div></details>`
}
export function welcome(el){
 let step=0,unit=0,way=0,caught=false,hinted=false,better=false,category=-1
 el.innerHTML=`<div class="guide-page">
    <div class="walk paper" aria-label="五步体验">
     <div class="walk-head"><div class="walk-kicker">${icon('guide',18)} 新手指南</div>
       <div class="walk-stages" role="group" aria-label="选择体验步骤">${steps.map(([name],i)=>action('step-'+i,'<i>'+(i+1)+'</i>'+name)).join('')}</div>
       <a href="#lesson" class="walk-skip">跳过指南 ${icon('arrow',15)}</a></div>
     <div class="walk-scene"></div>
    </div>
    <div class="quick-head"><h2>功能速查</h2><label>${icon('search',18)}<input type="search" id="guide-search" placeholder="搜功能，如联机、错题、音效" aria-label="搜索功能或问题"></label></div>
    <div class="quick-filters" role="group" aria-label="按功能筛选">${['全部',...groups].map((name,i)=>action('group-'+i,name)).join('')}</div>
    <div class="quick-results"></div>
    <p class="guide-footer">下次点页首的「新手指南」就能重新打开这里。学习记录保存在当前浏览器。</p>
  </div>`
 const page=el.firstElementChild
 const find=s=>page.querySelector(s)
 const search=find('#guide-search')
 function list(){
   const q=search.value.trim().toLowerCase().split(/\s+/)
   let count=0
   find('.quick-results').innerHTML=groups.map((name,i)=>{
     if(category>=0&&category!==i)return ''
     const matches=topics.filter(t=>t[0]===i&&q.every(s=>(name+t.flat().join('')).toLowerCase().includes(s)))
     if(!matches.length)return ''
     count+=matches.length
     return `<section class="quick-group paper"><h3>${icon(groupIcons[i],19)}${name}</h3>${matches.map(entry).join('')}</section>`
   }).join('')||'<div class="quick-empty paper"><p>没找到对应功能，试试换个关键词。</p>'+action('clear','显示全部')+'</div>'
   if(count===1)find('details').open=true
   page.querySelectorAll('.quick-filters button').forEach((b,i)=>b.setAttribute('aria-pressed',i===category+1))
 }
 function mark(){
   page.querySelectorAll('.walk-stages button').forEach((b,i)=>{
     if(i===step)b.setAttribute('aria-current','step')
     else b.removeAttribute('aria-current')
   })
 }
 function renderStep(focus=false){
   mark()
   const [,title,intro,prompt,link,dest]=steps[step]
   const last=step===steps.length-1
   find('.walk-scene').innerHTML=`<div class="walk-copy">
    <div class="walk-number">${pad(step+1)} <span></span> 05</div>
    <h1 tabindex="-1">${title}</h1>
    <p>${intro}</p>
    <div class="walk-note">${icon('hint',19)}<span role="status">${prompt}</span></div>
   </div>
   <div class="walk-visual"></div>
   <div class="walk-actions">${step?action('prev',icon('left',17)+'上一步','walk-prev'):''}
     ${last?go('#lesson','进入课堂','primary'):action('next','下一步'+icon('arrow',16),'primary')}
     ${go(dest,link,'walk-link')}
   </div>`
   visual()
   if(focus)find('h1').focus({preventScroll:true})
 }
 function visual(){
   const v=find('.walk-visual')
   if(step===1||step===3){
     const course=step===1
     const items=course?units:ways,i=course?unit:way
     const [,title,desc,url]=items[i]
     v.innerHTML=`<div class="walk-sampler">
       <div class="walk-sampler-label">${icon(course?'book':'users',18)}${course?'一天的课堂':'你和朋友怎么下？'}</div>
       <div class="walk-options ${course?'':'two-rows'}">${items.map(([name],n)=>action('pick-'+n,name,i===n?'chosen':'')).join('')}</div>
       <div class="walk-outcome" aria-live="polite"><h3>${title}</h3><p>${desc}</p>${url?go(url,'打开'+title):go('#day-1','体验第一课')}</div></div>`
     v.querySelectorAll('.walk-options button').forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
     return
   }
   const isBoard=step===0
   const hint=step===2
   v.innerHTML=`<div class="wood guide-wood"><div id="tour-board" role="group" aria-label="${isBoard?'九路提子体验':'十九路示意棋盘'}"></div></div>
    <div class="walk-caption">${isBoard?action('reset',icon('reset',15)+'重新试一次'):hint?action('hint',icon('hint',16)+(hinted?'收起提示':'请求提示')+' · 示例','guided-hint'):
     action('actual','实战 A1',better?'':'chosen')+action('better','建议 D4',better?'chosen':'')}</div>`
   const board=find('#tour-board')
   if(hint)find('.guided-hint').setAttribute('aria-pressed',hinted)
   if(step===4){
     find('[data-tour=actual]').setAttribute('aria-pressed',!better)
     find('[data-tour=better]').setAttribute('aria-pressed',better)
   }
   const state=isBoard?(caught?play([exercise],answer):exercise):hint?opening:play([start(19)],index(19,better?'D4':'A1'))
   const target=isBoard&&!caught?answer:hint&&hinted?index(19,'R17'):null
   paintBoard(board,state,{target,coords:true,canPlay:isBoard&&!caught,animate:isBoard&&caught||step===4,before:isBoard?exercise:null})
   const status=find('.walk-note span')
   if(!isBoard){
     board.querySelectorAll('button').forEach(b=>{b.tabIndex=-1;b.disabled=true})
     if(hint)status.textContent=hinted?'建议 R17 点三三。白棋占了右上星位，角里仍有空间，黑棋可以进去争取角地。':steps[2][3]
     else status.textContent=better?'D4 是星位，有四口气，还能向两边展开。其他角的星位也值得考虑。':'实战 A1 在角尖，只有两口气。切换到「建议 D4」，看看发展方向有什么不同。'
     return
   }
   status.textContent=caught?'提子成功！白子已经离盘，空出来的 E5 成了黑棋的一口气。':steps[0][3]
   if(caught)return
   const spot=board.querySelector('[data-p="'+answer+'"]')
   board.querySelector('[tabindex="0"]').tabIndex=-1
   spot.tabIndex=0
   board.onkeydown=e=>{
     const p=+e.target.dataset.p
     const next=({ArrowDown:p+9,ArrowUp:p-9,ArrowLeft:p%9?p-1:p,ArrowRight:p%9<8?p+1:p})[e.key]
     if(next!=null){e.preventDefault();board.querySelector('[data-p="'+next+'"]')?.focus()}
   }
   board.onclick=e=>{
     const cell=e.target.closest('[data-p]')
     if(!cell)return
     const p=+cell.dataset.p
     if(p===answer){
       caught=true;clickStone();visual()
       find('[data-tour=next]').focus({preventScroll:true})
     }else{
       status.textContent=exercise.b[p]?'这里已经有棋子了。找到白棋正下方的红圈，在空点落子。':'再看中央白子的上下左右。它只剩下方的 E4 一口气。'
       paintBoard(board,exercise,{target:answer,inspect:group(exercise.b,index(9,'E5')),coords:true})
     }
   }
 }
 function jump(i){
   step=Math.min(steps.length-1,Math.max(0,i))
   renderStep(true)
   if(find('.walk').getBoundingClientRect().top<0)find('.walk').scrollIntoView({block:'start'})
 }
 page.onclick=e=>{
   const control=e.target.closest('[data-tour]')
   if(!control)return
   const a=control.dataset.tour
   if(a==='next'||a==='prev')return jump(step+(a==='next'?1:-1))
   if(a.startsWith('step-'))return jump(+a.slice(5))
   if(a==='top'){window.scrollTo(0,0);return jump(0)}
   if(a==='clear'||a.startsWith('group-')){
     category=a==='clear'?-1:+a.slice(6)-1
     search.value='';list();return
   }
   if(a==='reset')caught=false
   if(a==='hint')hinted=!hinted
   if(a==='actual'||a==='better')better=a==='better'
   if(a.startsWith('pick-')){
     if(step===1)unit=+a.slice(5)
     else way=+a.slice(5)
   }
   visual()
   find('[data-tour="'+a+'"]')?.focus({preventScroll:true})
 }
 search.oninput=()=>{category=-1;list()}
 search.onkeydown=e=>{
   if(e.key==='Enter'){
     const first=find('details')
     if(first){first.open=true;first.querySelector('summary').focus()}
   }
 }
 renderStep()
 list()
}
