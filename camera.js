import {tail} from './catalogue.js'
import R from '@dimforge/rapier3d-compat'
import {Vector3} from 'three'
const {sin,cos,abs,atan2,min,max,exp}=Math
const cap=(v,k)=>min(k,max(-k,v))
const angle=x=>atan2(sin(x),cos(x))
const buffer=new R.Ball(1.45),releaseBuffer=new R.Ball(.75)
const sphere=new R.Ball(.24),identity={x:0,y:0,z:0,w:1}
// One observation after each fixed physics tick. Never write to the body.
export class CameraRig {
 tick(r,dt,blocked=false){
  const fresh=this.owner!==r||this.body!==r.sim?.body||r.time<this.time||abs(r.s-this.s)>8
  if(fresh){this.clearance=0;this.tight=0}
  const follow=t=>fresh?1:1-exp(-dt/t)
  const slip=atan2(r.v,max(4,abs(r.u)))*Math.sign(r.u)
  const target=r.a+cap(slip*.37,.29)
  this.yaw=fresh?target:this.yaw+angle(target-this.yaw)*follow(.085)
  const lateral=fresh?0:(r.v-this.v+angle(r.a-this.a)*r.u)/dt
  const filter=(key,x,t)=>{this[key]=fresh?x:this[key]+(x-this[key])*follow(t)}
  filter('lean',cap(lateral,10),.11)
  filter('brake',cap(r.ax||0,11),.12)
  filter('pitch',r.pose?.pitch||0,.09)
  filter('roll',sin(r.pose?.roll||0),.12)
  // Use gear intent even when the tires cannot move the car. Keep the
  // elevated view through a brief neutral pause while rocking free.
  if(fresh)this.backHold=0
  if(r.motor?.reverse||r.u<-.55)this.backHold=.18
  else if(r.u>.35)this.backHold=0
  else if(r.u>-.18)this.backHold=max(0,this.backHold-dt)
  filter('backBlend',this.backHold>0?1:0,this.backHold>0?.18:.26)
  const b=this.backBlend
  this.reverse=b*b*(3-2*b)
  this.backing=this.backHold>0||this.reverse>.45
  // Lift the chase boom only while a stopped driver needs to see past the bonnet.
  filter("inspect",blocked && !this.backHold ? 1 : 0,.28)
  filter('reach',min(1,abs(r.u)/32),.22)
  // Anticipate tall obstructions before the centre ray crosses them.
  if(r.sim&&(this.reverse>.01||this.tight>.001)){
   const height=r.sim.body?r.sim.body.translation().y-.64:0
   const start=new Vector3(r.x,height+2.64,-r.y)
   const probe=new Vector3(-6*sin(this.yaw),1,6*cos(this.yaw))
   const {world,shape,body}=r.sim
   const hit=world.castShape(start,identity,probe,this.reverse>.01?buffer:releaseBuffer,0,1,true,undefined,undefined,shape,body)
   this.tight+=((hit?1:0)-this.tight)*(1-exp(-dt/(hit?.16:.38)))
  }
  else this.tight*=exp(-dt/.28)
  if(this.tight<.001)this.tight=0
  if(this.tight)this.clearance=0
  this.clearance*=exp(-dt/.22)
  this.s=r.s;this.a=r.a;this.v=r.v;this.time=r.time;this.owner=r;this.body=r.sim?.body
 }
 head(grade,pitch,roll,drop){
  return [cap((this.pitch-pitch)*.32+.2*(grade-this.pitch)+this.brake*.0018-min(.05,drop*.4),.075),
    cap(this.lean*.002,.02),-.3*sin(roll)+.1*this.roll]
 }
 // Sphere sweep from the sprung centre. Raise a blocked boom before pulling in.
 boom(sim,origin,delta){
  if(!sim)return origin.clone().add(delta)
  const cast=d=>{
   const hit=sim.world.castShape(origin,identity,d,sphere,0,1,true,undefined,undefined,sim.shape,sim.body)
   return hit?max(0,hit.time_of_impact-.02):1
  }
  const d=delta.clone()
  d.y+=this.clearance||0
  let t=cast(d)
  if(t<1){
   // Find a low clear angle. Immediate obstacle avoidance, damped release.
   const high=delta.clone();high.y+=9
   if(cast(high)===1){
    let lo=0,hi=9
    for(let i=0;i<6;i++){
     const mid=(lo+hi)/2
     d.y=delta.y+mid
     if(cast(d)===1)hi=mid
     else lo=mid
    }
    this.clearance=hi
    d.y=delta.y+hi
    t=1
   }else if(t*d.length()<4){
    // Near a vertical face, pull the camera towards the roof.
    d.copy(high);t=cast(d)
    if(t*d.length()<3){
     d.set(-delta.x*.04,5,-delta.z*.04);t=cast(d)
    }
   }
  }
  const result=origin.clone().addScaledVector(d,t)
  if(t===0){
   const up=new Vector3(0,1,0)
   for(const rise of [.4,.8,1.4,2,3]){
    const start=origin.clone().addScaledVector(up,rise)
    const hit=sim.world.castShape(start,identity,up,sphere,0,5,true,undefined,undefined,sim.shape,sim.body)
    if(!hit||hit.time_of_impact>3)return start.addScaledVector(up,hit?hit.time_of_impact-.2:4)
   }
   result.y+=4
  }
  return result
 }
 chase(cam,r,height,grade,heading,crest,roll){
  const yaw=this.yaw,dist=5.95+.78*this.reach+tail*(1-this.reverse)
  const slope=grade*cos(yaw-heading)
  const centre=new Vector3(r.x,height+.64,-r.y)
  const flip=min(1,abs(roll)/Math.PI)
  const delta=new Vector3(-dist*sin(yaw),2.36+crest*5-dist*slope+flip*1.3+this.reverse*2.8,dist*cos(yaw))
  const lift=this.inspect*(1-this.reverse)*(1-flip)
  delta.x*=1-.55*lift;delta.z*=1-.55*lift
  delta.y+=(6.8-delta.y)*lift
  if(this.tight>0){
   const t=this.tight
   delta.x*=1-.78*t;delta.z*=1-.78*t
   delta.y+=(6.3-delta.y)*t
  }
  cam.position.copy(this.boom(r.sim,centre,delta))
  const range=centre.distanceTo(cam.position)
  const ahead=(1-.8*lift)*(1-this.tight)*min(1,range/6)*(1-flip)*(1-this.reverse)
  const aim=centre.clone().add(new Vector3(3*sin(yaw),.64+3*slope-crest*5+this.brake*.01,-3*cos(yaw)).multiplyScalar(ahead))
  const aft=(1-this.tight)*.85*this.reverse*(1-flip)*min(1,range/6)
  aim.x-=aft*sin(yaw)
  aim.z+=aft*cos(yaw)
  cam.lookAt(aim)
  cam.rotateZ(this.roll*.1)
 }
}

// Eye rotation only. Right and down on a browser stick are positive.
// The mount and the chassis always stay in their original coordinate frame.
export class DriverLook {
 constructor(){this.clear()}
 clear(){this.yaw=0;this.pitch=0}
 apply(camera){
  if(this.yaw)camera.rotateY(this.yaw)
  if(this.pitch)camera.rotateX(this.pitch)
 }
 update(pad,dt,reduced){
  if(!pad.connected){this.clear();return}
  const x=pad.lookX||0,y=pad.lookY||0
  const follow=1-exp(-min(dt,.1)/(reduced ? .045 : .09))
  const limit=reduced ? .5 : 1
  this.yaw+=(-x*.96*limit-this.yaw)*follow
  this.pitch+=(-y*(y>0 ? .34 : .23)*limit-this.pitch)*follow
  if(!x&&abs(this.yaw)<.0005)this.yaw=0
  if(!y&&abs(this.pitch)<.0005)this.pitch=0
 }
}
