import {readCards,storeCards,restoreCard,categories} from './mistake-bank.js'
import {compute,cancelAI} from './ai/client.js'
import {noteTry} from './progress.js'
import {play,nameOf,label,start} from './engine.js'
import {$,stone,btn,boardExtras,icon,renderBoard,toast,clickStone,modal,close} from './ui.js'
let cards,card,h,hint,choice,message,passed,assisted,mode,busy,session=0
const at=p=>label(19,p)
export function closeDrills(){session++;cancelAI()}
export function openDrills(id){
 cards=readCards()
 if(!cards.length){
   renderBoard(start(19),{canPlay:false})
   $('#tools').innerHTML='<span class="whose">实战错题 · 十九路</span>'+boardExtras()
   $('#panel').innerHTML=`<div class="lesson-tag"><span>实战错题</span>待练 0 题</div>
    <div class="intro"><h1>从自己的棋里学</h1><p>在人机或陪练对局后打开 AI 复盘。分析完成后，值得改进的落子会自动出现在这里。</p></div>
    <div class="advice"><h3>怎样练习</h3><p>棋盘会还原到失误前，先自己找一手。试过之后，再比较你当时的落点和建议手。不看提示独立答对，会标为已掌握。</p></div>
    <div class="steps"><a class="outline" href="#review">去复盘</a><a class="primary" href="./play/#coach">开始 AI 陪练 ${icon('arrow')}</a></div>`
   card=null;return
 }
 const next=cards.find(c=>c.id===id)||cards.find(c=>!c.mastered)||cards[0]
 select(next)
}
function select(item){
 closeDrills();close()
 card=item;choice=null;hint=passed=assisted=busy=false;mode='try';message=''
 try{h=restoreCard(card)}catch{cards=cards.filter(c=>c!==card);if(cards.length)return select(cards[0]);toast('无法读取这道题');return}
 history.replaceState(null,'','#drills-'+card.id)
 draw()
}
function draw(animate=false){
 const side=h.at(-1).turn,done=passed||mode!=='try'
 let s=h.at(-1)
 if(done){
   const p=mode==='old'?card.original:mode==='new'?card.p:choice
   s=play(h,p)
   if(mode==='response'&&Number.isInteger(card.reply)){
     const reply=play([...h,play(h,card.p)],card.reply)
     if(!reply.error)s=reply
   }
 }
 const count=cards.filter(c=>!c.mastered).length
 renderBoard(s,{canPlay:!done&&!busy,target:!done&&hint?card.p:null,wrong:!done?choice:null,thinking:busy,animate})
 $('#tools').innerHTML=`<span class="whose">${stone(side)} ${done?'对照棋形':nameOf(side)+'棋先行'}</span><div class="row">${boardExtras()}</div>`
 $('#panel').innerHTML=`
 <div class="eyebrow"><div class="lesson-tag"><span>实战错题</span>待练 ${count} / ${cards.length}</div>${btn('cards','题目列表','list','catalog')}</div>
 <div class="intro"><h1>${categories[card.lesson]||'选点'} · 第 ${card.ply} 手</h1><p>${new Date(card.date).toLocaleDateString()} · 你执${nameOf(side)} · ${card.mastered?'已掌握':'待巩固'}</p></div>
 <div class="advice">
   <h3>${done?passed?assisted?'跟练完成':'独立答对':'对照实战与建议':busy?'正在比较两种下法':choice==null?'如果重来，你会下在哪里？':'再找一个落点'}</h3>
   <p id="drill-feedback"></p>
   ${done?`<div class="tabs drill-tabs">${btn('old','实战 '+at(card.original),'',mode==='old'?'picked':'')}${btn('new','建议 '+at(card.p),'',mode==='new'?'picked':'')}${btn('response','看应手','',mode==='response'?'picked':'')}</div>
   <p id="drill-why"></p><a class="atlas-link" href="#atlas-${card.lesson}">复习棋理 ${icon('arrow',15)}</a>`:
    `<div class="row variation">${btn('tip','提示落点','hint','',busy||hint)}${btn('solution','看解析','book','',busy)}</div>`}
 </div>
 <p class="fine">不看提示独立答对即可掌握。模型建议是一种参考走法，其他接近的选择也可通过。</p>
 <div class="steps">${btn('again','重新练习','reset','outline',busy)}${btn('another',cards.length===1?'回到复盘':'下一题','right','primary',busy)}</div>`
 $('#drill-feedback').textContent=message||(done?'先看实战，再切换到建议手，想想对方会怎样应。':'盘面已还原到你落子前。先检查能否提子、救棋或连接，再比较全盘的大场。')
 if(done)$('#drill-why').textContent=card.reason
}
function logResult(clean){
 noteTry('d'+card.id,card.lesson,clean)
 card.attempts++
 if(clean)card.mastered=true
 else if(!passed)card.mastered=false
 if(!storeCards(cards))toast('未能保存进度，请检查本机存储空间')
}
export async function drillMove(p){
 if(!card||busy||passed||mode!=='try')return
 const next=play(h,p)
 if(next.error)return toast(next.error)
 choice=p
 let ok=p===card.p,explain=''
 if(!ok&&p!==card.original){
   const token=++session
   busy=true;message='正在估算所选落点。';draw()
   try{
     const result=await compute({type:'compare',moves:card.moves,side:h.at(-1).turn,p,reference:card.p})
     if(token!==session)return
     ok=result.close
     if(!ok)explain='模型更看好另一手。'+result.clue
   }catch{
     if(token!==session)return
     busy=false;message='这手合法，模型暂时无法比较。可以重试或查看建议。';draw();return
   }
   busy=false
 }
 if(ok){
   clickStone(h.at(-1).turn===2)
   passed=true;mode=p===card.p?'new':'other'
   message=p===card.p?'找到了复盘时的建议手。':'你选的 '+at(p)+' 和参考手估值接近，也值得考虑。'
   if(assisted)message+=' 重新练习，试试不看提示。'
 }else{
   assisted=true
   message=p===card.original?'这是当时的实战落点。'+clue():explain
 }
 logResult(ok&&!assisted);draw(ok)
}
function clue(){
 return ({2:'看看哪一串对方棋只剩一口气。',3:'优先比较三、四线还有哪些空角。',5:'先找双方气最少的棋块。',7:'看看哪里能把己方几块棋连起来。'})[card.lesson]||'把视线移远，比较别处的要点。'
}
export function drillAction(a){
 if(!card)return
 if(a==='cards'){
   const list=[...cards].sort((a,b)=>Number(a.mastered)-Number(b.mastered))
   modal('实战错题 · '+cards.length+' 题','<p class="summary">待练题排在前面，按棋理归类。最近 240 题保存在本机。</p>'+Object.entries(categories).map(([k,name])=>{
     const rows=list.filter(c=>c.lesson===+k)
     if(!rows.length)return ''
     return '<div class="category"><h3>'+name+'</h3>'+rows.map(c=>btn('card-'+c.id,new Date(c.date).toLocaleDateString()+' · 第 '+c.ply+' 手'+(c.mastered?icon('check'):'<small>待练</small>'),'','item'+(c===card?' chosen':''))).join('')+'</div>'
   }).join(''))
   return
 }
 if(a.startsWith('card-'))return select(cards.find(c=>c.id===a.slice(5)))
 if(a==='again')return select(card)
 if(a==='another'){
   if(cards.length===1){location.hash='review';return}
   const i=cards.indexOf(card),others=[...cards.slice(i+1),...cards.slice(0,i)]
   return select(others.find(c=>!c.mastered)||others[0])
 }
 if(a==='tip'){hint=assisted=true;message=clue()+' 已在棋盘上圈出参考点。'}
 else if(a==='solution'){mode='new';assisted=true;message='建议落在 '+at(card.p)+'。'}
 else if(['old','new','response'].includes(a))mode=a
 else return
 draw()
}
