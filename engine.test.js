import {test} from 'node:test'
import assert from 'node:assert/strict'
import {caller,signals,survey} from './engine.js'
import clips from './calls.js'
test('survey calls have local speech and clear the entry at multiple rates',()=>{
 for(const c of survey)assert.ok(clips[c.name])
 for(const rate of [4,30,120])for(const u of [6,15,32]){
  const next=caller(),seen=new Set()
  let free=0
  for(let i=0;i/rate*u<survey.at(-1).s;i++){
   const t=i/rate,s=t*u,c=next(s,u,t,free)
   if(!c)continue
   assert.ok(!seen.has(c)&&t>=free)
   seen.add(c);free=t+atob(clips[c.name]).length/16000+.09
   assert.ok(free<c.s/u)
  }
  console.log(rate,u,seen.size,survey.length)
  assert.ok(seen.size>0)
 }
})
test('no idle, reverse, duplicate, late or overlapping call',()=>{
 const next=caller([{s:100,turn:true},{s:120,turn:true}])
 assert.equal(next(50,-20,1,0),undefined)
 assert.equal(next(50,0,1,0),undefined)
 assert.equal(next(50,20,1,2),undefined)
 assert.equal(next(50,20,2,2).s,100)
 assert.equal(next(110,20,5,3),undefined)
 assert.equal(next(50,20,6,3),undefined)
})
test('airborne tyres are silent and impact response bounded',()=>{
 const r={wheels:[{load:0,hit:true,k:1,gravel:true,rate:2}],motor:{rpm:5000,gear:2,drive:820},u:20,peakImpulse:9000}
 const a=signals(r)
 assert.equal(a.slip+a.grit+a.bump,0);assert.equal(a.hit,1)
 r.wheels[0].load=4000
 const b=signals(r);assert.ok(b.slip&&b.grit&&b.bump)
})
test('interrupted call can replay while useful, never after entry',()=>{
 const next=caller([{s:100,turn:true}])
 assert.equal(next(40,20,0,0).s,100)
 next.interrupt()
 assert.equal(next(50,20,1,0).s,100)
 next.interrupt()
 assert.equal(next(101,20,3,0),undefined)
})
test('legacy traction and lateral scrub follow loaded contact',()=>{
 const r={gear:1,u:13,v:5,wheels:Array(4).fill({hit:true,load:3600,fx:1500})}
 assert.ok(signals(r,1).load>.8&&signals(r,1).slip>.7)
 assert.equal(signals(r,0).load,0)
})

test('power, overrun and clutch cuts use signed torque in forward and reverse',()=>{
 for(const gear of [0,1,4]){
  const motor={gear,drive:gear?360:-360,rpm:4900}
  const r={motor,u:gear?17:-6,wheels:[]}
  assert.equal(signals(r,1).load,.5)
  motor.drive*=-1
  assert.equal(signals(r).load,0)
  assert.equal(signals(r).drag,1)
  motor.cut=.1
  assert.equal(signals(r,1).throttle,0)
  motor.cut=0
  motor.stalled=true
  assert.equal(signals(r,1).throttle,0)
 }
})

import {motor,transmit} from './motor.js'
test('audio tracks effective reverse throttle and brake overlap',()=>{
 const car={motor:motor(),wheels:Array.from({length:4},()=>({omega:0})),damage:0,u:0}
 for(let i=0;i<90;i++)transmit(car,1/120,0,1,false)
 const reverse=signals(car,0)
 assert.equal(reverse.gear,0)
 assert.equal(reverse.throttle,.45)
 for(let i=0;i<30;i++)transmit(car,1/120,1,1,false)
 assert.equal(car.motor.cut,0)
 assert.equal(signals(car,1).throttle,0)
})
