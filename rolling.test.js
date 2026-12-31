import test from 'node:test'
import assert from 'node:assert/strict'
import {rollingForce,ready} from './rigid.js'
import {radius,tyre} from './tyre.js'
import {createCar} from './car.js'
import {point} from './stage.js'
await ready

test('rolling force vanishes with support and redistributes across tires',()=>{
 const quarter=1120*9.81/4
 for(const off of [false,true]){
  const nominal=off?230:95
  assert.equal(rollingForce(0,off),0)
  for(const share of [.001,.1,.5,1,1.8])
   assert.ok(Math.abs(rollingForce(quarter*share,off)-nominal*share)<1e-9)
  const sum=[0,.5,1.5,2].reduce((s,f)=>s+rollingForce(quarter*f,off),0)
  assert.ok(Math.abs(sum-4*nominal)<1e-9)
 }
})

test('rolling torque opposes rolling in either direction without reversing spin',()=>{
 for(const hz of [120,240,480])for(const sign of [-1,1]){
  const w={omega:sign*10,micro:true,relax:true}
  for(let i=0;i<hz*8;i++){
   const before=w.omega*sign
   tyre(w,1/hz,w.omega*radius,0,2600,1,0,0,radius*rollingForce(2600,false))
   assert.ok(w.omega*sign>=0&&w.omega*sign<=before+1e-5)
  }
  assert.equal(Math.abs(w.omega),0)
 }
})

test('coasting chassis applies actual corner loads independently on a split shoulder',()=>{
 const c=createCar()
 try{
  c.reset(25,0,4.18,16)
  for(let i=0;i<120;i++)c.step(1/120,{})
  assert.equal(c.wheels.filter(w=>w.off).length,2)
  for(const w of c.wheels){
   assert.ok(w.load>0)
   assert.equal(w.off,Math.abs(w.offset)>point(w.station).width)
   assert.ok(Math.abs(w.brake-radius*rollingForce(w.load,w.off))<1e-8)
  }
 } finally {c.dispose()}
})
