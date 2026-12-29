import {btn,icon,read,save,modal,close,paintBoard,toast} from './ui.js'
import {db,doneDay} from './learning.js'
import {study} from './study.js'
import {setup} from './lessons.js'
import {label,index,play} from './engine.js'
import {readCards} from './mistake-bank.js'
import {dayKey,offsetDay,monday,archived,tallies,daily,skills,noteTry,trends,suggestions} from './progress.js'
import {weeklySet} from './assessment.js'
import {levels} from './ai/client.js'

const pct=(n,m)=>m?Math.round(100*n/m)+'%':'—'
const short=d=>d.slice(5).replace('-','/')
const goals=[['questions',3,'完成 3 道练习','#practice'],['lessons',1,'完成 1 课打卡','#plan'],['games',1,'下完 1 盘棋','./play/#coach']]
const pages={academy:'成长总览',games:'实战记录',weekly:'每周测验'}
let root,tab,week,tests,attempt,questions,feedback,expanded
function link(href,text,cls=''){
 return '<a class="'+cls+'" href="'+href+'">'+text+icon('right',15)+'</a>'
}
function graph(rows){
 const a=rows.slice(-10)
 if(!a.length)return '<div class="empty-chart">'+icon('chart',30)+'<b>还没有练习记录</b><p>完成课堂自测、专项练习、实战错题或每周测验，查看独立答题的变化。</p>'+link('#weekly','去做测验')+'</div>'
 const x=i=>a.length===1?220:41+355*i/(a.length-1),y=n=>143-n*1.19
 const poly=a.map((r,i)=>x(i)+','+y(r.value)).join(' ')
 return `<svg class="trend" viewBox="0 0 430 175" role="img" aria-label="${a.map(r=>short(r.day)+' 答对 '+r.ok+' / '+r.count).join('，')}">
 <defs><linearGradient id="tint" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".2"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
 ${[0,50,100].map(n=>`<text x="0" y="${y(n)+4}">${n}%</text><path d="M38 ${y(n)}H415" class="rule"/>`).join('')}
 ${a.length>1?`<polygon points="41,143 ${poly} 396,143" fill="url(#tint)"/><polyline points="${poly}" stroke="currentColor" stroke-linejoin="round" stroke-width="2.6" fill="none"/>`:''}
 ${a.map((r,i)=>`<circle cx="${x(i)}" cy="${y(r.value)}" r="4.5" fill="currentColor"><title>${short(r.day)} · ${r.ok} / ${r.count}</title></circle>
 ${a.length<6||i%2===0&&i<a.length-2||i===a.length-1?`<text x="${x(i)}" y="165" text-anchor="middle">${short(r.day)}</text>`:''}`).join('')}</svg>
 <div class="trend-note">最近一次　${short(a.at(-1).day)}　答对 ${a.at(-1).ok} / ${a.at(-1).count} 题</div>`
}
function radar(data){
 const angle=i=>2*Math.PI*i/5
 const xy=(i,r)=>[160+Math.sin(angle(i))*r,119-Math.cos(angle(i))*r]
 const ring=vals=>vals.map((r,i)=>xy(i,r).join(',')).join(' ')
 const values=data.map(([ok,n])=>n?ok*82/n:0)
 const score=i=>data[i][1]?pct(...data[i]):'待测'
 return `<svg class="radar" viewBox="0 0 320 232" role="img" aria-label="${skills.map((s,i)=>s+' '+score(i)).join('，')}">
 ${[20.5,41,61.5,82].map(r=>'<polygon class="rule" points="'+ring(skills.map(()=>r))+'"/>').join('')}
 ${skills.map((_,i)=>'<path d="M160 119L'+xy(i,82).join(' ')+'" class="rule"/>').join('')}
 <polygon points="${ring(values)}" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity=".16"/>
 ${skills.map((s,i)=>{
    const [x,y]=xy(i,107),[dx,dy]=xy(i,values[i])
    return `<text x="${x}" y="${y+4}" text-anchor="middle">${s}　${score(i)}</text>`+(data[i][1]?`<circle cx="${dx}" cy="${dy}" r="3.5" fill="currentColor"><title>${data[i][0]} / ${data[i][1]} 题</title></circle>`:'')
 }).join('')}</svg>`
}
function recommendations(){
 const list=suggestions(readCards(),db.missed,tests[week]?.missed)
 const day=study.findIndex((_,i)=>!doneDay(i))
 return `<section class="paper learning-next"><div class="block-title"><h2>接下来练什么</h2>${link('#drills','实战错题')}</div>
 ${list.length?list.map(({lesson:n,game,week,quiz})=>`<a class="lesson-reco" href="#day-${n}"><span>第 ${n} 天<b>${study[n-1].title}</b></span><small>${[game?'实战失误 '+game+' 手':'',week?'周测错 '+week+' 题':'',quiz?'自测错 '+quiz+' 题':''].filter(Boolean).join(' · ')}</small>${icon('right',16)}</a>`).join(''):
  '<p>完成 AI 复盘后，这里会按失误推荐重学的课程。</p>'+link(day<0?'./play/#coach':'#day-'+(day+1),day<0?'独立下一盘':'继续第 '+(day+1)+' 天 · '+study[day].title)}
 </section>`
}
function overview(games){
 const log=read('training',{}),{points,radar:axes}=trends(log)
 const {days,streak,current}=daily(log,db.finished,games)
 const [key,target,description,href]=goals[read('goal',0)]||goals[0]
 const count=current[key],today=dayKey(),complete=count>=target
 const dots=Array.from({length:7},(_,i)=>offsetDay(today,i-6))
 return `<div class="academy-grid"><section class="paper daily-goal">
 <div class="block-title"><div class="kicker">今日目标</div>${btn('set-goal','调整目标','target','catalog')}</div>
 <h2>${complete?'今日目标已完成':description}</h2>
 <div class="daily-line"><span>${complete?description:'今日进度'}</span><b>${count} / ${target}</b></div>
 <div class="track"><span style="width:${Math.min(100,100*count/target)}%"></span></div>
 <div class="daily-line"><b>连续学习 ${streak} 天</b><div class="day-dots">${dots.map(d=>'<i title="'+d+(days[d]?' 已学习':' 未记录')+'" class="'+(days[d]?'yes':'')+'">'+(+d.slice(-2))+'</i>').join('')}</div></div>
 <div class="daily-actions">${link(complete?'#weekly':href,complete?'本周测验':'去完成','primary')}${link('#games','查看实战')}</div></section>
 <section class="paper growth"><div class="block-title"><h2>棋力成长</h2><small>最近 10 个练习日</small></div>
 <p>每日独立首答正确率</p>${graph(points)}</section>
 <section class="paper strengths"><div class="block-title"><h2>五项能力</h2>${link('#weekly','每周测验')}</div>${radar(axes)}
 <p>各项累计首答正确率，未练习的项目显示待测。</p></section>
 ${recommendations()}</div>
 <p class="academy-foot">成长指标用于自我比较，不对应正式段位。统计课堂自测、专项练习、实战错题的每日首答和本周首测。借助提示答对计入练习量，不计独立答对。答题、课程打卡和完成对局均计入连续学习。</p>`
}
function history(games){
 const {wins,rated,turns,help,exact}=tallies(games)
 const stats=[['完成对局',games.length,'最近 100 局'],['个人胜率',pct(wins,rated),wins+' 胜 / '+rated+' 局'],['提示使用率',pct(help,turns),help+' / '+turns+' 手'],['看过落点',pct(exact,turns),exact+' 手含对比']]
 return `<div class="paper stats-strip">${stats.map(([a,b,c])=>'<div>'+a+'<b>'+b+'</b><small>'+c+'</small></div>').join('')}</div>
 <section class="paper archive"><div class="block-title"><h2>历史对局</h2>${link('./play/','去对弈')}</div>
 <p>同屏对弈不计个人胜率。提示统计只计算人机实战中你亲手下的棋，含自动提示，排除接手前的棋谱和停手。</p>
 ${games.length?games.slice(0,expanded?100:8).map(g=>{
   const name=g.mode==='ai'?'人机 · '+levels[g.level]:g.mode==='shared'?'同屏对弈':g.mode==='mail'?'逐手传棋':'在线对弈'
   return `<a class="match-log" href="#review-${g.date}"><div><b>${name} ${g.side===1?'· 执黑':g.side===2?'· 执白':''}</b><small>${new Date(g.date).toLocaleString('zh-CN',{dateStyle:'short',timeStyle:'short'})} · ${g.moves.length} 手</small></div>
   <div><b>${g.result}</b><small>${g.mode==='ai'?'提示 '+pct(g.help,g.turns)+' · ':''}${g.timing}</small></div>${icon('right',17)}</a>`
 }).join(''):'<div class="empty-chart"><b>还没有完成的棋局</b><p>下一盘棋后，在这里打开棋谱或重新做 AI 复盘。</p>'+link('./play/#coach','从陪练开始')+'</div>'}
 ${!expanded&&games.length>8?btn('more-games','展开全部 '+games.length+' 局','','catalog'):''}</section><p class="academy-foot">记录保存在当前浏览器。清除网站数据会删除记录，重要棋局请另存 SGF。</p>`
}
function weekly(){
 const result=tests[week]
 const records=Object.entries(tests).sort(([a],[b])=>b.localeCompare(a))
 const page=attempt?.answers.length||0
 if(!attempt)return `<div class="academy-grid exam-home"><section class="paper"><div class="kicker">${short(week)} — ${short(offsetDay(week,6))}</div>
 <h2>${result?'本周首测 '+result.ok+' / 10':'本周棋力测验'}</h2>
 <p>5 道棋理判断和 5 道实战落子，覆盖五项能力。每周一更新。每周保留首次成绩，重练可以巩固薄弱环节。</p>
 ${btn('take-test',read('attempt',null)?.week===week?'继续本周测验':result?'再练一次':'开始本周测验','arrow','primary')}
 ${result?'<div class="exam-results">'+skills.map((s,i)=>'<span>'+s+' '+result.skills[i]+' / 2</span>').join('')+'</div>':''}</section>
 <section class="paper"><h2>往期记录</h2>${records.length?records.slice(0,12).map(([key,t])=>'<div class="lesson-reco"><span>'+short(key)+' — '+short(offsetDay(key,6))+'</span><b>'+t.ok+' / 10</b></div>').join(''):'<p>完成第一轮后，这里会显示每周首次测验成绩。</p>'}</section></div>${recommendations()}`
 if(page===10&&!feedback){
   const summary=attempt.summary
   return `<section class="paper exam-end"><div class="kicker">${attempt.retry?'本周重练':'本周首测'}</div><h2>答对 ${summary.ok} / 10 题</h2>
    <div class="exam-results">${skills.map((s,i)=>'<span>'+s+' '+summary.skills[i]+' / 2</span>').join('')}</div>
    ${summary.missed.length?'<p>建议回到这些课程再试一次</p>'+[...new Set(summary.missed)].map(n=>link('#day-'+n,'第 '+n+' 天 · '+study[n-1].title)).join(''):'<p>这一轮全部答对。试试独立下一局，再用复盘检验自己的判断。</p>'}
    ${btn('test-exit','返回测验记录','back','outline')}</section>`
 }
 const i=page-(feedback?1:0),q=questions[i]
 return `<section class="paper exam ${q.example?'with-board':''}">
 ${q.example?'<div class="wood"><div id="exam-board" role="group" aria-label="执黑落子"></div></div>':''}
 <div><div class="block-title"><b>${i+1} / 10　${skills[q.skill]}</b>${btn('test-exit','稍后继续','','catalog')}</div>
 <div class="track"><span style="width:${page*10}%"></span></div>
 <h2>${q.example?'执黑 · ':''}${q.prompt}</h2>
 ${q.example?'':q.options.map((v,j)=>btn('choose-'+j,v,'','answer '+(feedback?v===q.answer?'yes':feedback.choice===v?'no':'':''),!!feedback)).join('')}
 ${feedback?'<div class="exam-feedback" role="status"><b>'+(feedback.ok?'答对了':'再想想 · 参考答案 '+q.answer)+'</b><p>'+q.reason+'</p></div>'+btn('test-next',page===10?'查看成绩':'下一题','right','primary'):'<p>请独立作答，提交后显示解析。</p>'}</div></section>`
}
function submit(choice){
 if(feedback||!attempt||attempt.answers.length===10)return
 const i=attempt.answers.length,q=questions[i],ok=choice===q.answer
 feedback={choice,ok}
 attempt.answers.push(ok)
 if(!attempt.retry)noteTry('week'+week+'-'+i,q.lesson,ok)
 if(i===9){
   const summary={skills:skills.map(()=>0),missed:[],ok:attempt.answers.filter(Boolean).length}
   questions.forEach((it,j)=>{if(attempt.answers[j])summary.skills[it.skill]++;else summary.missed.push(it.lesson)})
   attempt.summary=summary
   if(!attempt.retry){tests[week]=summary;save('weeks',tests)}
   save('attempt',null)
 }else save('attempt',attempt)
 render()
}
function setupQuestion(){
 const board=root.querySelector('#exam-board')
 if(!board)return
 const q=questions[attempt.answers.length-(feedback?1:0)]
 const h=setup(q.example),s=h.at(-1)
 paintBoard(board,feedback?.ok?play(h,index(s.n,q.answer)):s,{coords:true,canPlay:!feedback,target:feedback&&!feedback.ok?index(s.n,q.answer):null,animate:feedback?.ok})
 board.onclick=e=>{
   if(feedback)return
   const cell=e.target.closest('[data-p]')
   if(!cell)return
   const p=+cell.dataset.p
   if(s.b[p])return toast('请选一个空点')
   submit(label(s.n,p))
 }
 board.onkeydown=e=>{
   const p=+e.target.dataset.p
   const n=({ArrowLeft:p-1,ArrowRight:p+1,ArrowUp:p-s.n,ArrowDown:p+s.n})[e.key]
   if(n!=null){e.preventDefault();board.querySelector('[data-p="'+n+'"]')?.focus()}
 }
}
function render(){
 const games=archived()
 root.innerHTML=`<div class="academy"><div class="academy-head"><h1>我的棋院</h1>
 <div class="tabs">${Object.entries(pages).map(([k,v])=>'<a href="#'+k+'" '+(k===tab?'class="picked" aria-current="page"':'')+'>'+v+'</a>').join('')}</div></div>
 ${tab==='games'?history(games):tab==='weekly'?weekly():overview(games)}</div>`
 if(tab==='weekly')setupQuestion()
}
export function academy(el,name){
 root=el;tab=name;expanded=false;week=monday();tests=read('weeks',{})
 attempt=null;feedback=null;questions=weeklySet(week)
 render()
}
export function academyAction(a){
 if(a==='set-goal')return modal('每日目标','<p class="summary">选一个适合你的节奏，每天按本地日期重新开始。</p>'+goals.map((g,i)=>btn('goal-'+i,g[2]+(read('goal',0)===i?icon('check'):''),'','item')).join(''))
 if(a.startsWith('goal-')){save('goal',+a.at(-1));close()}
 else if(a==='more-games')expanded=true
 else if(a==='take-test'){
   const stored=read('attempt',null)
   attempt=stored?.week===week?stored:{week,answers:[],retry:!!tests[week]}
 }else if(a==='test-exit'){attempt=feedback=null}
 else if(a==='test-next')feedback=null
 else if(a.startsWith('choose-'))return submit(questions[attempt.answers.length].options[+a.at(-1)])
 else return
 render()
 if(tab==='weekly')root.querySelector('.exam,.exam-end,.exam-home')?.scrollIntoView({block:'nearest'})
}
