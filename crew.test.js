import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pose} from './crew.js'
import {vehicle} from './vehicle.js'
import {Vector3} from 'three'
test('both elbows and wrists stay linked through 540 degrees',()=>{
 for(const s of [-1,1])for(let i=-270;i<=270;i++){
   const {shoulder,elbow,wrist}=pose(s,i*Math.PI/180)
   assert.ok(Math.abs(shoulder.distanceTo(elbow)-.335)<1e-6)
   assert.ok(Math.abs(elbow.distanceTo(wrist)-.37)<1e-6)
   const local=wrist.clone().sub(new Vector3(-.365,.872,-.231)).applyAxisAngle(new Vector3(1,0,0),.278)
   assert.ok(Math.abs(Math.hypot(local.x,local.y)-.18)<1e-6&&local.x*s>0)
 }
})
test('driver and hood remain chassis children in a pitched rolled pose',()=>{
 const {chassis,mounts}=vehicle()
 assert.equal(mounts.length,3)
 chassis.rotation.set(.22,.4,-.18)
 for(const m of mounts.slice(1)){
   assert.equal(m.parent,chassis)
   assert.ok(chassis.worldToLocal(m.getWorldPosition(new Vector3())).distanceTo(m.position)<1e-6)
 }
})
