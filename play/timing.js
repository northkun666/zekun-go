import {$,btn,modal,icon,read,save,close} from '../ui.js'
import {makeClock,validConfig,validClock,remaining,switchClock,flagFall,timeLabel,ruleLabel} from './clock.js'

const presets=[[0,10,3],[5,20,3],[30,30,3],[60,60,5]]
let setting=read('timing',null),ticker
if(!validConfig(setting))setting=null
export function timeMenu(){
 const c=setting||{minutes:15,seconds:30,periods:3}
 modal('比赛计时',`<div class="clock-options"><p>双方使用相同的基本用时。进入读秒后，每手在时限内落子可重新读秒，耗尽最后一次即超时判负。</p>
 <div class="time-presets">${presets.map(([min,s,n],i)=>btn('preset-'+i,(min?min+' 分':'纯读秒')+' · '+n+' × '+s+' 秒','','outline')).join('')}</div>
 <form id="time-form"><div class="time-fields">${[['minutes','基本用时（分）',0,180],['periods','读秒次数',1,10],['seconds','每次秒数',1,120]].map(([k,t,min,max])=>`<label>${t}<input type="number" inputmode="numeric" name="${k}" min="${min}" max="${max}" value="${c[k]}" required></label>`).join('')}</div>
 <p class="fine">基本用时填 0 分即为纯读秒。计分、协商悔棋和掉线期间暂停，线上由房主计时。逐手传棋不限时。</p>
 <div class="steps">${btn('no-clock','不限时','','outline')}<button class="primary">使用计时</button></div></form></div>`)
 $('#time-form').onsubmit=e=>{
   e.preventDefault()
   const [minutes,periods,seconds]=[...new FormData(e.target).values()].map(Number)
   const cfg={minutes,periods,seconds}
   if(validConfig(cfg))choose(cfg)
 }
 function choose(value){
   setting=value;save('timing',setting);close()
   const button=$('[data-act=timer]')
   if(button)button.innerHTML=settingContent()
 }
 $('[data-act=no-clock]').onclick=()=>choose(null)
 presets.forEach(([minutes,seconds,periods],i)=>{
   $('[data-act=preset-'+i+']').onclick=()=>choose({minutes,seconds,periods})
 })
}
const settingContent=()=>icon('clock',16)+ruleLabel(setting)+icon('right',14)
export const timerButton=()=>btn('timer',settingContent(),'','timer-button')
export const newClock=()=>makeClock(setting)
export function clockStrip(c){
 return !c?'':'<div class="time-strip" aria-label="双方剩余用时">'+[1,2].map(side=>
   '<div data-clock="'+side+'"><i class="mini s'+side+'"></i><span>'+(side===1?'黑':'白')+'</span><strong></strong><small></small></div>').join('')+'</div>'
}
function refresh(c){
 const now=Date.now()
 for(const el of document.querySelectorAll('[data-clock]')){
   const side=+el.dataset.clock,t=remaining(c,side,now)
   const active=side===c.side
   el.classList.toggle('running',active)
   el.classList.toggle('urgent',active&&!t.main&&t.extra<=10000)
   const text=timeLabel(t),tag=t.main?'基本 · '+c.periods+'×'+c.seconds+'″':t.left?'读秒 × '+t.left:'已超时'
   if(el.querySelector('strong').textContent!==text)el.querySelector('strong').textContent=text
   if(el.querySelector('small').textContent!==tag)el.querySelector('small').textContent=tag
 }
}
export function stopTick(){clearInterval(ticker)}
export function runTick(game,authoritative,onTimeout){
 stopTick()
 const c=game?.clock
 if(!c)return
 refresh(c)
 if(c.side)ticker=setInterval(()=>{
   if(authoritative&&flagFall(game)){stopTick();onTimeout();return}
   refresh(c)
 },180)
}
// Send a snapshot of both budgets, not a deadline on the host's wall clock.
export function clockCopy(c,paused=false){
 if(!c)return null
 const now=Date.now()
 return {...c,side:paused?0:c.side,at:now,players:[null,remaining(c,1,now),remaining(c,2,now)]}
}
export function receivedClock(c){
 return validClock(c)?{...c,at:Date.now()}:null
}
export function alignClock(g,playing,moved=false,now=Date.now()){
 if(!g?.clock)return
 switchClock(g.clock,playing&&!g.result&&!g.scoring&&!g.request?1+g.moves.length%2:0,moved,now)
}
