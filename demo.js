import {modelGame,modelDead} from './game-data.js'
import {replay} from './play/session.js'
import {count,label,nameOf,index,play,group} from './engine.js'
import {describe} from './ai/coach.js'
import {$,btn,icon,stone,boardExtras,renderBoard,read,save,toast} from './ui.js'

const chapters=[
 [1,'抢占四角','先在四个角落子，观察哪两颗子能配合。'],
 [5,'角地与外势','看一方进角后，另一方从哪边挡，外面的棋朝哪边发展。'],
 [47,'攻守次序','每回合先检查上一手有没有造成威胁，再决定应战还是转身。'],
 [93,'中腹联络','中腹没有边界可以依靠，优先看弱棋之间怎么接应。'],
 [151,'补断与转换','别只追着对方走。比较接回自己的棋和攻击对方，哪个更急。'],
 [183,'收束边界','逐段比较双方先走的结果。边界未定时，局部仍会发生战斗。'],
 [241,'提子与反击','数清双方最后几口气，看看一手能否同时提子和救棋。'],
 [314,'最后的交换','沿边走一圈，再看中腹有无遗留的断点和公气。'],
 [355,'停手与数棋','两次停手后还要标死子。观察右上方的公气 O13。']
]
let seq,at,timer,branch=0
const coord=p=>p<0?'停一手':label(19,p)
export function closeDemo(){clearInterval(timer);timer=null}
export function openDemo(){
 closeDemo()
 seq??=replay({n:19,host:1,moves:modelGame})
 const stored=read('demo-step',1)
 jump(Number.isInteger(stored)?stored:1)
}
function jump(n){
 at=Math.min(Math.max(n,1),modelGame.length)
 branch=0
 if(at===modelGame.length)closeDemo()
 save('demo-step',at)
 draw()
}
function draw(){
 const end=at===modelGame.length,current=seq[at],color=3-current.turn
 const part=chapters.findLastIndex(c=>c[0]<=at)
 const [,topic,goal]=chapters[part]
 let s=current,mark=null,dead=[],{theme,why,lesson}=describe(seq.slice(0,at),current)
 if(end){
   mark=index(19,'O13')
   lesson=10
   if(!branch){
     dead=modelDead
     const score=count(s,dead)
     theme='双活 · '+score.result
     why='按图中标出的死子计，黑 '+score.scores[1]+' 点，白含贴目 '+score.scores[2]+' 点。O13 是双方都不能轻易填的公气，留空且双方都不计分。'
   }else{
     const initial=seq.slice(0,-2)
     if(initial.at(-1).turn!==branch)initial.push(play(initial,-1))
     const a=play(initial,mark),last=[...group(a.b,mark).liberties][0]
     const b=play([...initial,a],last)
     const n=b.caps[a.turn]-a.caps[a.turn]
     theme=nameOf(branch)+'填公气的后果'
     why=nameOf(branch)+'下 O13 后，整块棋只剩 '+coord(last)+' 一口气。'+nameOf(a.turn)+'下在那里就能提掉 '+n+' 子。两边都不先动，就能共存。'
     s=a;mark=last
   }
 }
 renderBoard(s,{canPlay:false,animate:!end,target:mark,dead,owners:dead.length?count(s,dead).owners:null})
 $('#tools').innerHTML=`<span class="whose">${stone(branch||color)} ${branch?'试填 O13':'第 '+at+' 手 · '+coord(current.last)}</span><div class="row">${btn('demo-play',timer?'暂停':'连播','demo','',end)}${boardExtras()}</div>`
 $('#panel').innerHTML=`
  <div class="eyebrow"><div class="lesson-tag"><span>全局示范</span>十九路 · ${at} / 355</div><a href="#plan" class="catalog">学习计划 ${icon('right',15)}</a></div>
  <div class="intro"><h1>${topic}</h1><p>${goal}</p></div>
  <div class="milestones">${chapters.map(([n,title],i)=>btn('chapter-'+n,title,'',i===part?'picked':'')).join('')}</div>
  <div class="advice"><h3>${theme}</h3><p>${why}</p>
   ${end?'<div class="row variation">'+['看计分','黑填 O13','白填 O13'].map((t,i)=>btn('what-'+i,t,'',i===branch?'picked':'')).join('')+'</div>':'<a class="atlas-link" href="#atlas-'+lesson+'">相关棋理 '+icon('arrow',15)+'</a>'}
  </div>
  <div><input type="range" id="seek" aria-label="示范第几手" min="1" max="355" value="${at}">
    <div class="playback">${btn('demo-back','上一手','left','',at===1)}<small>本机模型自弈</small>${btn('demo-next','下一手','right','',end)}</div></div>
  <div class="steps">${btn('demo-begin','从头看','reset','outline')}<a href="./play/#follow-${Math.min(at-1,353)}" class="primary">接手练习 ${icon('arrow',15)}</a></div>`
 $('#seek').onchange=e=>{closeDemo();jump(+e.target.value)}
}
export function demoAction(a){
 const playing=!!timer
 closeDemo()
 if(a==='demo-play'&&!playing)timer=setInterval(()=>jump(at+1),3300)
 if(a==='demo-begin')jump(1)
 else if(a==='demo-back'||a==='demo-next')jump(at+(a==='demo-back'?-1:1))
 else if(a.startsWith('chapter-'))jump(+a.slice(8))
 else if(a.startsWith('what-')){branch=+a.slice(5);draw()}
 else draw()
}
export const demoMove=()=>toast('点「接手练习」，就能从这里开始下棋')
