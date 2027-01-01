import R from '@dimforge/rapier3d-compat'
import {Vector3 as V,Quaternion as Q} from 'three'
import {readFileSync} from 'node:fs'
import {ready} from './rigid.js'
import {kinetic,fresh,account} from './damage.js'
import assert from 'node:assert/strict'
// Compile only the lab's collision phase, excluding wheel forces and pose updates.
const src=readFileSync(new URL('./rigid.js',import.meta.url),'utf8')
const block=src.slice(src.indexOf('const velocity=this.crash?'),src.indexOf('this.effects?.step(this,dt)'))
assert.ok(block.includes('account(this,hits)'))
const step=Function('Q','R','V','kinetic','account',`return function(dt){
 const {world,body,shape,events,floor}=this.sim, origin=new V().copy(body.translation()), q=new Q().copy(body.rotation())
 const {min,max}=Math,mass=1120,centre=origin,tail=0
 ${block}
 return [loss,hits.size]
}`)(Q,R,V,kinetic,account)
await ready
export function trial(kind,hz,speed,duration){
 const dt=1/hz, world=new R.World({x:0,y:-9.81,z:0}),D=R.ColliderDesc
 world.timestep=dt
 const ground=kind==='floor'||kind==='both',repeat=kind==='repeat',strike=repeat||kind==='strike'||kind==='split'
 const floor=world.createCollider(D.cuboid(10,.5,100).setTranslation(0,ground?-.5:-10,0))
 if(kind==='split')for(const z of [-50,50])world.createCollider(D.cuboid(.1,.2,50).setTranslation(.1,.55,z).setFriction(.26).setRestitution(.25))
 else if(kind!=='floor'&&kind!=='free')world.createCollider(D.cuboid(.1,.2,100).setTranslation(.1,.55,0).setFriction(.26).setRestitution(.25))
 world.step()
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true).setCanSleep(false)
 .setTranslation(strike?-1.15:-.89,ground?.44:.6,0).setLinvel(strike?5:0,0,-speed))
 const shape=world.createCollider(D.roundCuboid(.81,.36,1.86,.08).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setMass(1120).setFriction(.35).setRestitution(.08),body)
 const events=new R.EventQueue(true),c={sim:{world,body,shape,events,floor},floorImpacts:true,crash:fresh(),time:0,hit:0,penalty:0,damage:0,impacts:0,peakImpulse:0,floorNs:0,wheels:[-.8,.8].flatMap(side=>[1.16,-1.39].map(forward=>({side,forward})))}
 let normal=0,tangent=0,diss=0,ticks=0,paid=0
 const strikes=[]
 for(let i=0;i<hz*duration;i++){
  // Vertical guide cancels gravity when floor is absent. Re-strike by external impulse after separation.
  const push=repeat&&i===hz/2?5600:strike||kind==='floor'||kind==='free'?0:3000*dt
  body.applyImpulse({x:push,y:ground?0:1120*9.81*dt,z:0},true)
  const v=body.linvel(),prev=c.crash.work
  const [loss,n]=step.call(c,dt)
  const u=body.linvel()
  normal+=1120*(v.x-u.x)
  tangent+=1120*(u.z-v.z)
  diss+=loss;ticks+=+(n>0);paid+=+(c.crash.work>prev)
  while(c.impacts>strikes.length)strikes.push(i*dt)
 }
 const out={penalty:c.penalty,kind,hz,speed,duration,normal,tangent,floorNs:c.floorNs,diss,ticks,paid,strikes,work:c.crash.work,damage:c.damage,corners:c.crash.corners,panels:c.crash.panels,v:-body.linvel().z}
 events.free();world.free()
 return out
}

// Guided chassis into a narrow upright. Gravity is balanced by the rig.
// Use production contact accounting, with no tyres or suspension in the rig.
export function postStrike(face,offset,hz=240,speed=8){
 const world=new R.World({x:0,y:0,z:0}),D=R.ColliderDesc
 world.timestep=1/hz
 const floor=world.createCollider(D.cuboid(10,.5,10).setTranslation(0,-10,0))
 const side=face==='side',sign=face==='front'?-1:1
 world.createCollider(D.cylinder(.5,.12).setTranslation(side?1.3:offset,0,side?offset:sign*2.4).setRestitution(.12))
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true)
  .setLinvel(side?speed:0,0,side?0:sign*speed))
 const shape=world.createCollider(D.roundCuboid(.81,.36,1.86,.08).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setMass(1120).setFriction(.35).setRestitution(.08),body)
 const events=new R.EventQueue(true)
 const c={sim:{world,body,shape,events,floor},crash:fresh(),time:0,hit:0,penalty:0,damage:0,impacts:0,peakImpulse:0,floorNs:0,wheels:[-.8,.8].flatMap(side=>[1.16,-1.39].map(forward=>({side,forward})))}
 try{
  for(let i=0;i<hz/4;i++)step.call(c,1/hz)
  const {work,corners,panels,cooling}=c.crash
  return {face,offset,hz,work,corners,panels,cooling,impulse:c.peakImpulse,penalty:c.penalty}
 }finally{events.free();world.free()}
}
