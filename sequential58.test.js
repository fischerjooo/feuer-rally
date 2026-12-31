import {test} from 'node:test'
import assert from 'node:assert/strict'
import {motor,transmit} from './motor.js'
import {requestGear,lamp} from './sequential.js'
const make=(omega=50)=>({manual:true,damage:0,u:19,gear:1,motor:motor(6601),wheels:Array.from({length:4},()=>({omega}))})
for(const hz of [120,240,480])test('sequential drive and reverse interlocks '+hz,()=>{
 const c=make(60),tick=(gas=1,brake=0)=>transmit(c,1/hz,gas,brake,true)
 assert.equal(lamp(c),'up')
 assert.equal(lamp({...c,manual:false}),'')
 assert.equal(requestGear(c,1),true)
 for(let i=0;i<hz/10;i++){
   assert.equal(Math.abs(tick()),0)
   if(i<hz/10-1){assert.equal(lamp(c),'cut');assert.equal(requestGear(c,1),false)}
 }
 assert.ok(tick()>0)
 assert.equal(c.gear,2)
 assert.equal(requestGear(c,-1),true)
 tick(0,1)
 assert.equal(c.gear,2)
 assert.equal(c.motor.cut,0)
 c.wheels.forEach(w=>w.omega=30)
 requestGear(c,-1);tick(0,1)
 assert.equal(c.gear,1);assert.ok(c.motor.cut>0)
 for(let i=0;i<hz;i++)tick(0,1)
 assert.equal(c.motor.reverse,false)
 c.u=0;c.wheels.forEach(w=>w.omega=0)
 for(let i=0;i<hz/2;i++)tick(0,1)
 assert.equal(c.motor.reverse,true);assert.equal(requestGear(c,1),false)
 for(let i=0;i<hz/4;i++)tick(0,1)
 assert.ok(c.motor.drive<0)
 tick();assert.equal(c.motor.reverse,false);assert.equal(c.motor.gear,1)
})
