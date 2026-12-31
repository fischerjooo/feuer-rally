import test from 'node:test'
import assert from 'node:assert/strict'
import {brakes,share} from './brake.js'
import {ready} from './rigid.js'
import {createCar} from './car.js'

test('brake balance redistributes equal total torque without moving handbrake or bypassing ABS',()=>{
 for(const bias of [.70,undefined,.78]){
  const wheels=[1,-1,1,-1].map(forward=>({forward,omega:0,load:2500,patchSpeed:12}))
  brakes(wheels,1,true,1/120,false,bias)
  assert.equal(wheels.reduce((n,w)=>n+w.service,0),4650)
  assert.equal(wheels[0].service,2325*(bias??share))
  assert.deepEqual(wheels.map(w=>w.hand),[0,1087.5,0,1087.5])
  const before=wheels.map(w=>w.service)
  for(const w of wheels)w.patchSpeed=12
  brakes(wheels,1,false,1/120,true,bias)
  wheels.forEach((w,i)=>assert.ok(w.service<before[i] && !w.hand))
 }
})

test('Kesselpass braking transfers weight and changes yaw response on both steering signs',async()=>{
 await ready
 const c=createCar()
 function turn(bias,sign){
  c.reset(25,0,0,20)
  c.brakeShare=bias
  for(let i=0;i<=60;i++)c.step(1/120,{gas:0,turn:i>18?.11*sign:0,brake:i>18?.66:0})
  const [lf,lr,rf,rr]=c.wheels
  assert.ok(lf.load+rf.load>lr.load+rr.load)
  assert.ok(Math.abs(lf.service/(lf.service+lr.service)-(bias??share))<1e-9)
  return c.sim.body.angvel().y*sign
 }
 try{
  for(const sign of [-1,1]){
   const rear=turn(.70,sign),stock=turn(undefined,sign),front=turn(.78,sign)
   assert.ok(rear<stock&&stock<front&&front<0)
  }
 }finally{c.dispose()}
})
