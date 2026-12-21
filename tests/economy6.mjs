// Fixed business policy, no random reseeding. No player operations between 30-second checkpoints.
// Run via node --import tsx tests/economy6.mjs. Each independent trial starts with 120 lei.
import {strict as assert} from 'node:assert'
import {marketToday,contestOffer,venues} from '../src/v6/market.ts'
for (const version of [5,6]){
const {Session}=await import('../src/v'+version+'/session.ts')
const {Navigation}=await import('../src/v'+version+'/nav.ts')
const {createShops}=await import('../src/v'+version+'/shops.ts')
const {parking}=await import('../src/v'+version+'/traffic.ts')
const {initial,profit,ownershipCost,cafeBuy}=await import('../src/v'+version+'/business.ts')
const {milestones}=await import('../src/v'+version+'/enterprise.ts')
const obstacles=[...createShops().obstacles,...parking]
const nav=()=>new Navigation(obstacles)
for(const mode of (version===5?['bakery','network']:['bakery','network','planner'])){
 let s=new Session(initial(),nav())
 const act=c=>{const r=s.handle(typeof c==='string'?{type:'enterprise',action:c}:c);assert.ok(r.ok,JSON.stringify(c)+' '+r.message)}
 act({type:'hire',worker:1});act({type:'role',worker:1,role:'all'})
 act({type:'autoSupply'})
 if(mode!=='bakery'){
  act('borrow:100');act({type:'leaseCafe'});act({type:'barista'});act('leaseFlora');act('florist')
 }
 const purchase=[0,0,0]
 for(let t=30;t<=7200;t+=30){
  s.advance(30)
  const g=s.g
  if(milestones(g)[g.plus.tier]?.ready)act('claim')
  if(g.plus.debt&&g.cash>=200)act('repay:100')
  if(mode==='planner'&&g.cash>=140){
    if(g.market.supplier===-1&&g.cash>=280)act('coop:2')
    if(!g.market.contest){
     const options=venues.map((_,i)=>({venue:i,ratio:marketToday(g,1).demand[i]*[13,10,7][i]/contestOffer(g,i).target}))
     options.sort((a,b)=>b.ratio-a.ratio)
     if(options[0].ratio>=115)act('contest:'+options[0].venue)
    }
  }
  if(!g.owned&&g.cash>ownershipCost+100){act({type:'own'});purchase[0]=t}
  if(g.cafe.status==='rent'&&g.cash>cafeBuy+100){act({type:'buyCafe'});purchase[1]=t}
  if(g.plus.flora.status===1&&g.cash>(version===5?540:2200)+100){act('buyFlora');purchase[2]=t}
  if(t%180===0){
    const raw=s.save()
    s=Session.load(raw,nav())
    assert.deepEqual(s.g,g)
  }
  if([300,1800,3600,7200].includes(t))console.log('v'+version,mode,t,JSON.stringify({sold:g.sold,coffees:g.cafe.sold,bouquets:g.plus.flora.sold,profit:profit(g),cash:g.cash,debt:g.plus.debt,purchase,won:g.market?.wins,missed:g.market?.misses}))
 }
}
}
