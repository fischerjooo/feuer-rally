import test from 'node:test'
import assert from 'node:assert/strict'
import {CameraRig} from './camera.js'
import R from '@dimforge/rapier3d-compat'
import {Vector3,PerspectiveCamera} from 'three'
const dt=1/120
function replay(fps){
 const r={u:20,v:0,a:3.13,time:0,x:0,y:0,s:0,pose:{roll:0,pitch:0}}
 const rig=new CameraRig(),cam=new PerspectiveCamera(60,2,.05,500),poses=[]
 for(let i=0;i<=360;i++){
   r.time=i*dt;r.s=i*dt*20;r.a=i<30?3.13:-3.03
   r.v=i>70&&i<100?5:0
   r.u=i>245?-3:20
   const height=i<140?0:Math.max(0,6*(i-140)*dt-4.905*((i-140)*dt)**2)
   const roll=i>200?Math.min(Math.PI,(i-200)*.05):0
   r.pose.roll=roll
   rig.tick(r,dt)
   if(i%(120/fps))continue
   rig.chase(cam,r,height,0,0,0,roll)
   cam.updateMatrixWorld()
   const centre=new Vector3(0,height+.64,0).project(cam)
   assert.ok(Math.abs(centre.x)<.8&&Math.abs(centre.y)<.8&&centre.z<1)
   if(i%4===0)poses.push([...cam.position,...cam.quaternion,...rig.head(0,0,roll,0)])
 }
 return poses
}
test('same fixed trajectory through wrap, slip, jump, inversion and reverse',()=>{
 const a=replay(30)
 for(const fps of [60,120])assert.deepEqual(replay(fps),a)
})
test('yaw settles without wrap snap, reset forgets the previous car',()=>{
 const r={a:0,v:0,u:18,s:0,time:0}
 const rig=new CameraRig();rig.tick(r,dt)
 r.a=.4
 let tick=0
 while(Math.abs(rig.yaw-.4)>.02&&tick<120){rig.tick(r,dt);tick++}
 console.log('95% step ms',1000*tick*dt)
 assert.equal(tick,31)
 rig.tick({...r,a:0},dt);assert.equal(rig.yaw,0)
})
test('swept camera clears a low obstacle and stops before a tall wall',async()=>{
 await R.init()
 for(const h of [2,18]){
  const world=new R.World({x:0,y:-9.81,z:0})
  world.createCollider(R.ColliderDesc.cuboid(5,h/2,.1).setTranslation(0,h/2,3))
  world.step()
  const p=new CameraRig().boom({world},new Vector3(0,.64,0),new Vector3(0,2.36,6))
  console.log('wall height and boom',h,p)
  assert.ok(h===2?p.z>5&&p.y>4:p.z<2.7&&p.length()>2.3)
  world.free()
 }
})
test('overturned near rail with overlapping sweep start retains a finite external view',async()=>{
 await R.init()
 const world=new R.World({x:0,y:-9.81,z:0})
 world.createCollider(R.ColliderDesc.cuboid(3,.15,.1).setTranslation(0,.64,.18))
 world.step()
 const rig=new CameraRig(),cam=new PerspectiveCamera(60,2,.05,100)
 const r={a:0,u:-2,v:0,s:0,x:0,y:0,time:0,pose:{roll:Math.PI,pitch:0},sim:{world}}
 rig.tick(r,dt)
 rig.chase(cam,r,0,0,0,0,Math.PI)
 assert.ok(cam.position.y>3&&Number.isFinite(cam.quaternion.x))
 world.free()
})

import {DriverLook} from './camera.js'
test('driver look has bounded travel, rate-independent smoothing and neutral return',()=>{
 const trace=(fps,reduced=false)=>{
  const look=new DriverLook()
  const input={connected:true,lookX:1,lookY:-1}
  for(let i=0;i<fps/2;i++)look.update(input,1/fps,reduced)
  const yaw=look.yaw,pitch=look.pitch
  assert.ok(yaw<0&&yaw>=-.96&&pitch>0&&pitch<=.23)
  for(let i=0;i<fps;i++)look.update({connected:true},1/fps,reduced)
  assert.deepEqual([look.yaw,look.pitch],[0,0])
  look.update(input,.1,false);look.update({},.01,false)
  assert.deepEqual([look.yaw,look.pitch],[0,0])
  return yaw
 }
 assert.ok(Math.abs(trace(30)-trace(120))<1e-9)
 assert.ok(Math.abs(trace(60,true))<.49)
})

test('Driver turns toward the stick without moving the eye or its mount',()=>{
 const cam=new PerspectiveCamera(),look=new DriverLook()
 cam.position.set(.31,1.15,-.15)
 const eye=cam.position.clone()
 for(const sign of [-1,1]){
  look.clear()
  cam.rotation.set(0,0,0)
  for(let i=0;i<30;i++)look.update({connected:true,lookX:sign*.8,lookY:sign*.6},1/60,false)
  look.apply(cam)
  const ray=cam.getWorldDirection(new Vector3())
  assert.ok(sign*ray.x>.6 && sign*ray.y<-.1 && ray.z<0)
  assert.ok(cam.position.equals(eye))
 }
})
