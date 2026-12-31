import test from 'node:test'
import assert from 'node:assert/strict'
import {motor,spec,transmit} from './motor.js'
import {radius} from './tyre.js'
import {requestGear} from './sequential.js'
globalThis.location={search:'?stage=falke&weather=wet'}
const {ready}=await import('./rigid.js')
const {createCar}=await import('./car.js')
await ready

for(const hz of [120,240,480])for(const manual of [false,true]){
 test('Downshift checks both rolling and shaft speeds '+hz+' manual='+manual,()=>{
  const c={u:30,gear:2,motor:motor(3000),wheels:Array.from({length:4},()=>({omega:0})),damage:0}
  c.motor.gear=2
  function down(){
   if(manual)requestGear(c,-1)
   return transmit(c,1/hz,0,1,manual)
  }
  down()
  assert.equal(c.gear,2)
  assert.equal(c.motor.cut,0)
  c.u=15
  c.wheels.forEach(w=>w.omega=70)
  down()
  assert.equal(c.gear,2)
  c.wheels.forEach(w=>w.omega=c.u/radius)
  assert.equal(Math.abs(down()),0)
  assert.equal(c.gear,1)
  assert.ok(c.motor.cut>0)
 })
}

test('Wet high-speed braking and two downshift requests cannot overspeed on grip recovery',()=>{
 const c=createCar()
 try{
  c.reset(3110,0,0,39)
  c.motor=motor(39/radius*spec.final*spec.gears[3]*30/Math.PI)
  c.motor.gear=c.gear=3
  for(let i=0;i<360;i++){
   if(i===42||i===62)requestGear(c,-1)
   c.step(1/120,{manual:true,brake:+(i>=10&&i<80)})
   assert.equal(c.gear,3)
   assert.ok(c.motor.rpm<7100)
   if(i===79)assert.ok(c.wheels.some(w=>w.ratio<-.9))
   if(i===140)assert.ok(c.wheels.every(w=>Math.abs(w.ratio)<.15))
  }
  assert.equal(c.impacts,0)
 }finally{c.dispose()}
})
