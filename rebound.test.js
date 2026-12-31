import test from 'node:test'
import assert from 'node:assert/strict'
import {droop,rebound,potential,spring,support} from './spring.js'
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

test('Handbrake rate transitions use elapsed travel time in both directions',async()=>{
 await ready
 const car=new Rigid({rig:true,brushModel:true,finite:true,power:true,lsd:true,steering:true,discs:true})
 try{
  car.reset(25)
  assert.ok(car.recover())
  const run=car.integrate.bind(car),transitions=[]
  car.integrate=(dt,input)=>{
   const w=car.wheels[2],elapsed=w.elapsed
   if(!elapsed||elapsed===dt)return run(dt,input)
   // A stored compression just as the road drops away at a rate change.
   w.travel=.58
   const expected=car.hubTravel(w)
   run(dt,input)
   assert.equal(w.travel,expected)
   assert.equal(w.rate,(.58-w.travel)/elapsed)
   assert.ok(w.free&&!w.hit&&w.load===0&&w.fx===0&&w.fy===0)
   transitions.push([elapsed,dt])
  }
  car.step(1/120,{})
  car.step(1/120,{slide:1})
  for(let i=0;i<30;i++)car.step(1/120,{})
  assert.deepEqual(transitions,[[1/120,1/240],[1/240,1/120]])
 }finally{car.dispose()}
})

test('Static anti-roll transfer is limited by the lighter spring at all rates',()=>{
 for(const hz of [120,240,480])for(const low of [.001,.005,.012]){
  const high=.155
  assert.ok(5200*(high-low)>spring(low))
  const load=(x,y)=>support(x,0,y,1/hz,1120*1.39/5.1)
  const gain=load(high,low)-load(high,high)
  const loss=load(low,low)-load(low,high)
  assert.ok(Math.abs(gain-loss)<1e-9&&Math.abs(gain-spring(low))<1e-9)
  assert.ok(load(low,high)>=0&&load(high,low)<=11000)
  assert.equal(load(0,high),0)
 }
})
