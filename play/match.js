import {start,label,count,nameOf,sgf} from '../engine.js'
import {$,icon,stone,btn,tool,renderBoard,modal,toast,close,header,read,save,bind,boardExtras,clickStone} from '../ui.js'
import {fresh,replay,apply} from './session.js'
import {connect,randomCode,validCode} from './online.js'

const size=19,panel=$('#panel')
let color=1,offline=false,code,game,historyList,link,status,message,seat,owner,awaiting=false,syncTimer
const localKey=c=>'zkgo.room.'+c
function getCache(c){
  try{return JSON.parse(sessionStorage.getItem(localKey(c)))}catch{return null}
}
function cache(){
  if(!code)return
  try{sessionStorage.setItem(localKey(code),JSON.stringify({game,seat,owner}))}catch{}
}
const myColor=()=>offline?historyList.at(-1).turn:owner?game.host:3-game.host
const connected=()=>offline||status==='playing'
const invite=()=>location.origin+location.pathname+'#'+code
function choices(pref,items,chosen){
  return '<div class="choices">'+items.map(([v,caption])=>btn(pref+v,caption,'',v===chosen?'picked':'')).join('')+'</div>'
}
function lobby(){
  $('main').classList.add('lobby')
  renderBoard(start(size,'D16 Q4 C6 F4 Q10 K16 Q14 P17 D10 C15','D4 Q16 F3 H3 N17 O16 R14 E17 D17 P16'),{canPlay:false})
  $('#tools').innerHTML=`<span class="whose">${stone(1)} ${size} 路 · 开局示例</span><div class="row">${boardExtras()}</div>`
  panel.innerHTML=`<h1>双人对弈</h1>
    <div class="tabs">${btn('online','在线对弈','wifi',offline?'':'picked')}${btn('local','同屏对弈','users',offline?'picked':'')}</div>
    <div class="rules">${icon('grid')} 19 × 19 路　·　面积计分　·　白贴 7.5 点</div>
    ${offline?'<div class="exercise"><h3>共用一块棋盘</h3><p>黑先白后，两人轮流落子。双方依次停一手后，标记死子并确认计分。</p><small>面积计分 · 白贴 7.5 点 · 不限时</small></div>':`
    <div class="field"><h3>我方执子</h3>${choices('color',[[1,stone(1)+'黑棋'],[2,stone(2)+'白棋'],[0,'随机']],color)}</div>`}
    ${btn('start',offline?'开始对弈':'创建房间','arrow','primary')}
    ${offline?'':`<div class="field"><h3>加入好友的房间</h3>
    <form id="join"><input id="code" autocomplete="off" autocapitalize="characters" aria-label="房间码或邀请链接" placeholder="输入房间码或粘贴邀请链接" maxlength="256"><button class="outline">加入</button></form></div>`}
    <p class="fine">${offline?'对局只在本机进行，随时可以导出棋谱。':'免登录 · 免费直连 · 仅向信任的好友分享邀请链接'}</p>`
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
    <div class="steps">${btn('leave','返回大厅','back','outline')}${btn('retry','重新连接','reset','outline',status==='loading')}</div>`
}
function display(animate=false){
  if(!game){lobby();return}
  $('main').classList.remove('lobby')
  const s=historyList.at(-1)
  const me=myColor(),scoring=game.scoring,end=game.result,marking=scoring||game.final
  const result=marking?count(s,game.dead):null
  if(end&&game.moves.length)save('record',{n:size,moves:game.moves,date:Date.now()})
  const myTurn=me===s.turn,enabled=connected()&&!awaiting&&!end
  const live=enabled&&!game.request&&(myTurn||scoring)
  const last=s.last==null?'未落子':s.last<0?'停一手':label(s.n,s.last)
  renderBoard(s,{canPlay:!!live,preview:scoring?0:s.turn,dead:game.dead,owners:result?.owners,animate})
  $('#tools').innerHTML=`<span class="whose">${stone(s.turn)}${end?'对局结束':scoring?'确认死子':!connected()?'等待连接':nameOf(s.turn)+'棋落子'}</span>
    <div class="row">${btn('save','棋谱','download','',!game.moves.length)}<b></b>${boardExtras()}</div>`
  if(!connected()&&!end){showRoom();return}
  let caption=end|| (scoring?'终局计分':offline?nameOf(s.turn)+'棋落子':awaiting?'同步中…':myTurn?'轮到你了':'对手思考中')
  let text=end?'本局共 '+game.moves.length+' 手，可下载棋谱复盘。':scoring?'点击棋子标记或取消整块死子，小方块代表归属。双方确认后结束。':game.moves.length?'第 '+game.moves.length+' 手 · '+nameOf(3-s.turn)+'棋 '+last:'黑棋先行，在交叉点落子。'
  if(!end&&scoring&&game.confirm)text=game.confirm===me?'你已确认，等待对方同意。改动死子会重置确认。':'对手已确认计分，请核对死子和得分。'
  let controls=end?btn('save','下载棋谱','download','outline')+btn('quit','返回大厅','back','primary'):scoring?
    btn('resume','继续对局','','outline',!enabled)+btn('agree','确认计分','check','primary',!enabled||game.confirm===me):
    btn('undo','悔棋','undo','outline',!enabled||!game.moves.length)+btn('pass','停一手','','primary',!live)
  if(game.request&&!end){
    const byMe=game.request===me
    caption=byMe?'等待对方同意':'对手申请悔棋'
    text='同意后，棋盘会撤回最后一手。'
    controls=byMe?btn('cancel','撤销申请','','outline'):btn('no','拒绝','','outline')+btn('yes','同意悔棋','','primary')
  }
  panel.innerHTML=`
    <div class="eyebrow"><div class="lesson-tag"><span>${offline?'同屏对弈':'在线对弈'}</span>${s.n} 路</div>${offline?'':btn('copy-code',code,'copy','catalog')}</div>
    <div class="intro"><h1>${caption}</h1><p role="status">${text}</p></div>
    <div class="players">${[1,2].map(c=>`<div class="player ${!end&&!scoring&&s.turn===c?'turn':''}">
      ${stone(c)}<div><h3>${nameOf(c)}棋 ${!offline?'<small>'+(me===c?'你':'对手')+'</small>':''}</h3>
      <p>已提 ${s.caps[c]} 子${c===2?' · 贴 7.5 点':''}</p></div>
      ${result?'<em>'+result.scores[c]+' 点</em>':!end&&s.turn===c?'<em>行棋中</em>':''}</div>`).join('')}</div>
    <div class="steps">${controls}</div>
    ${end&&game.moves.length?'<a href="../#review" class="review-link">在复盘室逐手回看 '+icon('arrow')+'</a>':''}
    ${!end?`<div class="row ends">${btn('leave','离开房间','back')}${btn('resign','认输','flag','',!enabled)}</div>`:''}`
}
function sync(error){
  link?.send({type:'sync',game,error})
}
function finishUpdate(previous,error){
  clearTimeout(syncTimer);awaiting=false
  let s=historyList.at(-1)
  const placed=previous<game.moves.length&&s.last>=0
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
    const error=apply(game,historyList,myColor(),op,p,offline)
    if(error){toast(error);return}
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
  offline=false;code=c;owner=hosting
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
  close();link?.stop();clearTimeout(syncTimer)
  if(code)try{sessionStorage.removeItem(localKey(code))}catch{}
  awaiting=false;link=game=code=seat=null
  history.replaceState(null,'',location.pathname)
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
  if(game.request){toast('请先处理悔棋申请');return}
  if(game.scoring){act('mark',p);return}
  if(myColor()!==historyList.at(-1).turn){toast('还没轮到你');return}
  act('move',p)
}
header(2)
bind(move,a=>{
  if(a==='help')modal('对弈规则',`<p><strong>落子</strong>　黑先白后，交替在空交叉点上落子。无气的棋子会被提走。禁止自杀和重现之前的全盘棋形。</p><br>
  <p><strong>终局</strong>　双方连续停一手，点选死子后确认。若对死活有分歧，点击继续对局，下到双方认可。</p><br>
  <p><strong>计分</strong>　十九路面积计分。活子和仅由己方围住的空点各计 1 点，剩余公气不分给双方。白贴 7.5 点，提子不另加分。</p><br>
  <p><strong>联机</strong>　由房主浏览器保存本局并校验落子，需要双方在线。直连可能使对方获知网络地址，请只与信任的朋友对弈。中断后请在原标签页重连。</p>`)
  if(a==='local'||a==='online'){offline=a==='local';lobby()}
  if(a.startsWith('color')){color=Number(a.slice(5));lobby()}
  if(a==='start'){
    if(offline){game=fresh(size);historyList=replay(game);display()}
    else join(randomCode(),true)
  }
  if(a==='copy')copyText(invite())
  if(a==='copy-code')copyText(code)
  if(a==='retry')link.retry()
  if(a==='resign')confirmOp('确认认输？',nameOf(myColor())+'方认输后，本局结束。','giveup')
  if(a==='giveup'){close();act('resign')}
  if(a==='leave'){
    if(game.moves.length||status==='playing')confirmOp('离开本局？','离开后无法回到本局。如需复盘，请先下载棋谱。','quit')
    else leave()
  }
  if(a==='quit')leave()
  if(a==='pass')act('move',-1)
  if(a==='save')saveRecord()
  if(['undo','yes','no','cancel','resume','agree'].includes(a))act(a)
})
function restore(){
  const c=location.hash.slice(1).toUpperCase()
  if(validCode(c)){const cached=getCache(c);if(cached?.game?.n&&cached.game.n!==size){leave();return}join(c,cached?.owner??false,cached)}
  else lobby()
}
window.addEventListener('pagehide',()=>link?.stop())
window.addEventListener('pageshow',e=>{if(e.persisted&&code)restore()})
window.addEventListener('hashchange',()=>{link?.stop();game=link=null;restore()})
restore()
