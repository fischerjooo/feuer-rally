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
