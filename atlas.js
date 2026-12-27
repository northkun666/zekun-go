import {topics,diagram} from './atlas-data.js'
import {$,icon,btn} from './ui.js'
import {label} from './engine.js'
const titles=['入门 · 规则与棋形','进阶 · 死活与布局','高级 · 攻防与取舍']
const num=n=>String(n).padStart(2,'0')
let page,query=''
function paint({s,red,teal,owners,caption},side){
  const {n,b}=s
  const id='a'+side,d=320/(n-1),pt=i=>24+i*d
  const r=d*.468
  const stars=n===19?[3,9,15]:[2,6]
  let grid='',ink=''
  for(let i=0;i<n;i++){
    grid+='M24 '+pt(i)+'H344M'+pt(i)+' 24V344'
    ink+='<text x="'+pt(i)+'" y="12">'+label(n,i)[0]+'</text><text x="10" y="'+pt(i)+'">'+(n-i)+'</text>'
  }
  const circle=(x,y,r,fill,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`
  for(const [i,c] of b.entries()){
    const x=i%n,y=Math.floor(i/n),cx=pt(x),cy=pt(y)
    if(stars.includes(x)&&stars.includes(y)||x===y&&x===(n-1)/2)ink+=circle(cx,cy,2.5,'#483122')
    if(c){
      ink+=circle(cx+.7,cy+1.6,r,'#42260966')+circle(cx,cy,r,'url(#'+id+c+')','stroke="#59402977" stroke-width=".7"')
    }else if(owners?.[i])ink+=`<rect x="${cx-r*.4}" y="${cy-r*.4}" width="${r*.8}" height="${r*.8}" fill="${owners[i]===1?'#282c29':'white'}" stroke="#64472d44"/>`
    if(teal.has(i))ink+=circle(cx,cy,r*.42,'#127367','stroke="#fafff2" stroke-width="1.5"')
    if(red.has(i)){
      ink+=circle(cx,cy,r*.7,'none','stroke="#fff7e9" stroke-width="5"')
      ink+=circle(cx,cy,r*.7,'none','stroke="#c13c25" stroke-width="3"')
    }
  }
  return `<figure><svg class="diagram" viewBox="0 0 368 368" role="img" aria-label="${caption}">
   <defs><radialGradient id="${id}1" cx="32%" cy="22%" r="80%"><stop stop-color="#616460"/><stop offset=".55" stop-color="#242424"/><stop offset="1" stop-color="#080909"/></radialGradient>
    <radialGradient id="${id}2" cx="31%" cy="20%" r="85%"><stop stop-color="white"/><stop offset=".66" stop-color="#faf8f4"/><stop offset="1" stop-color="#d4cec4"/></radialGradient>
   </defs>
   <path d="${grid}" stroke="#51331c" stroke-width="1.1" fill="none"/>
   <g text-anchor="middle" dominant-baseline="central" font-size="${n===9?12:10}" fill="#553820">${ink}</g>
   </svg><figcaption><b>${side===0?'甲':'乙'}</b> ${caption}</figcaption></figure>`
}
function list(){
 const find=query.trim().toLowerCase()
 $('#topic-list').innerHTML=titles.map((name,k)=>{
   const items=topics.slice(k*10,k*10+10).map(([term,tags,desc,why,notice],j)=>{
     const i=k*10+j+1
     if(find&&!(term+tags+desc+why+notice+num(i)).toLowerCase().includes(find))return ''
     return `<a class="item ${page===i?'chosen':''}" href="#atlas-${i}"><span>${num(i)}</span>${term}${icon('right',15)}</a>`
   }).join('')
   return items?'<h3>'+name+'</h3>'+items:''
 }).join('')||'<p class="fine">没有找到这个词。试试“打吃”或“厚势”。</p>'
}
export function atlas(i){
 page=Math.min(30,Math.max(1,i||1))
 const [term,,desc,why,notice,figures]=topics[page-1]
 const drawings=figures.map(f=>diagram(page,f))
 $('#plan').innerHTML=`<div class="library">
   <aside class="paper topic-picker"><div class="eyebrow"><h2>棋理图解</h2>${btn('browse','目录','list','catalog')}</div>
     <div class="topic-search"><input type="search" id="lookup" placeholder="查术语、棋形、棋诀…" aria-label="查找围棋术语">
     <div id="topic-list"></div></div></aside>
   <article class="paper reading">
    <div class="eyebrow"><div class="kicker">${titles[Math.floor((page-1)/10)]}　/　${num(page)}</div><a href="#day-${page}">第 ${page} 天课堂 ${icon('arrow',16)}</a></div>
    <h1>${term}</h1><p>${desc}</p>
    <div class="diagrams">${drawings.map(paint).join('')}</div>
    <div class="legend">${drawings.some(d=>d.red.size)?'<span>红圈　关键点</span>':''}${drawings.some(d=>d.teal.size)?'<span class="teal">青点　'+(figures.every(f=>!f[3])?'这块棋的气':'对照位置')+'</span>':''}${figures.some(f=>f[6])?'<span class="squares">方块　空点归属</span>':''}</div>
    <h3>看懂这两幅图</h3><p>${why}</p><h3>容易看错的地方</h3><p>${notice}</p>
    <div class="playback">${page===1?'<span></span>':`<a href="#atlas-${page-1}">${icon('left')} ${topics[page-2][0]}</a>`}
    ${page===30?'<a href="#plan">回到学习计划</a>':`<a href="#atlas-${page+1}">${topics[page][0]} ${icon('right')}</a>`}</div>
   </article></div>`
 $('#lookup').value=query
 $('#lookup').oninput=e=>{query=e.target.value;list()}
 $('#topic-list').onclick=e=>{
   if(e.target.closest('a')?.hash===location.hash)$('.topic-picker').classList.remove('expanded')
 }
 $('#lookup').onkeydown=e=>{if(e.key==='Enter')$('#topic-list a')?.click()}
 $('[data-act=browse]').onclick=()=>{
   if($('.topic-picker').classList.toggle('expanded'))scrollToTopic()
 }
 list()
 scrollToTopic()
 function scrollToTopic(){
   const active=$('#topic-list .chosen')
   if(active)$('#topic-list').scrollTop=active.offsetTop-100
 }
}
