import {test} from 'node:test'
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
globalThis.location={search:'?stage=falke&weather=wet'}
const {Rigid,ready}=await import('./rigid.js')
const {point,road}=await import('./stage.js')
const {placement}=await import('./recovery.js')
await ready
const make=substeps=>new Rigid({substeps,finite:true,aligned:true,crush:true,rig:true,steering:true,power:true,lsd:true,discs:true,brushModel:true,micro:true,soil:true,relax:true,edges:true})

for(const substeps of [1,2,4])test('deliberate recovery on grades and bank at '+120*substeps+' Hz',()=>{
 const c=make(substeps)
 try{
  const bank=road.reduce((a,b)=>Math.abs(a.bank)>Math.abs(b.bank)?a:b)
  for(const s of [2720,3470,bank.s]){
   c.reset(s,1.2,2)
   const before=c.sim.body.translation(),penalty=c.penalty,time=c.time
   const plan=placement(c.sim,c.wheels,s)
   assert.deepEqual(c.sim.body.translation(),before)
   assert.equal(c.penalty,penalty)
   assert.equal(plan.station,s)
   if(s===bank.s)assert.ok(Math.abs(plan.roll)>.01)
   else assert.ok(s===2720?plan.pitch>.04:plan.pitch<-.04)
   for(let i=1;i<=2;i++){
    assert.ok(c.recover())
    assert.equal(c.s,s)
    assert.equal(c.time,time)
    assert.equal(c.penalty,penalty+5*i)
    const {world,shape,body}=c.sim
    assert.equal(world.intersectionWithShape(body.translation(),body.rotation(),shape.shape,undefined,undefined,shape),null)
    for(const w of c.wheels)assert.ok(Math.abs(w.travel-c.hubTravel(w))<.0001)
   }
   c.step(1/120)
   const loads=c.wheels.map(w=>Math.round(w.load))
   console.log(s,c.pose.pitch,c.pose.roll,loads)
   assert.ok(loads.every(f=>f>0&&f<5500))
   for(let i=0;i<180;i++)c.step(1/120,{gas:1,turn:.1})
   assert.ok(c.u>1&&c.steer>0&&c.impacts===0)
  }
 }finally{c.dispose()}
})

test('blocked centre line only permits a clear fallback behind the car',()=>{
 const c=make(1)
 try{
  const {world}=c.sim,p=point(25)
  const block=w=>world.createCollider(R.ColliderDesc.cuboid(w,1,w).setTranslation(p.x,p.h,-p.y))
  block(.35)
  world.step()
  c.reset(25)
  assert.ok(c.recover())
  assert.ok(c.s<=22&&c.s>=19)
  block(10)
  world.step()
  const old=c.sim.body.translation()
  assert.equal(c.recover(),false)
  assert.deepEqual(c.sim.body.translation(),old)
  assert.equal(c.penalty,5)
 }finally{c.dispose()}
})

import {Quaternion,Euler} from 'three'
const tick=(c,n,input={})=>{for(let i=0;i<n;i++)c.step(1/120,input)}
function tip(c,roll){
 const {body}=c.sim,p=point(c.s),x=body.translation()
 body.setTranslation({...x,y:p.h+(Math.abs(roll)>2?.5:.95)},true)
 body.setRotation(new Quaternion().setFromEuler(new Euler(0,-p.a,roll,'YXZ')),true)
}

for(const rate of [1,2,4])test('side and roof recovery after exactly three seconds at '+120*rate+' Hz',()=>{
 const c=make(rate)
 try{
  tick(c,1)
  for(const roll of [Math.PI/2,Math.PI,-Math.PI/2]){
   c.reset(64,0,point(64).width+.5)
   c.safeStation=60
   tip(c,roll)
   c.damage=.7
   c.crash.corners[0]=.6
   const count=c.autoRecoveries
   tick(c,359)
   assert.equal(c.autoRecoveries,count)
   const {penalty,damage,time}=c
   tick(c,1)
   assert.equal(c.autoRecoveries,count+1)
   assert.ok(c.s<=60&&c.returned>0)
   assert.ok(Math.abs(c.time-time-1/120)<1e-8)
   assert.equal(c.penalty,penalty+5)
   assert.equal(c.damage,damage)
   assert.ok(c.crash.corners[0]>=.6)
   tick(c,20)
   assert.ok(c.wheels.every(w=>w.hit))
  }
 }finally{c.dispose()}
})

test('Falkengrat drainage allows powered escape from both sides without reset',()=>{
 const c=make(1)
 try{
  for(const side of [-1,1]){
   // Restore the clean pre-drive world before each approach.
   if(!c.initialWorld)tick(c,1)
   const p=point(508)
   c.reset(508,0,side*(p.width+2.75))
   tick(c,120,{brake:1,slide:1})
   tick(c,360,{gas:.6,turn:-side*.8})
   assert.ok(c.u>1&&Math.abs(c.d)<p.width+2)
   assert.equal(c.floorNs,0)
   tick(c,180,{gas:.6,turn:-side*.8})
   assert.ok(Math.abs(c.d)<point(c.s).width)
   assert.equal(c.autoRecoveries,0)
  }
 }finally{c.dispose()}
})

test('stop, landing, rescued roll, reverse escape and stationary obstruction',()=>{
 const c=make(1)
 try{
  tick(c,1)
  c.reset(64)
  tip(c,Math.PI/2)
  tick(c,260)
  assert.ok(c.stuck>2)
  tip(c,0)
  tick(c,500,{brake:1,slide:1})
  assert.equal(c.stuck,0)
  assert.equal(c.autoRecoveries,0)
  const {world}=c.sim
  const p=point(64)
  world.createCollider(R.ColliderDesc.cuboid(6,1,.3).setTranslation(p.x,p.h,-p.y-2.5))
  tick(c,300,{gas:1})
  assert.ok(c.stuck>1)
  tick(c,230,{brake:1})
  assert.ok(c.u<-.5&&c.stuck===0)
  assert.equal(c.autoRecoveries,0)
  c.reset(64)
  c.sim.world.createCollider(R.ColliderDesc.cuboid(6,1,.3).setTranslation(p.x,p.h,-p.y-2.5))
  tick(c,550,{gas:1})
  assert.equal(c.autoRecoveries,1)
 }finally{c.dispose()}
})

test('belly supported on a narrow obstacle with all wheels clear',()=>{
 const c=make(1)
 try{
  tick(c,1)
  c.reset(64)
  const {world,body}=c.sim,p=point(64)
  world.createCollider(R.ColliderDesc.cuboid(.52,.31,2).setTranslation(p.x,p.h+.31,-p.y))
  body.setTranslation({x:p.x,y:p.h+1.1,z:-p.y},true)
  tick(c,300)
  assert.ok(c.wheels.every(w=>!w.hit)&&c.stuck>2)
  tick(c,120)
  assert.equal(c.autoRecoveries,1)
  assert.ok(c.s<62)
 }finally{c.dispose()}
})

test('blocked automatic placement never charges for a failed attempt',()=>{
 const c=make(1)
 try{
  tick(c,1)
  c.reset(64,0,6)
  c.safeStation=32
  const p=point(32)
  c.sim.world.createCollider(R.ColliderDesc.cuboid(20,1,18).setTranslation(p.x,p.h,-p.y))
  tip(c,Math.PI)
  tick(c,400)
  assert.ok(c.stuck>3&&c.retry>0)
  assert.equal(c.autoRecoveries,0)
  assert.equal(c.penalty,0)
  assert.deepEqual(c.times,[])
 }finally{c.dispose()}
})

test('reverse drive into a barrier counts after the brake switches to torque',()=>{
 const c=make(1)
 try{
  tick(c,1)
  c.reset(64)
  const p=point(64)
  c.sim.world.createCollider(R.ColliderDesc.cuboid(6,1,.3).setTranslation(p.x,p.h,-p.y+2.6))
  tick(c,300,{brake:1})
  assert.ok(c.motor.reverse&&c.motor.service===0&&c.stuck>1)
  tick(c,270,{brake:1})
  assert.equal(c.autoRecoveries,1)
 }finally{c.dispose()}
})
