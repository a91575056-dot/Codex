// Prices in whole lei and commercial days starting at 06:00.
import type { Game, Result } from './business.ts'
export const dayLength=180
export const flowerShopPrice=2200
export const venues=['Miez','Zori','Flora'] as const
const calendar=[
 {label:'Zi de cartier',demand:[100,100,100]},
 {label:'Lucrări pe stradă',demand:[75,85,85]},
 {label:'Conferință la birouri',demand:[115,120,70]},
 {label:'Ploaie',demand:[85,76,90]},
 {label:'Piață de weekend',demand:[110,118,75]},
 {label:'Nunți în parc',demand:[78,73,115]},
 {label:'Birouri închise',demand:[83,64,80]},
]
export const marketDay=(g:Game)=>Math.floor(g.time/dayLength)
export const marketToday=(g:Game,offset=0)=>calendar[(marketDay(g)+offset)%calendar.length]
export const deliveryFee=[6,3,4]
export const cooperativeCost=180
export const changeCost=50
export const cooperativePrices=[48,17,20]
export const entryCost=25

export function openMarket(){
 return {
  supplier:-1, // one reserved slot on a cooperative delivery van
  wins:0,
  misses:0,
  contest:null as null|{venue:number;day:number;start:number;target:number;reward:number},
  last:null as null|{venue:number;day:number;score:number;target:number;paid:number}
 }
}
export function delivery(g:Game,venue:number,base:number){
 return g.market.supplier===venue?cooperativePrices[venue]:base+deliveryFee[venue]
}
export function outletOpen(g:Game,venue:number){
 return venue===0||(venue===1&&g.cafe.status!=='closed')||(venue===2&&!!g.plus.flora.status)
}
const sales=(g:Game,i:number)=>i===0?g.sold:i===1?g.cafe.sold:g.plus.flora.sold
export function contestOffer(g:Game,i:number){
 // Yesterday's champions draw tougher opponents. The threshold is frozen at
 // booking, so investments and pricing can be changed in response.
 const pressure=Math.min(3,Math.floor(g.market.wins/3))
 return {venue:i,day:marketDay(g)+1,start:0,target:[11,9,6][i]+pressure,reward:70+10*pressure}
}
export function contestScore(g:Game){
 const c=g.market.contest
 return c&&marketDay(g)>=c.day?sales(g,c.venue)-c.start:0
}
export function reserve(g:Game,key:string,i:number):Result{
 const m=g.market
 const no=(message:string)=>({ok:false,message})
 if(!Number.isInteger(i)||!outletOpen(g,i))return no('Deschide mai întâi afacerea.')
 if(key==='coop'){
   if(m.supplier===i)return no('Ruta este deja rezervată.')
   const cost=m.supplier===-1?cooperativeCost:changeCost
   if(g.cash<cost)return no('Fonduri insuficiente.')
   g.cash-=cost;g.ledger.investment+=cost;m.supplier=i
   return {ok:true,message:'Ruta este rezervată.'}
 }
 if(key!=='contest'||m.contest)return no('Ai deja un stand rezervat.')
 if(g.cash<entryCost)return no('Fonduri insuficiente.')
 g.cash-=entryCost;g.ledger.marketing+=entryCost;m.contest=contestOffer(g,i)
 return {ok:true,message:'Stand rezervat pentru mâine.'}
}
export function settleDay(g:Game){
 const m=g.market,c=m.contest
 if(!c)return
 if(marketDay(g)===c.day){c.start=sales(g,c.venue);return}
 const score=contestScore(g)
 const paid=score>=c.target?c.reward:0
 m.last={venue:c.venue,day:c.day,score,target:c.target,paid}
 if(paid){g.cash+=paid;g.ledger.revenue+=paid;m.wins++}
 else m.misses++
 m.contest=null
}

export function marketValid(g:Game){
 const m=g.market,day=marketDay(g)
 const count=(n:number)=>Number.isSafeInteger(n)&&n>=0
 const validVenue=(i:number)=>count(i)&&i<venues.length
 if(!m||!(m.supplier===-1||validVenue(m.supplier))||!count(m.wins)||!count(m.misses)||m.wins+m.misses>Math.floor(day/2))return false
 if(m.supplier!==-1&&g.ledger.investment<cooperativeCost)return false
 if((m.wins+m.misses+Number(!!m.contest))*entryCost>g.ledger.marketing)return false
 const c=m.contest
 if(c!==null){
  const offer=contestOffer(g,c.venue)
  if(!validVenue(c.venue)||c.target!==offer.target||c.reward!==offer.reward||!count(c.day)||c.day===0||c.day<day||c.day>day+1||
   !count(c.start)||(c.day>day?c.start!==0:c.start>sales(g,c.venue)))return false
 }
 const last=m.last
 if(last===null)return m.wins+m.misses===0
 if(!validVenue(last.venue)||!count(last.day)||last.day===0||last.day>=day||!count(last.score)||last.score>sales(g,last.venue))return false
 const won=last.score>=last.target
 if(won?!m.wins:!m.misses)return false
 const level=Math.min(3,Math.floor((m.wins-Number(won))/3))
 return last.target===[11,9,6][last.venue]+level&&last.paid===(won?70+10*level:0)
}
