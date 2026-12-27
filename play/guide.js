import {play, label, nameOf} from '../engine.js'
import {phases,goals,phaseOf} from '../ai/coach.js'
import {compute} from '../ai/client.js'
import {btn,icon,stone} from '../ui.js'

export const guide={auto:false,busy:false,error:false,result:null,step:0,epoch:0}
export function clearHint(){
  guide.epoch++
  guide.busy=guide.error=false
  guide.result=null
  guide.step=0
}
export async function ask(game,refresh,scoring=false,animate=false){
  if(guide.busy)return
  const n=++guide.epoch
  guide.busy=true;guide.error=false;guide.step=0
  const rev=game.rev
  refresh(animate)
  try{
    const result=await compute({type:scoring?'score':'hint',moves:game.moves,side:game.host})
    if(n!==guide.epoch||game.rev!==rev)return
    guide.result=scoring?{dead:result}:result
  }catch{
    if(n!==guide.epoch)return
    guide.error=true
  }
  guide.busy=false
  refresh()
}
export function preview(history){
  if(!guide.step)return history.at(-1)
  const h=history.slice()
  for(const {p} of guide.result.line.slice(0,guide.step))h.push(play(h,p))
  return h.at(-1)
}
const point=p=>p<0?'停一手':label(19,p)
export function guideCard(history,myTurn,scoring){
  const {auto,busy,error,result,step}=guide
  const phase=phaseOf(history)
  const bar='<div class="journey">'+phases.map((name,i)=>'<span class="'+(i===phase?'here':i<phase?'past':'')+'">'+name+'</span>').join('')+'</div>'
  if(scoring){
    const n=result?.dead?.length
    const body=busy?'正在判断棋块的归属…':error?'模型暂不可用，可手动标记。':n==null?'点选死子，检查方块标出的归属。对死活没把握时，可以继续对局。':n?'模型认为有 '+n+' 颗可能的死子。应用后请逐块核对，可点击棋子修改。':'暂未发现明显死子，请检查双方眼位后再确认。'
    return bar+'<div class="score-guide"><p>'+body+'</p>'+(n?btn('mark-ai','应用建议','check','catalog'):btn('ask-score',error?'重新分析':'AI 检查死子','hint','catalog',busy))+'</div>'
  }
  const pick=result?.line[step?step-1:0]
  const toggle='<button type="button" role="switch" aria-label="每手自动指导" aria-checked="'+auto+'" class="coach-switch'+(auto?' on':'')+'" data-act="guide-toggle">'+(auto?'每手指导':'按需提示')+'</button>'
  const row='<div class="row guide-title"><strong>'+icon('hint',18)+' AI 陪练</strong>'+toggle+'</div>'
  if(!myTurn)return bar+row+'<p class="guide-goal">'+goals[phase]+'</p>'
  if(!pick){
    return bar+row+'<div class="hint-idle"><p>'+ (error?'模型加载中断，可以重试或自己落子。':busy?'正在比较落点和后续应手…':goals[phase])+'</p>'+btn('hint-ai',error?'重新请求':busy?'思考中':'请求提示','hint','outline',busy)+'</div>'
  }
  const line=result.line
  const headline=step?nameOf(pick.side)+' '+point(pick.p):'建议'+(pick.p<0?'':'下在 ')+point(pick.p)
  return bar+row+`<div class="advice">
    <h3><b>${headline}</b>${pick.theme}</h3>
    <p>${pick.why}</p>
    ${step?`<div class="row variation">${btn('show-real','回实战','back')}${line.map((r,i)=>btn('look-'+(i+1),stone(r.side)+point(r.p),'',i===step-1?'picked':'')).join('')}</div>`:
      `<div class="row variation">${pick.p<0?'<small>可先确认双方死活</small>':btn('look-1','预演 '+line.length+' 手','demo')}${btn('follow',pick.p<0?'停一手':'按建议下','check','play-suggested')}</div>`}
  </div>`
}
