import {play, label, nameOf} from '../engine.js'
import {phases,goals,phaseOf,endCheck} from '../ai/coach.js'
import {compute} from '../ai/client.js'
import {btn,icon,stone,modal} from '../ui.js'

export const guide={mode:'solo',busy:false,error:false,result:null,step:0,epoch:0,stage:0,selecting:false,mine:false}
export const modes={gradual:'渐进陪练',full:'每手指导',local:'局部提示',solo:'独立对弈'}
export function teachingMode(game){
  if(guide.mode!=='gradual')return guide.mode
  const turns=Math.floor((game.moves.length-(game.startAt||0))/2)
  return turns<8?'full':turns<20?'local':'solo'
}
export function modeMenu(game){
 const detail={gradual:'每局前 8 次轮到你时给出落点，第 9–20 次只指方向，之后先独立思考。',full:'自动标出推荐手，适合跟下第一盘。',local:'只提醒观察哪里。需要时逐级展开。',solo:'先自己想，点提示或对比时才分析。'}
 modal('陪练方式','<p class="summary">本局可以随时切换。渐进陪练目前处于「'+modes[teachingMode(game)]+'」。</p>'+Object.keys(modes).map(k=>btn('mode-'+k,'<b>'+modes[k]+'</b><small>'+detail[k]+'</small>'+(guide.mode===k?icon('check'):''),'','mode-option'+(guide.mode===k?' chosen':''))).join(''))
}
export function clearHint(){
  guide.epoch++
  guide.busy=guide.error=guide.selecting=guide.mine=guide.comparing=false
  guide.result=null
  guide.step=guide.stage=0
}
export async function ask(game,refresh,scoring=false,animate=false,stage=1,p=null){
  if(guide.busy)return
  const n=++guide.epoch
  guide.busy=true;guide.error=false;guide.result=null;guide.step=guide.stage=0;guide.selecting=false;guide.comparing=p!=null
  const rev=game.rev
  refresh(animate)
  try{
    const result=await compute({type:scoring?'score':p==null?'hint':'branches',moves:game.moves,side:game.host,p})
    if(n!==guide.epoch||game.rev!==rev)return
    guide.result=scoring?{dead:result}:result
    if(!scoring){
      guide.stage=stage
      if(p!=null){guide.mine=true;guide.step=1}
    }
  }catch{
    if(n!==guide.epoch||game.rev!==rev)return
    guide.error=true
  }
  guide.comparing=guide.busy=false
  refresh()
}
export const currentLine=()=>guide.mine?guide.result.mine:guide.result.line
export function preview(history){
  if(!guide.step)return history.at(-1)
  const h=history.slice()
  for(const {p} of currentLine().slice(0,guide.step))h.push(play(h,p))
  return h.at(-1)
}
export const point=p=>p<0?'停一手':label(19,p)
export function endMenu(history,allowPass){
 modal('收官与停手',endCheck(history).map(([t,d],i)=>'<div class="end-note"><h3>'+ (i+1)+'　'+t+'</h3><p>'+d+'</p></div>').join('')+
   '<p class="fine">以上是棋形检查。只有双方连续停手才进入计分，人机对局中 AI 会配合停手。</p>'+
   (allowPass?'<div class="steps dialog-actions">'+btn('close','回去再看','','outline')+btn('pass-agree','确认停手','check','primary')+'</div>':''))
}
export function hintDialog(){
 const {result,stage}=guide
 const pick=result.line[0]
 const content=stage===3?'<h3>'+pick.theme+'</h3><p>'+pick.why+'</p>':'<p>'+result.clues[stage-1]+'</p>'
 modal(stage===3?'建议'+(pick.p<0?'':'下在 ')+point(pick.p):'第 '+stage+' 级 · '+(stage===1?'观察棋形':'思考方向'),content+'<div class="steps dialog-actions">'+btn('close','自己试下','','outline')+(stage===3?btn('follow','按建议下','check','primary'):btn('next-hint','下一层提示','hint','primary'))+'</div>')
}
export function previewControls(){
  const {mine,step,result}=guide
  const tabs=result.mine?'<div class="tabs compare-tabs">'+btn('branch-mine','我的 '+point(result.mine[0].p),'',mine?'picked':'')+btn('branch-best','AI '+point(result.line[0].p),'',!mine?'picked':'')+'</div>':'<span class="whose">预演变化</span>'
  return '<div class="preview-strip">'+tabs+'<div class="row variation">'+currentLine().map((r,i)=>btn('look-'+(i+1),stone(r.side)+point(r.p),'',i===step-1?'picked':'')).join('')+'</div>'+btn('show-real','回实战','back','catalog')+'</div>'
}
export function guideCard(history,myTurn,scoring){
  const {busy,error,result,step,stage,selecting}=guide
  const phase=phaseOf(history)
  if(scoring){
    const n=result?.dead?.length
    const body=busy?'正在判断棋块的归属…':error?'模型暂不可用，可手动标记。':n==null?'先找能做两眼或接回的棋，双活双方都要保留。确认无法逃脱再点整块死子。':n?'模型认为有 '+n+' 颗可能的死子。应用后请逐块核对，有争议就继续对局。':'暂未发现明显死子，请检查双方眼位后再确认。'
    return '<div class="score-guide"><p>'+body+'</p>'+(n?btn('mark-ai','应用建议','check','catalog'):btn('ask-score',error?'重新分析':'AI 检查死子','hint','catalog',busy))+'</div>'
  }
  const tools=step?'':'<div class="row guide-title"><strong>'+icon('hint',16)+' '+phases[phase]+'</strong>'+
    (myTurn&&!selecting?btn('compare','我想下这里','shuffle','catalog',busy):'')+btn('end-check','收官检查','','catalog')+'</div>'
  if(!myTurn)return tools+'<p class="guide-goal">'+goals[phase]+'</p>'
  if(selecting)return tools+'<div class="advice"><h3>在棋盘上选一手</h3><p>点击空点，比较你和 AI 的想法。选点不会落入实战棋谱。</p></div>'
  if(!result?.line)return tools+'<div class="hint-idle"><p>'+ (error?'暂时无法分析，重试或自己落子。':busy?'正在比较落点和后续应手…':goals[phase])+'</p>'+btn('hint-ai',error?'重试':busy?'思考中':'一级提示','hint','outline',busy)+'</div>'
  if(stage<3)return tools+'<div class="advice"><h3><b>'+stage+' / 3</b>'+(stage===1?'观察棋形':'思考方向')+'</h3><p>'+result.clues[stage-1]+'</p><div class="row variation"><small>可以直接落子</small>'+btn('next-hint',stage===1?'再给点思路':'看推荐落点','right','play-suggested')+'</div></div>'
  const line=currentLine(),pick=line[step?step-1:0]
  const headline=step?nameOf(pick.side)+' '+point(pick.p):'建议'+(pick.p<0?'':'下在 ')+point(pick.p)
  let compare=''
  if(step&&result.mine){
    const d=result.difference,same=result.mine[0].p===result.line[0].p
    const note=same?'和 AI 选在同一点。':Math.abs(d)<1?'双方选点估分接近。':(d>0?'AI 推荐手':'你的选点')+'估计多得 '+Math.abs(d)+' 点。'
    compare='<div class="line-estimate"><b>'+(guide.mine?'我的选点':'AI 推荐')+' · '+point(line[0].p)+'</b><p class="fine">'+note+' 仅供参考。</p></div>'
  }
  return tools+`<div class="advice">${compare}
    <h3><b>${headline}</b>${pick.theme}</h3>
    <p>${pick.why}</p>
    ${step?'':
      `<div class="row variation">${pick.p<0?'<small>可先确认双方死活</small>':btn('look-1','预演 '+line.length+' 手','demo')}${btn('follow',pick.p<0?'停一手':'按建议下','check','play-suggested')}</div>`}
  </div>`
}
