import test from 'node:test'
import assert from 'node:assert/strict'
import {droop,rebound,potential,spring} from './spring.js'
import {Rigid,ready} from './rigid.js'

test('Free extension balances rebound damping and dissipates stored spring energy',()=>{
 const lengths=[]
 for(const hz of [120,240,480]){
  let t=.63
  for(let i=0;i<hz/10;i++){
   const next=rebound(t,t,droop,1/hz),dx=next-t
   assert.ok(dx>0&&next<droop)
   assert.ok(Math.abs(spring(droop-t-dx/2)-3600*dx*hz)<5)
   assert.ok(potential(droop-next)<potential(droop-t))
   t=next
  }
  lengths.push(t)
  assert.equal(rebound(t,.63,.6,1/hz),.6)
  assert.equal(rebound(.63,.63,.6301,1/hz),.6301)
  assert.ok(rebound(.63,.67,droop,1/hz)>rebound(.63,.59,droop,1/hz))
 }
 assert.ok(Math.max(...lengths)-Math.min(...lengths)<.0003)
})

test('One compressed corner extends freely without tyre impulses and reconnects after settling',async()=>{
 await ready
 const car=new Rigid({rig:true,brushModel:true,finite:true,power:true,steering:true})
 try{
  car.reset(25)
  // Initial condition equivalent to a sudden drop beneath one strut.
  assert.ok(car.recover())
  const w=car.wheels[2]
  w.travel=.58
  car.step(1/120,{})
  assert.ok(w.free&&!w.hit&&w.travel>.58&&w.travel<.6)
  assert.ok([w.load,w.fx,w.fy].every(v=>v===0))
  assert.ok(car.wheels[0].load>0)
  const hub=car.hubTravel(w)
  car.step(1/120,{})
  assert.equal(w.travel,hub)
  for(let i=0;i<240;i++)car.step(1/120,{})
  assert.ok(w.hit&&w.load>0&&!w.free)
  car.reset(25)
  assert.equal(car.wheels[2].travel,undefined)
 }finally{car.dispose()}
})
