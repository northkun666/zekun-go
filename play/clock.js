// Japanese byo-yomi. A period is lost only when used up. Unused time in
// the current period is restored on a completed move, never on a pause.
export function validConfig(cfg){
 return cfg&&['minutes','seconds','periods'].every(k=>Number.isInteger(cfg[k]))&&
  cfg.minutes>=0&&cfg.minutes<=180&&cfg.seconds>=1&&cfg.seconds<=120&&cfg.periods>=1&&cfg.periods<=10
}
export function makeClock(cfg){
 if(!validConfig(cfg))return null
 const {minutes,seconds,periods}=cfg
 const player=()=>({main:minutes*60000,extra:seconds*1000,left:periods})
 return {minutes,seconds,periods,side:0,at:0,players:[null,player(),player()]}
}
export function validClock(c){
 return !!validConfig(c)&&Array.isArray(c.players)&&[0,1,2].includes(c.side)&&Number.isSafeInteger(c.at)&&
  c.players.length===3&&c.players.slice(1).every(t=>t&&Number.isInteger(t.main)&&t.main>=0&&t.main<=c.minutes*60000&&
    Number.isInteger(t.extra)&&t.extra>=0&&t.extra<=c.seconds*1000&&Number.isInteger(t.left)&&t.left>=0&&t.left<=c.periods)
}
export function remaining(c,side,now=Date.now()){
 const t={...c.players[side]}
 if(c.side!==side||!t.left)return t
 let elapsed=Math.max(0,now-c.at)
 const used=Math.min(elapsed,t.main)
 t.main-=used;elapsed-=used
 while(t.left&&elapsed>=t.extra){
   elapsed-=t.extra
   t.extra=--t.left?c.seconds*1000:0
 }
 if(t.left)t.extra-=elapsed
 return t
}
export function switchClock(c,next,move=false,now=Date.now()){
 if(!c||c.side===next&&!move)return
 if(c.side){
   const t=remaining(c,c.side,now)
   if(move&&t.left)t.extra=c.seconds*1000
   c.players[c.side]=t
 }
 c.side=next;c.at=now
}
export function flagFall(game,now=Date.now()){
 const c=game.clock
 if(!c?.side||game.result||remaining(c,c.side,now).left)return false
 game.result=c.side===1?'白胜（黑超时）':'黑胜（白超时）'
 switchClock(c,0,false,now)
 game.request=0;game.confirm=0;game.scoring=false;game.dead=[];game.rev++
 return true
}
export function timeLabel(t){
 const sec=Math.ceil((t.main||t.extra)/1000)
 const pad=n=>String(n).padStart(2,'0')
 return pad(Math.floor(sec/60))+':'+pad(sec%60)
}
export const ruleLabel=c=>!c?'不限时':(c.minutes?c.minutes+' 分钟':'纯读秒')+' · '+c.periods+' × '+c.seconds+' 秒'
