import {start,label,count,nameOf,sgf} from '../engine.js'
import {$,icon,stone,btn,tool,renderBoard,modal,toast,close,header,read,save,bind,boardExtras,clickStone} from '../ui.js'
import {fresh,replay,apply} from './session.js'
import {connect,randomCode,validCode} from './online.js'
import {levels,compute,cancelAI} from '../ai/client.js'

import {guide,guideCard,ask,clearHint,preview} from './guide.js'
import {modelGame} from '../game-data.js'
import {direct,packet,unpack} from './direct.js'
let guided=false
const descriptions=[
 '只看眼前的提子和连接，容易跟着你走，适合第一次试下。',
 '会抢大场，也会漏看局部。试着抓住打吃和断点。',
 '从模型看好的多个变化中选点，适合练布局和中盘攻防。',
 '优先走模型最看好的落点，对局部棋形更敏感。',
 '用神经网络比较后续变化，思考稍久。档位仅表示相对难度。'
]
let robot=false,level=read('level',0),thinking=false,failed=false,token=0,endedAt
if(!Number.isInteger(level)||!levels[level])level=0
function interrupt(){
  clearHint()
  token++;thinking=failed=false;cancelAI()
}
async function respond(){
  if(!game||!robot||game.result||game.scoring||thinking||failed||myColor()===historyList.at(-1).turn)return
  const current=++token,len=game.moves.length
  thinking=true
  try{
    const [p]=await Promise.all([
      compute({type:'move',moves:game.moves,side:myColor(),level}),
      new Promise(resolve=>setTimeout(resolve,430))
    ])
    if(current!==token)return
    const error=apply(game,historyList,3-myColor(),'move',p,true)
    if(error)throw Error(error)
    thinking=false
    finishUpdate(len)
  }catch{
    if(current!==token)return
    failed=true;thinking=false;display()
  }
}

const size=19,panel=$('#panel')
const portable=document.documentElement.hasAttribute('data-portable')
function exitImmersion(){
  document.body.classList.remove('immersive')
}
function toggleImmersion(){
  if(!game)return
  document.body.classList.toggle('immersive')
  display()
  window.scrollTo(0,0)
  $('[data-act=immerse]')?.focus({preventScroll:true})
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.repeat&&!$('dialog').open&&document.body.classList.contains('immersive'))toggleImmersion()
})

let transfer=0,manual=false,attempt=0
function resetTransport(){
  attempt++
  manual=false;transfer=0
  link?.stop();link=null;clearTimeout(syncTimer);awaiting=false
}
const backups=()=>'<div class="backups">'+btn('direct','交换码直连','wifi')+btn('mail','逐手传棋','send')+'</div>'
function fallback(which){
  resetTransport()
  const local=which==='mail'
  panel.innerHTML=`<div class="eyebrow"><div class="lesson-tag"><span>备用连接</span>十九路</div>${btn('back-room','返回','back','catalog')}</div>
    <div class="intro"><h1>${local?'逐手传棋':'交换码直连'}</h1>
    <p>${local?'网络无法直连时，黑方先下，再通过聊天工具互相发送传棋码。每人每次走一手。':'双方各交换一次连接码，浏览器直接通信，无需房间服务器。仅与信任的朋友交换，连接码含网络地址。'}</p></div>
    ${local?'<p class="fine">传棋码只含棋谱，无需打开任何第三方链接。连续停手后各自在本机核对死子。</p>':'<label class="lan-only"><input type="checkbox" id="only-lan"> 仅局域网 · 同一 Wi-Fi 下可勾选</label>'}
    ${btn(local?'mail-host':'direct-host',local?(game?.moves.length?'沿用这盘棋':'我执黑先下'):'生成邀请连接码','arrow','primary')}
    <div class="paste"><h3>${local?'收到对手的传棋码':'收到房主的邀请'}</h3>
    <textarea id="signal" maxlength="20000" placeholder="在这里粘贴${local?'传棋码 ZKG.':'邀请连接码 ZKO.'}…" aria-label="粘贴连接码"></textarea>
    ${btn(local?'mail-import':'direct-join',local?'载入棋谱':'生成应答码','check','outline')}</div>
    ${btn(local?'direct':'mail',local?'切换到交换码直连':'直连受限？改用逐手传棋','','catalog')}`
}
function directStatus(title,body){
 panel.innerHTML=`<div class="eyebrow"><div class="lesson-tag"><span>交换码直连</span>十九路</div>${btn('direct','重试','reset','catalog')}</div><div class="intro"><h1>${title}</h1></div>${body}
 <div class="backups">${btn('back-room','返回大厅','back')}${btn('mail','逐手传棋','send')}</div>`
}
function directError(){
  manual=false
  directStatus('暂时无法直连','<p>双方请重建连接码并保持页面开启。同一网络可勾选仅局域网。若网络限制直连，请改用逐手传棋。</p>')
}
async function startDirect(host){
  const local=$('#only-lan').checked,input=$('#signal').value
  if(!host&&!input.trim()){toast('请先粘贴房主的邀请连接码');return}
  const wasOwner=owner
  resetTransport()
  const request=attempt
  manual=true;owner=host;offline=robot=guided=false
  if(!game||!host){game=fresh(size,color|| (Math.random()>.5?2:1));historyList=replay(game)}
  else if(wasOwner===false)game.host=3-game.host
  game.request=0;game.confirm=0;endedAt=null
  code=null;status='loading'
  history.replaceState(null,'',location.pathname+'#direct')
  directStatus('生成连接码','<p>正在收集可用的网络地址，请稍候…</p>')
  try{
    link=direct({host,local,ready(){
      if(request!==attempt)return
      status='playing'
      if(host){sync();display()}
    },receive,error(){
      if(request===attempt&&!game?.result){status='failed';display()}
    }})
    const signal=await link.create(input)
    if(request!==attempt||status!=='loading')return
    directStatus(host?'邀请好友':'发回应答码',`<div class="paste"><p>${host?'把邀请连接码发给对方。请对方打开「交换码直连」，粘贴后生成应答码。':'把应答码发回房主。请保持此页开启，等房主完成连接。'}</p>
      <textarea readonly id="outgoing" aria-label="本机连接码"></textarea>${btn('copy-signal',host?'复制邀请连接码':'复制应答码','copy','primary')}</div>
      ${host?'<div class="paste"><textarea id="signal" maxlength="20000" placeholder="在此粘贴对方的应答码 ZKA.…"></textarea>'+btn('direct-finish','完成连接','check','outline')+'</div>':''}`)
    $('#outgoing').value=signal
  }catch{
    if(request===attempt){resetTransport();directError()}
  }
}
function mailStart(input){
  const existing=!!game?.moves.length
  const imported=input!=null?unpack(input,existing?game.moves:[]):null
  const me=existing?myColor():1
  resetTransport()
  offline=true;guided=robot=false;code=null;endedAt=null
  if(!existing)game=fresh(size)
  game.request=0;game.confirm=0
  if(imported){
    game.moves=imported.moves
    historyList=imported.states
    game.scoring=historyList.at(-1).passes===2
    transfer=historyList.at(-1).turn
  }else{
    historyList=replay(game);transfer=me
  }
  history.replaceState(null,'',location.pathname+'#mail')
  display()
}
function transferUI(turn,scoring){
 const send=turn!==transfer||scoring
 return `<div class="paste">${send?
   '<p class="fine">发给对手后，等待对方传回下一手。</p>'+btn('mail-copy','复制第 '+game.moves.length+' 手传棋码','copy','outline'):
   '<p class="fine">落子后复制传棋码，通过聊天工具发给对方。</p>'}
   ${send&&!scoring?'<textarea id="signal" maxlength="10004" placeholder="粘贴对方返回的传棋码…"></textarea>'+btn('mail-import','接收下一手','check','primary'):''}</div>`
}

let color=1,offline=false,code,game,historyList,link,status,message,seat,owner,awaiting=false,syncTimer
const localKey=c=>'zkgo.room.'+c
function getCache(c){
  try{return JSON.parse(sessionStorage.getItem(localKey(c)))}catch{return null}
}
function discardMatch(){
  try{sessionStorage.removeItem(localKey('ai'))}catch{}
}
function cache(){
  if(robot){
    if(game.result||!game.moves.length){discardMatch();return}
    try{sessionStorage.setItem(localKey('ai'),JSON.stringify({level,side:myColor(),moves:game.moves,auto:guide.auto,startAt:game.startAt||0}))}catch{}
    return
  }
  if(!code)return
  try{sessionStorage.setItem(localKey(code),JSON.stringify({game,seat,owner}))}catch{}
}
const myColor=()=>transfer?transfer:robot?game.host:offline?historyList.at(-1).turn:owner?game.host:3-game.host
const connected=()=>offline||status==='playing'
const invite=()=>location.origin+location.pathname+'#'+code
function choices(pref,items,chosen){
  return '<div class="choices">'+items.map(([v,caption])=>btn(pref+v,caption,'',v===chosen?'picked':'')).join('')+'</div>'
}
function lobby(){
  exitImmersion()
  document.title='泽坤围棋 · '+(guided?'AI 陪练':robot?'人机对弈':'对弈厅')
  const paused=robot&&getCache('ai')
  $('main').classList.add('lobby')
  renderBoard(start(size,'D16 Q4 C6 F4 Q10 K16 Q14 P17 D10 C15','D4 Q16 F3 H3 N17 O16 R14 E17 D17 P16'),{canPlay:false})
  $('#tools').innerHTML=`<span class="whose">${stone(1)} ${size} 路 · 开局示例</span><div class="row">${boardExtras()}</div>`
  panel.innerHTML=`<h1>${guided?'AI 陪练':robot?'人机对弈':'双人对弈'}</h1>
    <div class="tabs modes">${btn('coach','AI 陪练','hint',guided?'picked':'')}${btn('ai','人机对弈','grid',robot&&!guided?'picked':'')}${btn('online','在线对弈','wifi',offline?'':'picked')}${btn('local','同屏对弈','users',offline&&!robot?'picked':'')}</div>
    <div class="rules">${icon('grid')} 19 × 19 路　·　面积计分　·　白贴 7.5 点</div>
    ${guided?'<div class="coach-lead"><strong>从第一手带你走到数棋</strong><p>每回合标出推荐落点，讲清理由。可预演应手，也可以随时切换成自己先想。</p><a href="../#demo">先看完整示范局 '+icon('arrow',15)+'</a></div>':''}
    ${robot?`<div class="field level"><h3>对手棋力</h3>${choices('level',levels.map((name,i)=>[i,name]),level)}<p class="fine">${descriptions[level]}</p></div>`:''}
    ${offline&&!robot?'<div class="exercise"><h3>共用一块棋盘</h3><p>黑先白后，两人轮流落子。双方依次停一手后，标记死子并确认计分。</p><small>面积计分 · 白贴 7.5 点 · 不限时</small></div>':`
    <div class="field"><h3>我方执子</h3>${choices('color',[[1,stone(1)+'黑棋'],[2,stone(2)+'白棋'],[0,'随机']],color)}</div>`}
    ${paused?.moves?.length?btn('continue-ai','继续上局 · 已下 '+Number(paused.moves.length)+' 手','reset','outline'):''}
    ${btn('start',guided?'开始全盘陪练':robot?'开始人机对弈':offline?'开始对弈':'创建房间','arrow','primary')}
    ${offline?'':`<div class="field"><h3>加入好友的房间</h3>
    <form id="join"><input id="code" autocomplete="off" autocapitalize="characters" aria-label="房间码或邀请链接" placeholder="输入房间码或粘贴邀请链接" maxlength="256"><button class="outline">加入</button></form></div>`}
    ${offline?'':backups()}
    ${!offline&&!portable?'<a class="portable-link" href="./portable.html" download="泽坤围棋-双人版.html">'+icon('download',15)+' 下载单文件双人版 · 可离线打开</a>':''}
    <p class="fine">${robot?'本机免费计算 · '+(level||guided?'首次加载约 7 MB · ':'')+(guided?'复盘自动生成错题':'随时可请求提示'):offline?'对局只在本机进行，随时可以导出棋谱。':'免登录 · 仅向信任的好友分享邀请和连接码'}</p>`
  if(portable&&!offline){
    $('#panel h1').textContent='便携双人版'
    $('#panel .field').innerHTML='<h3>可在两台设备上打开同一文件</h3><p>优先尝试交换码直连。同一 Wi-Fi 下可勾选「仅局域网」。如果网络限制直连，选择逐手传棋。</p>'
    $('#join').closest('.field').remove()
    $('[data-act=start]').remove()
    $('[data-act=online]').textContent='双机对弈'
    return
  }
  if(!offline)$('#join').onsubmit=e=>{
    e.preventDefault()
    const c=$('#code').value.split('#').at(-1).replace(/[\s-]/g,'').toUpperCase()
    if(!validCode(c)){toast('请填写 10 位房间码或完整邀请链接');return}
    join(c,false)
  }
}
function showRoom(){
  const failed=status==='failed'
  panel.innerHTML=`<div class="eyebrow"><div class="lesson-tag"><span>在线对弈</span>${owner?'房主':'访客'}</div>${icon('wifi',20)}</div>
    <div><h1>${failed?'连接未成功':status==='waiting'?'邀请好友':'连接对手'}</h1><p role="status">${message}</p></div>
    <div class="exercise room-info"><span>${owner?'你的':''}房间码</span>
      <div class="room-code">${code.slice(0,5)} ${code.slice(5)}${tool('copy-code','copy','复制房间码')}</div>
      ${owner?btn('copy','复制邀请链接','copy','primary'):''}
    </div>
    <p class="fine">${failed?'确认房主仍在等待，双方尽量使用允许 WebRTC 的网络。若网络限制直连，可返回后选择同屏对弈。':owner?'保持页面开启。好友打开链接，或在对弈页输入房间码即可加入。':'房主需要保持页面开启。若双方网络限制直连，可切换网络重试。'}</p>
    ${backups()}
    <div class="steps">${btn('leave','返回大厅','back','outline')}${btn('retry','重新连接','reset','outline',status==='loading')}</div>`
}
function display(animate=false){
  if(!game){lobby();return}
  $('main').classList.remove('lobby')
  const s=historyList.at(-1)
  const me=myColor(),scoring=game.scoring,end=game.result,marking=scoring||game.final
  const result=marking?count(s,game.dead):null
  if(end&&game.moves.length){
    endedAt??=Date.now()
    save('record',{n:size,moves:game.moves,date:endedAt,...(robot?{mode:'ai',side:me,level,startAt:game.startAt||0}:{})})
  }
  const myTurn=me===s.turn,enabled=connected()&&!awaiting&&!end
  const live=enabled&&!game.request&&(myTurn||scoring)
  const last=s.last==null?'未落子':s.last<0?'停一手':label(s.n,s.last)
  const practice=robot&&!end&&!scoring, demo=practice&&guide.step>0
  // Show the full panel for scoring, reconnecting and decisions requiring consent.
  const canImmerse=connected()&&!end&&!scoring&&!game.request&&!demo&&!failed&&(!transfer||myTurn)
  if(!canImmerse)exitImmersion()
  if(canImmerse)document.body.classList.remove('full')
  const immersive=document.body.classList.contains('immersive')
  if(practice&&myTurn&&guide.auto&&!guide.busy&&!guide.result&&!guide.error){
    ask(game,display,false,animate)
    return
  }
  const target=practice&&!demo&&myTurn?guide.result?.line?.[0].p:null
  const aiTurn=practice&&!myTurn&&!failed
  renderBoard(demo?preview(historyList):s,{target,canPlay:!!live&&!demo,preview:scoring?0:s.turn,dead:game.dead,owners:result?.owners,animate,before:animate?historyList.at(-2):null,thinking:aiTurn||guide.busy})
  const turnLabel=demo?'预演 · 第 '+guide.step+' 手':end?'对局结束':scoring?'确认死子':!connected()?'等待连接':aiTurn?'AI 思考中':nameOf(s.turn)+'棋落子'
  const hint=practice&&myTurn?(demo?btn('show-real','实战','back'):btn('hint-ai',guide.busy?'分析中':target!=null?target<0?'建议停手':label(19,target):'提示','hint','',guide.busy)):''
  const undoDisabled=!enabled||game.moves.length<(robot?(game.startAt??me-1)+1:1)
  if(immersive){
    const status=awaiting?'同步中…':!myTurn&&!robot?'对手思考中':turnLabel
    $('#tools').innerHTML=`<span class="whose" role="status">${stone(s.turn)}${status}<small>已下 ${game.moves.length} 手</small></span>
      <div class="row">${hint}${transfer?'':btn('undo','悔棋','undo','',undoDisabled)}${btn('pass','停一手','','',!live)}</div>
      ${btn('immerse','退出沉浸','shrink','immerse-toggle')}`
  }else{
    $('#tools').innerHTML=`<span class="whose" role="status">${stone(s.turn)}${turnLabel}</span>
      <div class="row">${hint}${btn('save','棋谱','download','',!game.moves.length)}<b></b>${boardExtras(canImmerse)}</div>`
  }
  if(!connected()&&!end){if(manual)directError();else showRoom();return}
  let caption=end|| (scoring?'终局计分':robot?myTurn?'轮到你了':failed?'计算中断':'AI 思考中':offline?nameOf(s.turn)+'棋落子':awaiting?'同步中…':myTurn?'轮到你了':'对手思考中')
  let text=end?'本局共 '+game.moves.length+' 手，可下载棋谱复盘。':scoring?'点击棋子标记或取消整块死子，小方块代表归属。双方确认后结束。':game.moves.length?'第 '+game.moves.length+' 手 · '+nameOf(3-s.turn)+'棋 '+last:'黑棋先行，在交叉点落子。'
  if(robot&&!end){
    if(scoring)text='点选双方的死子，小方块表示空点归属。棋还没下完，可以继续对局。'
    else if(failed)text='模型未能加载或计算超时。可以重试，或改用无需模型的新手档。'
    else if(!myTurn){
      const activity=level&&game.moves.length<2?'正在加载本机模型，请稍候。':levels[level]+'正在选点。'
      text=game.moves.length?text+' · '+activity:activity
    }
  }
  if(!end&&scoring&&game.confirm)text=game.confirm===me?'你已确认，等待对方同意。改动死子会重置确认。':'对手已确认计分，请核对死子和得分。'
  let controls=end?btn('save','下载棋谱','download','outline')+btn('quit','返回大厅','back','primary'):scoring?
    btn('resume','继续对局','','outline',!enabled)+btn('agree','确认计分','check','primary',!enabled||game.confirm===me):
    btn('undo','悔棋','undo','outline',undoDisabled)+btn('pass','停一手','','primary',!live)
  if(robot&&end&&game.moves.length)controls=btn('quit','返回大厅','back','outline')+'<a href="../#review" class="primary">AI 复盘 '+icon('arrow')+'</a>'
  if(robot&&failed&&!end)controls=btn('retry-ai','重试','','primary')+btn('simple-ai','换成新手','','outline',level===0)
  if(transfer&&!end){
    caption=scoring?'终局计分':myTurn?'轮到你了':'等待对方回传'
    if(!scoring)controls=myTurn?btn('pass','停一手','','primary'):''
  }
  if(demo)controls=btn('show-real','回到实战','back','outline')+btn('follow','按建议下','check','primary')
  if(game.request&&!end){
    const byMe=game.request===me
    caption=byMe?'等待对方同意':'对手申请悔棋'
    text='同意后，棋盘会撤回最后一手。'
    controls=byMe?btn('cancel','撤销申请','','outline'):btn('no','拒绝','','outline')+btn('yes','同意悔棋','','primary')
  }
  panel.innerHTML=`
    <div class="eyebrow"><div class="lesson-tag"><span>${transfer?'传棋 · 你执'+nameOf(me):manual?'交换码直连':robot?guide.auto?'AI 陪练':'人机对弈':offline?'同屏对弈':'在线对弈'}</span>${s.n} 路</div>${offline||manual?'':btn('copy-code',code,'copy','catalog')}</div>
    <div class="intro"><h1>${demo?'预演变化':caption}</h1><p role="status">${demo?'示范一种可能的下法，实战棋谱保持不变。':text}</p></div>
    ${robot&&!end?guideCard(historyList,myTurn,scoring):''}
    <div class="players${practice?' compact-players':''}">${[1,2].map(c=>`<div class="player ${!end&&!scoring&&s.turn===c?'turn':''}">
      ${stone(c)}<div><h3>${nameOf(c)}棋 ${robot?'<small>'+(me===c?'你':'AI · '+levels[level])+'</small>':!offline?'<small>'+(me===c?'你':'对手')+'</small>':''}</h3>
      <p>已提 ${s.caps[c]} 子${c===2?' · 贴 7.5 点':''}</p></div>
      ${result?'<em>'+result.scores[c]+' 点</em>':!end&&s.turn===c?'<em>行棋中</em>':''}</div>`).join('')}</div>
    ${transfer&&!end?transferUI(s.turn,scoring):''}
    <div class="steps">${controls}</div>

    ${end&&!robot&&game.moves.length&&!portable?'<a href="../#review" class="review-link">在复盘室逐手回看 '+icon('arrow')+'</a>':''}
    ${!end?`<div class="row ends">${btn('leave',offline?'离开本局':'离开房间','back')}${transfer?'':btn('resign','认输','flag','',!enabled)}</div>`:''}`
  if(robot)respond()
}
function sync(error){
  link?.send({type:'sync',game,error})
}
function finishUpdate(previous,error){
  clearTimeout(syncTimer);awaiting=false
  let s=historyList.at(-1)
  const placed=previous<game.moves.length&&s.last>=0
  if(robot)clearHint()
  if(placed)clickStone(s.turn===1)
  cache();display(placed)
  if(error)toast(error)
}
function receive(m){
  if(owner&&m.type==='do'){
    const len=game.moves.length
    const err=m.rev!==game.rev?'局面已更新，请重试':apply(game,historyList,3-game.host,m.op,m.p)
    sync(err)
    if(!err)finishUpdate(len)
  }else if(!owner&&m.type==='sync'){
    const incoming=m.game
    if(incoming&&incoming.n!==size){
      link.stop();status='failed';message='仅支持十九路对局，请双方刷新网页后重新建房。';display();return
    }
    if(!incoming||!Number.isSafeInteger(incoming.rev)||!Array.isArray(incoming.moves)||incoming.moves.length>5000)return
    // Rebuild from a legal sequence. Only show locally computed score text.
    try{
      const next=replay(incoming)
      if(!Array.isArray(incoming.dead)||incoming.dead.some(p=>!Number.isInteger(p)||!next.at(-1).b[p]))return
      if(incoming.result)incoming.result=incoming.final?count(next.at(-1),incoming.dead).result:
        incoming.result==='黑胜（白认输）'?'黑胜（白认输）':'白胜（黑认输）'
      const len=game.moves.length
      game=incoming;historyList=next;status='playing'
      finishUpdate(len,m.error)
    }catch{toast('收到的棋谱无效，等待重新同步')}
  }
}
function act(op,p){
  if(!connected()||awaiting||game.result)return
  if(offline||owner){
    const len=game.moves.length
    if(robot&&op==='undo'&&len<=(game.startAt??myColor()-1))return
    const undoPair=robot&&op==='undo'&&historyList.at(-1).turn===myColor()
    const error=apply(game,historyList,myColor(),op,p,offline)
    if(error){toast(error);return}
    if(robot&&(op==='undo'||game.result))interrupt()
    if(undoPair)apply(game,historyList,myColor(),'undo',null,true)
    if(!offline)sync()
    finishUpdate(len)
  }else{
    if(!link.send({type:'do',op,p,rev:game.rev})){link.retry();return}
    awaiting=true
    syncTimer=setTimeout(()=>{awaiting=false;link?.retry()},11000)
    display()
  }
}
function join(c,hosting,stored=null){
  guided=robot=offline=false;endedAt=null;code=c;owner=hosting
  seat=stored?.seat||(owner?'':randomCode(24))
  game=stored?.game||fresh(size,color||(Math.random()>.5?2:1))
  historyList=replay(game)
  history.replaceState(null,'','#'+code)
  cache();status='loading';message='正在连接房间…';display()
  if(game.result)return
  link=connect({code,owner,seat,ticket:owner?null:seat,onReceive:receive,
    onStatus:(s,t)=>{
      clearTimeout(syncTimer);awaiting=false
      status=s;message=t;display()
    },
    onJoin:guest=>{
      status='playing'
      if(owner){seat=guest;cache();sync();display()}
    }
  })
}
function leave(){
  interrupt();close();resetTransport()
  if(robot)discardMatch()
  if(code)try{sessionStorage.removeItem(localKey(code))}catch{}
  awaiting=false;link=game=code=seat=null
  history.replaceState(null,'',location.pathname+(guided?'#coach':robot?'#ai':''))
  lobby()
}
function confirmOp(title,txt,action){
  modal(title,'<p>'+txt+'</p><div class="steps dialog-actions">'+btn('close','取消','','outline')+btn(action,'确认','','primary')+'</div>')
}
async function copyText(value){
  try{await navigator.clipboard.writeText(value);toast('已复制到剪贴板')}
  catch{modal('长按或选中复制','<input class="clipboard" readonly>');$('.clipboard').value=value;$('.clipboard').select()}
}
function saveRecord(){
  const data=sgf(historyList,game.result)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type:'application/x-go-sgf'}))
  a.download='泽坤围棋-'+game.n+'路-'+game.moves.length+'手.sgf'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function move(p){
  if(!game){toast('这是开局示例，请先开始对弈');return}
  if(!connected()||game.result||awaiting)return
  if(robot&&guide.step){toast('预演中，请先回到实战');return}
  if(game.request){toast('请先处理悔棋申请');return}
  if(game.scoring){act('mark',p);return}
  if(myColor()!==historyList.at(-1).turn){toast('还没轮到你');return}
  act('move',p)
}
header(2)
bind(move,a=>{
  if(a==='immerse'){toggleImmersion();return}
  if(a==='help')modal('对弈规则',`<p><strong>落子</strong>　黑先白后，交替在空交叉点上落子。无气的棋子会被提走。禁止自杀和重现之前的全盘棋形。</p><br>
  <p><strong>终局</strong>　双方连续停一手，点选死子后确认。若对死活有分歧，点击继续对局，下到双方认可。</p><br>
  <p><strong>计分</strong>　十九路面积计分。活子和仅由己方围住的空点各计 1 点，剩余公气不分给双方。白贴 7.5 点，提子不另加分。</p><br>
  <p><strong>人机</strong>　新手按局部规则落子，其余档位会用本机模型。停一手可进入人工计分。结束或离开后，在复盘室查看你下过的棋。模型估算可能有误差。</p><br>
  <p><strong>联机</strong>　由房主浏览器保存本局并校验落子，需要双方在线。直连可能使对方获知网络地址，请只与信任的朋友对弈。中断后请在原标签页重连。</p>`)
  if(a==='direct'||a==='mail'){fallback(a);return}
  if(a==='back-room'){leave();return}
  if(a==='direct-host'||a==='direct-join'){startDirect(a==='direct-host');return}
  if(a==='copy-signal'){copyText($('#outgoing').value);return}
  if(a==='direct-finish'){
    const input=$('#signal').value
    if(!input.trim()){toast('请先粘贴应答码');return}
    const n=attempt
    link.finish(input).then(()=>{
      if(n===attempt&&status!=='playing')directStatus('等待连接','<p>应答码已收到，正在尝试建立直连…</p>')
    }).catch(()=>{if(n===attempt)toast('请检查应答码，或重新生成邀请')})
    return
  }
  if(a==='mail-host'){mailStart();return}
  if(a==='mail-import'){
    try{mailStart($('#signal').value)}catch{toast('传棋码无效，请核对棋谱和手数')}
    return
  }
  if(a==='mail-copy'){copyText(packet(game.moves));return}
  if(['local','online','ai','coach'].includes(a)){
    guided=a==='coach';offline=a!=='online';robot=guided||a==='ai'
    level=read(guided?'coachLevel':'level',guided?3:0)
    history.replaceState(null,'',location.pathname+(guided?'#coach':robot?'#ai':''));lobby()
  }
  if(a.startsWith('level')){level=Number(a.slice(5));save(guided?'coachLevel':'level',level);lobby()}
  if(a==='retry-ai'||a==='simple-ai'){
    if(a==='simple-ai')level=0
    failed=false;display()
  }
  if(a.startsWith('color')){color=Number(a.slice(5));lobby()}
  if(a==='continue-ai'){
    try{
      const paused=getCache('ai')
      const restored={...fresh(size,paused.side),moves:paused.moves}
      const states=replay(restored)
      if(paused.startAt&&paused.startAt<=restored.moves.length)restored.startAt=paused.startAt
      restored.scoring=states.at(-1).passes===2
      level=Number.isInteger(paused.level)&&levels[paused.level]?paused.level:0
      guide.auto=!!paused.auto
      game=restored;historyList=states;endedAt=null;display()
    }catch{discardMatch();lobby();toast('上局棋谱不完整，请重新开局')}
  }
  if(a==='start'){
    if(robot){discardMatch();clearHint();guide.auto=guided}
    endedAt=null
    if(offline){game=fresh(size,robot?(color|| (Math.random()>.5?2:1)):1);historyList=replay(game);display()}
    else join(randomCode(),true)
  }
  if(robot&&game&&!game.result){
    if(a==='guide-toggle'){
      guide.auto=!guide.auto
      if(!guide.auto){if(guide.busy)cancelAI();clearHint()}
      cache();display()
    }
    if(a==='hint-ai'&&!guide.busy){
      if(guide.result){
        if(document.body.classList.contains('immersive')){
          const {p,theme,why}=guide.result.line[0]
          modal('建议'+(p<0?'停一手':'下在 '+label(size,p)),`<p><strong>${theme}</strong></p><p>${why}</p><div class="steps dialog-actions">${btn('close','自己试下','','outline')}${btn('follow','按建议下','check','primary')}</div>`)
          return
        }
        if(document.body.classList.contains('full'))$('[data-act=full]').click()
        panel.querySelector('.advice')?.scrollIntoView({block:'nearest'})
      }else ask(game,display)
    }
    if(a==='ask-score')ask(game,display,true)
    if(a==='mark-ai'&&game.scoring&&guide.result?.dead){
      game.dead=guide.result.dead.slice();game.rev++;clearHint();display()
    }
    if(a.startsWith('look-')&&guide.result){
      guide.step=Number(a.at(-1));display()
    }
    if(a==='show-real'){guide.step=0;display()}
    if(a==='follow'&&guide.result){
      close();guide.step=0;act('move',guide.result.line[0].p)
    }
  }
  if(a==='copy')copyText(invite())
  if(a==='copy-code')copyText(code)
  if(a==='retry')link.retry()
  if(a==='resign')confirmOp('确认认输？',nameOf(myColor())+'方认输后，本局结束。','giveup')
  if(a==='giveup'){close();act('resign')}
  if(a==='leave'){
    if(robot&&game.moves.length)confirmOp('离开本局？','棋谱会保留在本机。可从复盘室查看已下的部分，离开后无法继续这局。','finish-ai')
    else if(game.moves.length||status==='playing')confirmOp('离开本局？','离开后无法回到本局。如需复盘，请先下载棋谱。','quit')
    else leave()
  }
  if(a==='finish-ai'){
    save('record',{n:size,moves:game.moves,date:Date.now(),mode:'ai',side:myColor(),level,startAt:game.startAt||0})
    leave()
  }
  if(a==='quit')leave()
  if(a==='pass'){
    if(robot&&guide.auto&&!historyList.at(-1).passes)confirmOp('进入终局计分？','AI 会跟着停一手。先检查是否还有没封好的边界或公气，计分时仍可继续对局。','pass-agree')
    else act('move',-1)
  }
  if(a==='pass-agree'){close();act('move',-1)}
  if(a==='save')saveRecord()
  if(['undo','yes','no','cancel','resume','agree'].includes(a))act(a)
})
function restore(){
  const c=portable?'':location.hash.slice(1).toUpperCase()
  if(c==='MAIL'||c==='DIRECT'){
    guided=offline=robot=false;lobby();fallback(c.toLowerCase());return
  }
  if(validCode(c)){const cached=getCache(c);if(cached?.game?.n&&cached.game.n!==size){leave();return}join(c,cached?.owner??false,cached)}
  else {
    const from=/^FOLLOW-(\d{1,3})$/.exec(c)
    guided=c==='COACH'||!!from
    robot=guided||c==='AI'
    offline=robot||c==='LOCAL'
    level=read(guided?'coachLevel':'level',guided?3:0)
    if(!Number.isInteger(level)||!levels[level])level=guided?3:0
    if(from){
      const moves=modelGame.slice(0,Math.min(+from[1],modelGame.length-2))
      guide.auto=true;endedAt=null
      game={...fresh(size,1+moves.length%2),moves,startAt:moves.length};historyList=replay(game)
      history.replaceState(null,'',location.pathname+'#coach')
      cache();display()
    }else lobby()
  }
}
window.addEventListener('pagehide',()=>{interrupt();link?.stop()})
window.addEventListener('pageshow',e=>{if(e.persisted){if(code)restore();else if(game)display()}})
window.addEventListener('hashchange',()=>{exitImmersion();document.body.classList.remove('full');close();interrupt();resetTransport();game=link=code=null;restore()})
restore()
