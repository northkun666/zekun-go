import {play} from './engine.js'
import {replay} from './play/session.js'

const key='zkgo.game-errors.v1'
export const categories={2:'提子',3:'布局',5:'打吃',7:'连接',18:'全局判断',23:'攻守',26:'脱先',28:'收官'}
export function validCard(card){
 if(!card||!Array.isArray(card.moves)||!Number.isSafeInteger(card.date)||!Number.isInteger(card.ply)||card.moves.length!==card.ply-1||card.moves.length>5000)return false
 if(![card.p,card.original].every(p=>Number.isInteger(p)&&p>=0&&p<361)||card.original===card.p)return false
 return Number.isFinite(card.loss)&&Number.isInteger(card.lesson)&&typeof card.reason==='string'&&card.id===card.date+'-'+card.ply
}
export function readCards(){
 try{return JSON.parse(localStorage.getItem(key)).filter(validCard)}catch{return []}
}
export function storeCards(cards){
 try{localStorage.setItem(key,JSON.stringify(cards.slice(0,240)));return true}catch{return false}
}
export function restoreCard(card){
 const h=replay({n:19,host:1,moves:card.moves})
 for(const p of [card.p,card.original]){
   if(play(h,p).error)throw Error('错题局面无效')
 }
 return h
}
export function mergeCards(old,record,notes){
 const fresh=[]
 for(const note of notes){
   const {date,moves,side}=record,{ply,p,reply,answer,reason,lesson,loss}=note
   const card={id:date+'-'+ply,date,ply,moves:moves.slice(0,ply-1),original:moves[ply-1],p,reply,answer,reason,lesson,loss,attempts:0,mastered:false}
   if(!validCard(card)||side!==(ply%2?1:2)||old.some(c=>c.id===card.id)||fresh.some(c=>c.id===card.id))continue
   try{restoreCard(card)}catch{continue}
   fresh.push(card)
 }
 return [...fresh,...old].slice(0,240)
}
export function collect(record,notes){
 const old=readCards(),cards=mergeCards(old,record,notes)
 return cards[0]===old[0]||storeCards(cards)
}
