// Local calendar days, so evening practice remains on the user's own date.
export function dayKey(d=new Date()){
 return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
}
export function offsetDay(key,n){
 const [y,m,d]=key.split('-').map(Number)
 return dayKey(new Date(y,m-1,d+n,12))
}
export function monday(date=new Date()){
 return offsetDay(dayKey(date),-((date.getDay()+6)%7))
}
export const skills=['布局','死活','攻防','计算','官子']
export const lessonsBySkill=[[1,3,18,19,20,21,22],[6,9,11,15,16],[5,7,12,17,23,24,25,26],[2,4,8,13,14,27],[10,28,29,30]]
export const skillOf=n=>lessonsBySkill.findIndex(list=>list.includes(n))
export function getLog(key,fallback){
 try{return JSON.parse(localStorage.getItem('zkgo.'+key))??fallback}catch{return fallback}
}
export function putLog(key,data){
 try{localStorage.setItem('zkgo.'+key,JSON.stringify(data));return true}catch{return false}
}
export const archived=()=>{
 const a=getLog('matches',[])
 return Array.isArray(a)?a.filter(g=>g&&Number.isSafeInteger(g.date)&&g.n===19&&Array.isArray(g.moves)):[]
}
export function archive(record){
 const list=archived()
 if(list.some(g=>g.date===record.date))return true
 list.unshift(record)
 for(const limit of [100,60,25,10])if(putLog('matches',list.slice(0,limit)))return true
 return false
}
export function tallies(games){
 const rated=games.filter(g=>g.side&&g.result&&g.mode!=='shared')
 const wins=rated.filter(g=>g.result.startsWith(g.side===1?'黑胜':'白胜')).length
 const ai=games.filter(g=>g.mode==='ai'&&Number.isInteger(g.turns))
 const sum=k=>ai.reduce((acc,g)=>acc+(g[k]||0),0)
 return {rated:rated.length,wins,turns:sum('turns'),help:sum('help'),exact:sum('exact')}
}
export const assistance=(moves,side,startAt,levels)=>{
 let turns=0,help=0,exact=0
 for(let i=startAt;i<moves.length;i++)if(moves[i]>=0&&i%2===side-1){
   turns++
   if(levels[i])help++
   if(levels[i]===3)exact++
 }
 return {turns,help,exact}
}
export function noteTry(id,lesson,correct,day=dayKey()){
 const log=getLog('training',{})
 const row=log[day]??={}
 if(id in row||skillOf(lesson)<0)return
 row[id]=correct?lesson:-lesson
 const entries=Object.entries(log).sort(([a],[b])=>a.localeCompare(b)).slice(-366)
 putLog('training',Object.fromEntries(entries))
}
export function trends(log){
 const radar=skills.map(()=>[0,0]),points=[]
 for(const [day,row] of Object.entries(log).sort(([a],[b])=>a.localeCompare(b))){
   let ok=0,count=0
   for(const item of Object.values(row)){
     const skill=skillOf(Math.abs(item))
     if(skill<0)continue
     if(item>0){ok++;radar[skill][0]++}
     radar[skill][1]++;count++
   }
   if(count)points.push({day,ok,count,value:Math.round(100*ok/count)})
 }
 return {points,radar}
}
export function daily(log,finished,games,today=dayKey()){
 const days={}
 const row=d=>days[d]??={questions:0,lessons:0,games:0}
 for(const [d,a] of Object.entries(log))row(d).questions=Object.keys(a).length
 for(const d of Object.values(finished||{})){
   const [year,m,day]=String(d).split('-').map(Number)
   if(year&&m&&day)row(dayKey(new Date(year,m-1,day))).lessons++
 }
 for(const g of games)if(g.moves.length>0)row(dayKey(new Date(g.date))).games++
 let streak=0,d=days[today]?today:offsetDay(today,-1)
 while(days[d]){streak++;d=offsetDay(d,-1)}
 return {days,streak,current:days[today]||{questions:0,lessons:0,games:0}}
}
export function suggestions(cards,missed=[],test=[]){
 const counts=new Map()
 function add(n,key){
   if(skillOf(n)<0)return
   if(!counts.has(n))counts.set(n,{lesson:n,game:0,quiz:0,week:0})
   counts.get(n)[key]++
 }
 for(const card of cards)if(!card.mastered)add(card.lesson,'game')
 for(const i of missed)add(Math.floor(i/2)+1,'quiz')
 for(const n of test)add(n,'week')
 const priority=r=>r.game*4+r.week*2+r.quiz
 return [...counts.values()].sort((a,b)=>priority(b)-priority(a)).slice(0,3)
}
