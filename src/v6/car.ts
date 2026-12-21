// Closed training course. Distances in metres, fixed steering integration at 60 Hz.
// Heading 0 points along the positive X axis. Positive yaw turns towards +Z.
import { parking, type RoadUser } from './traffic.ts'
export type Rect=RoadUser & {w:number;d:number}
export const bays=[2,4,5] as const
export const bayPoint=(i:number)=>parking[bays[i]]
const limit=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))
const approach=(x:number,to:number,s:number)=>x+limit(to-x,-s,s)
const length=2.10, width=1.01
export function touching(p:RoadUser, angle:number, box:Rect){
 const dx=box.x-p.x,dz=box.z-p.z,c=Math.cos(angle),s=Math.sin(angle),a=Math.abs(c),b=Math.abs(s)
 if(Math.abs(dx)>box.w/2+length*a+width*b||Math.abs(dz)>box.d/2+length*b+width*a)return false
 return Math.abs(dx*c+dz*s)<length+box.w/2*a+box.d/2*b&&Math.abs(dz*c-dx*s)<width+box.w/2*b+box.d/2*a
}
export class RoadTest {
 active=false
 bay=0
 x=bayPoint(0).x
 z=bayPoint(0).z
 yaw=0
 speed=0
 distance=0
 steering=0
 hold=new Set<string>()
 blocked=false
 private clock=0
 private walls:Rect[]
 constructor(bounds:Rect[]){
 this.walls=bounds.filter(o=>o.z+o.d/2>8&&o.z-o.d/2<16.4&&!bays.some((_,i)=>o.z===bayPoint(i).z&&o.x===bayPoint(i).x))
 }
 get entry(){return {x:bayPoint(this.bay).x,z:16.95}}
 get parkingIndex(){
 if(Math.abs(this.speed)>.12||Math.abs(Math.sin(this.yaw))>.49)return -1
 return bays.findIndex((_,i)=>Math.abs(this.x-bayPoint(i).x)<1.45&&Math.abs(this.z-bayPoint(i).z)<1.16)
 }
 reset(index=this.bay){
 this.bay=Number.isInteger(index)&&index>=0&&index<bays.length?index:0
 this.x=bayPoint(this.bay).x;this.z=bayPoint(this.bay).z
 this.yaw=this.speed=this.steering=this.distance=this.clock=0
 this.blocked=this.active=false;this.hold.clear()
 }
 enter(p:RoadUser){
 if(this.active||Math.hypot(this.entry.x-p.x,this.entry.z-p.z)>1.45)return false
 this.hold.clear();this.active=true;return true
 }
 leave(){
 if(!this.active||this.parkingIndex<0)return false
 this.reset(this.parkingIndex);return true
 }
 step(seconds:number){
 if(!this.active||seconds<=0||!Number.isFinite(seconds))return
 const h=1/60
 this.clock+=Math.min(.25,seconds)
 while(this.clock+1e-10>=h){
 this.clock-=h
 const gas=this.hold.has('gas'), reverse=this.hold.has('reverse')
 const target=this.hold.has('brake')||gas===reverse?0:gas?8.5:-3.1
 const turn=+this.hold.has('right')-+this.hold.has('left')
 this.steering=approach(this.steering,turn*.59,2.7*h)
 this.speed=approach(this.speed,target,(this.hold.has('brake')||target*this.speed<0?9:target?3.4:2.9)*h)
 const d=this.speed*h,angle=d*Math.tan(this.steering)/2.65
 if(!d)continue
 const yaw=this.yaw+angle
 const x=this.x+d*Math.cos(this.yaw+angle/2),z=this.z+d*Math.sin(this.yaw+angle/2)
 const side=length*Math.abs(Math.sin(yaw))+width*Math.abs(Math.cos(yaw))
 this.blocked=x< -22||x>59.5||z-side<8.08||z+side>16.38||this.walls.some(o=>touching({x,z},yaw,o))
 if(this.blocked){this.speed=0;continue}
 this.x=x;this.z=z;this.yaw=yaw;this.distance+=d
 }
 }
}
