import {letters,label} from './engine.js'
export const $ = s=>document.querySelector(s)
if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
  let frame=0
  document.addEventListener('pointermove',e=>{
    if(frame)return
    const el=e.target.closest('#panel,#tools,nav a[aria-current]')
    if(!el)return
    frame=requestAnimationFrame(()=>{
      frame=0
      const box=el.getBoundingClientRect()
      el.style.setProperty('--mx',(e.clientX-box.left)+'px')
      el.style.setProperty('--my',(e.clientY-box.top)+'px')
    })
  })
}
const icons={
 clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M12 6v6l4 2',
 sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
 moon:'M20.8 14A9.2 9.2 0 0 1 10 3.2 9.2 9.2 0 1 0 20.8 14Z',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16.5 7.5l-2.7 6.3-6.3 2.7 2.7-6.3z',
 guide:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.6 2.5c-1.2.8-1.6 1.2-1.6 2.5m0 3h.01',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
 music:'M9 17V5l12-3v14M9 17a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0M21 16a3.5 3 0 1 1-7 0 3.5 3 0 0 1 7 0M9 9l12-3',
 layers:'M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5',
 book:'M12 6c-3-2-6-2.5-10-1v14c4-1.5 7-1 10 1 3-2 6-2.5 10-1V5c-4-1.5-7-1-10 1v14',
 grid:'M4 4h16v16H4zM9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16',
 puzzle:'M3 8 8 3l5 5-5 5zM12 16l4-4 5 5-4 4zM3 16l2-2m4 4-2 2M16 3l5 5-4 4',
 users:'M2 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 3a4 4 0 0 1 0 8m2 3a5 5 0 0 1 4 5v1',
 chart:'M4 20V10m7 10V4m7 16v-7',
 sound:'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 back:'M20 12H4m6-6-6 6 6 6',
 reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
 undo:'M4 10h11a6 6 0 0 1 0 12h-4M10 4l-6 6 6 6',
 close:'M5 5l14 14M5 19 19 5',
 focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 shrink:'M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3',
 hint:'M9 17c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM10 21h4',
 demo:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M10 8l6 4-6 4z',
 target:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 9-9m-4 4V3m0 4h4',
 check:'M4 12l5 5L20 6',
 left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',
 copy:'M8 8h12v13H8zM4 16V3h12',
 send:'M4 12h16M14 6l6 6-6 6',
 wifi:'M2 8q10-9 20 0M6 12q6-6 12 0m-9 4q3-3 6 0m-3 4h.01',
 flag:'M5 22V3c5-4 9 4 15 0v11c-6 4-10-4-15 0',
 download:'M3 16v5h18v-5M12 3v12m-5-5 5 5 5-5',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6m0-11v1',
 shuffle:'M3 6h2c6 0 7 12 12 12h4m-3-3 3 3-3 3M3 18h2q2 0 4-3m5-6q1-3 4-3h3m-3-3 3 3-3 3',
}
export const icon=(name,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
export const btn=(id,txt,img='',cls='',disabled=false)=>`<button type="button" data-act="${id}" class="${cls}" ${disabled?'disabled':''}>${img?icon(img):''}${txt}</button>`
export const tool=(id,img,title)=>`<button type="button" data-act="${id}" aria-label="${title}" title="${title}" class="icon-btn">${icon(img,20)}</button>`
export const stone=c=>`<i class="mini s${c}" aria-hidden="true"></i>`
export const read=(key,d)=>{try{return JSON.parse(localStorage.getItem('zkgo.'+key))??d}catch{return d}}
export const save=(key,v)=>{try{localStorage.setItem('zkgo.'+key,JSON.stringify(v))}catch{}}
let sound=read('sound',true),ctx,timer,coords=read('coords',true)
export function clickStone(white=false) {
  if(!sound || !window.AudioContext) return
  try{
    ctx ||= new AudioContext()
    if(ctx.state==='suspended')ctx.resume()
    const t=ctx.currentTime
    for(const [hz,amp,dur] of [[780,.095,.055],[1450,.06,.038],[2300,.035,.02],[360,.07,.085]]) {
      const osc=ctx.createOscillator(),gain=ctx.createGain()
      osc.frequency.value=hz*(white?1.1:1)*(1+Math.random()*.035)
      gain.gain.setValueAtTime(amp,t)
      gain.gain.exponentialRampToValueAtTime(.0001,t+dur)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t);osc.stop(t+dur)
    }
  }catch{}
}
export function toast(msg){
  const el=$('#toast')
  el.textContent=msg;el.classList.add('on')
  clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('on'),2550)
}
const dialog=$('dialog')
export function close(){dialog.close()}
export function modal(title,content){
  dialog.innerHTML=`<div class="modal-head"><h2 id="modalTitle">${title}</h2>${tool('close','close','关闭')}</div><div class="modal-body">${content}</div>`
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
dialog.addEventListener('click',e=>{if(e.target===dialog)close()})
const player=new Audio()
function meter(el,caption,percent){
  const value=Number.isFinite(percent)?Math.min(100,Math.max(0,percent)):null
  if(!el.querySelector('progress'))el.innerHTML='<span></span><progress max="100"></progress>'
  el.firstElementChild.textContent=caption+(value==null?'…':' · '+value+'%')
  el.lastElementChild.setAttribute('aria-label',caption)
  if(value==null)el.lastElementChild.removeAttribute('value')
  else el.lastElementChild.value=value
}
const downloads=document.createElement('div')
downloads.className='downloads'
document.body.append(downloads)
function floating(key,title,value){
  let el=downloads.querySelector('.'+key)
  if(!title){el?.remove();return}
  if(!el){
    el=document.createElement('div')
    el.className='meter paper '+key
    downloads.append(el)
  }
  meter(el,title,value)
}
window.addEventListener('zkgo:loading',({detail})=>floating('model',detail?.loading,detail?.percent))
const tracks=['','lake','rain','river'], names=['关闭音乐','湖上清弦','雨夜琴声','江月辞']
let track=read('track',0),volume=read('volume',45)
if(document.documentElement.hasAttribute('data-portable'))track=0
player.loop=true
player.volume=volume/100
document.body.dataset.wood=read('wood',0)
function musicBadge(){
  document.querySelector('[data-act=music]')?.classList.toggle('playing',!player.paused)
}
function buffering(){
  let value
  if(track&&player.duration>0&&Number.isFinite(player.duration)){
    let buffered=0
    for(let i=0;i<player.buffered.length;i++)buffered+=player.buffered.end(i)-player.buffered.start(i)
    value=Math.min(100,Math.round(100*buffered/player.duration))
  }
  const el=$('#music-progress')
  const loading=track&&!player.error&&value!==100
  const caption=player.error?'加载失败，请重选曲目':value===100?'音乐已就绪':'缓冲《'+names[track]+'》'
  if(el){
    el.hidden=!track
    if(track)meter(el,caption,player.error?0:value)
  }
  floating('music-load',!dialog.open&&loading?caption:null,value)
}
for(const key of ['progress','playing','loadedmetadata','canplaythrough','waiting','error','suspend'])
  player.addEventListener(key,buffering)
dialog.addEventListener('close',buffering)
player.onplaying=player.onpause=musicBadge
function chooseTrack(i){
  track=i;save('track',i);player.pause()
  if(!i){player.removeAttribute('src');player.load();buffering();return}
  player.src=new URL('./assets/'+tracks[i]+'.mp3',import.meta.url).href
  buffering()
  player.play().catch(e=>{
    if(e.name!=='AbortError')toast('音乐未能播放，请重新选择曲目')
  })
}
// Resume a remembered selection only after a real gesture.
document.addEventListener('click',e=>{
  if(track&&!e.target.closest('[data-act^="track-"]'))chooseTrack(track)
},{once:true,capture:true})
function musicMenu(){
  modal('背景音乐',`<div class="sound-list">${names.map((n,i)=>btn('track-'+i,n+(i===track?icon('check'):''),i?'music':'mute','item '+(i===track?'chosen':''))).join('')}</div>
  <div class="meter" id="music-progress"></div>
  <label class="volume">音乐音量<input id="volume" type="range" min="0" max="100" value="${volume}"><output>${volume}%</output></label>
  <div class="sound-toggle">落子音效${btn('sound',sound?'已开启':'已关闭',sound?'sound':'mute','outline')}</div>`)
  buffering()
  $('#volume').oninput=e=>{
    volume=+e.target.value;player.volume=volume/100;save('volume',volume)
    $('dialog output').textContent=volume+'%'
  }
}
function applyTheme(value){
  const night=value==='night'
  document.documentElement.dataset.theme=night?'night':'day'
  $('meta[name="theme-color"]').content=night?'#101e23':'#f7f2e8'
}
applyTheme(read('theme','day'))
window.addEventListener('storage',e=>{
  if(e.key==='zkgo.theme')applyTheme(read('theme','day'))
})
function woodMenu(){
  modal('外观与棋盘',`<h3>页面主题</h3>
    <div class="themes" role="group" aria-label="页面主题">${[['day','水墨','sun'],['night','墨夜','moon']].map(([id,name,img])=>
      `<button type="button" data-act="theme-${id}" aria-pressed="${document.documentElement.dataset.theme===id}">${icon(img,20)}${name}${icon('check',16)}</button>`).join('')}</div>
    <h3>棋盘材质</h3><p class="summary">主题和棋盘可自由搭配，切换时保留当前棋局。</p>
    <div class="skins">${['金榧','胡桃','青瓷','月白'].map((name,i)=>`<button type="button" data-act="skin-${i}" aria-pressed="${document.body.dataset.wood==i}" class="skin"><span data-wood="${i}" class="sample"></span>${name}${document.body.dataset.wood==i?icon('check'):''}</button>`).join('')}</div>`)
}
export function header(active){
  const duel=active===2,root=duel?'../':'./'
  const guide=document.documentElement.hasAttribute('data-portable')?'':`<a href="${duel?'../':''}#guide" class="guide-entry" ${active===8?'aria-current="page"':''} ${duel?'target="_blank" rel="noopener" title="在新标签页打开新手指南"':''}>${icon('compass',18)}新手指南</a>`
  document.body.classList.toggle('duel',duel)
  $('header').innerHTML=`<div class="mast">
    <a class="logo" href="${root}" aria-label="泽坤围棋首页"><img src="${root}assets/mark.svg" width="44" height="44" alt="">泽坤<span>围棋</span></a>
    <nav>${duel?`<strong>${icon('users',21)} 十九路对弈厅</strong>${btn('help','对弈规则','info')}`:
      [['#plan','计划','学习计划',3],['#lesson','课堂','互动课堂',0],['#atlas-1','图解','棋理图解',5],['#practice','练习','专项练习',1],['#review','复盘','复盘室',4],['#academy','我的棋院','我的棋院',9]].map(([url,t,title,i])=>`<a href="${url}" aria-label="${title}" title="${title}" ${i===active?'aria-current="page"':''}>${i===9?icon('chart',16):''}${t}</a>`).join('')}</nav>
    <div class="prefs">${tool('music','music','背景音乐与落子音效')}${tool('wood','layers','切换页面主题与棋盘外观')}<b></b>${guide}<a class="gate" href="${duel?'../#lesson':'./play/'}">${icon(duel?'book':'users')}${duel?'返回教学':'对弈厅'}</a></div>
  </div>`
  musicBadge()
  if(document.documentElement.hasAttribute('data-portable')){
    $('.logo').removeAttribute('href')
    $('.gate').remove()
    $('[data-act=music]').remove()
  }
}

let shown, moveHandler
const board=$('#board')
const frames=new WeakMap()
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
// Only a single forward play can collect stones. Repaints for hints and
// coordinates share its animation clock, even if the worker responds early.
function moveFrame(el,state,options){
  const old=frames.get(el),before=options.before??old?.state
  const {b,n,last,turn,key}=state,now=performance.now()
  const frame={state}
  frames.set(el,frame)
  if(reducedMotion.matches||last==null||last<0||!b[last])return
  if(old?.state.key===key&&old.state.last===last){
    if(!old.motion||now-old.motion.start>=420)return
    frame.motion=old.motion
  }else if(options.animate){
    const taken=[]
    if(before?.n===n&&before.turn!==turn&&!before.b[last]){
      for(let p=0;p<b.length;p++){
        if(p===last||b[p]===before.b[p])continue
        if(b[p]||before.b[p]!==turn)return
        taken.push(p)
      }
    }
    frame.motion={start:now,taken}
  }else return
  el.style.setProperty('--age',(frame.motion.start-now)+'ms')
  return frame.motion
}
export function renderBoard(state,options={}) {
  shown=[state,options]
  paintBoard(board,state,options)
}
export function paintBoard(board,state,options={}) {
  const {n,b,last,turn}=state
  const {target,dead=[],owners,canPlay=true,wrong,preview=turn,inspect}=options
  const motion=moveFrame(board,state,options)
  const pad=n===9?8.7:n===13?6.6:5.2
  const d=(100-2*pad)/(n-1)
  const stars=n===9?[2,6]:n===13?[3,9]:[3,9,15]
  const pos=i=>pad+d*i
  board.style.setProperty('--d',d+'%')
  board.className='board n'+n+(canPlay?' active':'')+(' turn'+preview)+(options.thinking?' thinking':'')
  let svg='',cells=''
  for(let i=0;i<n;i++){
    svg+=`M${pos(i)},${pad}V${100-pad}M${pad},${pos(i)}H${100-pad}`
    if(options.coords??coords)cells+=`<span class="coord" style="top:${pad*.36}%;left:${pos(i)}%">${letters[i]}</span><span class="coord" style="left:${pad*.36}%;top:${pos(i)}%">${n-i}</span>`
  }
  for(let p=0;p<b.length;p++){
    const x=p%n,y=Math.floor(p/n),c=b[p]
    const star=(stars.includes(x)&&stars.includes(y))||x===y&&x===(n-1)/2
    let cls=c?'piece s'+c+(p===last?' last':'')+(motion&&p===last?' drop':'')+(dead.includes(p)?' dead':''):'empty'+(star?' star':'')
    if(target===p)cls+=' target'
    if(inspect?.points.has(p))cls+=' selected-stone'
    if(inspect?.liberties.has(p))cls+=' liberty'
    if(wrong===p)cls+=' wrong'
    cells+=`<button class="point ${cls}" data-p="${p}" aria-label="${label(n,p)}${['',' 黑子',' 白子'][c]}" style="left:${pos(x)}%;top:${pos(y)}%" tabindex="${p===(last>=0&&last!=null?last:(b.length-1)/2)?0:-1}">${owners&&owners[p]&&(!c||dead.includes(p))?'<i class="area a'+owners[p]+'"></i>':''}</button>`
  }
  const focused=board.contains(document.activeElement)?document.activeElement.dataset.p:null
  board.innerHTML=`<svg class="lines" viewBox="0 0 100 100"><path d="${svg}" fill="none"/><rect x="${pad}" y="${pad}" width="${100-2*pad}" height="${100-2*pad}" fill="none"/></svg>`+cells
  motion?.taken.forEach((p,i)=>{
    const piece=document.createElement('i')
    piece.className='collected s'+turn
    piece.setAttribute('aria-hidden','true')
    piece.style.cssText=`left:${pos(p%n)}%;top:${pos(Math.floor(p/n))}%;--lag:${Math.min(i,6)*8}ms`
    const remove=()=>piece.remove()
    piece.addEventListener('animationend',remove,{once:true})
    piece.addEventListener('animationcancel',remove,{once:true})
    board.append(piece)
  })
  if(focused!=null) board.querySelector('[data-p="'+focused+'"]')?.focus({preventScroll:true})
}
board.onclick=e=>{const el=e.target.closest('[data-p]');if(el)moveHandler(+el.dataset.p)}
board.onkeydown=e=>{
  const n=shown[0].n,p=Number(e.target.dataset.p)
  const q=({ArrowUp:p-n,ArrowDown:p+n,ArrowLeft:p-1,ArrowRight:p+1})[e.key]
  if(q!=null){e.preventDefault();board.querySelector('[data-p="'+q+'"]')?.focus()}
}
export const boardExtras=(match=false)=>tool('coords','grid','显示或隐藏坐标')+(match?btn('immerse','沉浸','focus','immerse-toggle'):tool('full',document.body.classList.contains('full')?'shrink':'focus','切换大棋盘'))
function full(){
  document.body.classList.toggle('full')
  const el=$('[data-act=full]')
  if(el)el.innerHTML=icon(document.body.classList.contains('full')?'shrink':'focus',20)
}
export function bind(move,action) {
  moveHandler=move
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&document.body.classList.contains('full'))full()})
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-act]')
    if(!el)return
    const a=el.dataset.act
    if(a==='music')musicMenu()
    else if(a==='wood')woodMenu()
    else if(a==='theme-night'||a==='theme-day'){
      const value=a.slice(6)
      applyTheme(value);save('theme',value)
      dialog.querySelectorAll('[data-act^="theme-"]').forEach(button=>button.setAttribute('aria-pressed',button===el))
    }
    else if(a.startsWith('track-')){chooseTrack(+a.at(-1));musicMenu()}
    else if(a.startsWith('skin-')){document.body.dataset.wood=a.at(-1);save('wood',a.at(-1));woodMenu()}
    else if(a==='sound'){
      sound=!sound;save('sound',sound);musicMenu()
      if(sound)clickStone()
    }else if(a==='close')close()
    else if(a==='coords'){coords=!coords;save('coords',coords);renderBoard(...shown)}
    else if(a==='full')full()
    else action(a)
  })
}
