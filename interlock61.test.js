import test from 'node:test'
import assert from 'node:assert/strict'
import {motor,transmit} from './motor.js'
for(const hz of [120,240,480])test('hold both brakes without engaging reverse '+hz,()=>{
 for(const damage of [0,1]){
 const c={motor:motor(),gear:1,damage,u:0,wheels:Array.from({length:4},()=>({omega:0}))}
 for(let i=0;i<hz;i++){
 assert.equal(transmit(c,1/hz,0,1,false,true),0)
 assert.equal(c.motor.service,1)
 assert.equal(c.motor.reverse,false)
 }
 for(let i=0;i<hz/2-1;i++)transmit(c,1/hz,0,1,false)
 assert.equal(c.motor.reverse,false)
 for(let i=0;i<hz/3;i++)transmit(c,1/hz,0,1,false)
 assert.ok(c.motor.reverse&&c.motor.drive<0)
 transmit(c,1/hz,0,1,false,true)
 assert.ok(!c.motor.reverse&&c.motor.service===1&&c.motor.drive===0)
 for(let i=0;i<hz;i++)transmit(c,1/hz,1,1,false)
 assert.ok(!c.motor.reverse&&c.motor.service===1&&c.motor.drive===0)
 }
})
