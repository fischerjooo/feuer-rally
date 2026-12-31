import test from 'node:test'
import assert from 'node:assert/strict'
import {caller} from './engine.js'
import {CameraRig} from './camera.js'
test('Backing reopens skipped instructions but never repeats issued calls',()=>{
 const c=caller([100,120,140].map(s=>({s,turn:true})))
 assert.equal(c(80,10,1,0).s,100)
 assert.equal(c(119,10,2,0).s,140)
 c.rejoin()
 assert.equal(c(80,10,3,0),undefined)
 assert.equal(c(95,10,4,0).s,120)
 c.rejoin()
 assert.equal(c(115,10,5,0),undefined)
})
for(const hz of [30,60,120])test('Gear chatter keeps forward cues suppressed at '+hz,()=>{
 const rig=new CameraRig(),r={s:42,u:0,v:0,a:0,time:0,motor:{}}
 for(let i=0;i<240;i++){
  r.motor.reverse=i<120&&(i<60||i%2===0)
  r.u=i<60?-1:i<120?0:2
  r.time+=1/120;rig.tick(r,1/120)
  if(i%(120/hz)===0){
   if(i<120)assert.ok(rig.backing)
   if(i>150)assert.ok(!rig.backing)
  }
 }
})
test('Mid-call reversal retries once only within safe approach window',()=>{
 const c=caller([{s:100,turn:true}])
 assert.ok(c(80,10,1,0))
 c.rejoin(true)
 assert.ok(!c(80,10,1,2))
 assert.ok(c(81,10,3,2))
 c.rejoin(true)
 assert.ok(!c(82,10,4,2))
 const late=caller([{s:100,turn:true}])
 late(80,10,1,0);late.rejoin(true)
 assert.ok(!late(93,10,3,2))
})
