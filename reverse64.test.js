import test from 'node:test'
import assert from 'node:assert/strict'
import {CameraRig} from './camera.js'
import R from '@dimforge/rapier3d-compat'
import {PerspectiveCamera,Vector3} from 'three'
const dt=1/120
test('creeping reverse, gear release, rollback hysteresis and reset',()=>{
 const rig=new CameraRig(),r={u:0,v:0,a:0,time:0,s:0,motor:{reverse:false}}
 const tick=()=>{r.time+=dt;rig.tick(r,dt);return rig.reverse}
 assert.equal(tick(),0)
 r.motor.reverse=true
 let rise=0
 while(tick()<.95&&rise<120)rise++
 assert.ok(rise<50)
 for(let i=0;i<60;i++)tick()
 r.motor.reverse=false
 for(let i=0;i<18;i++)assert.ok(tick()>.99)
 r.u=.5
 let fall=0
 while(tick()>.05&&fall<120)fall++
 assert.ok(fall<75)
 console.log('95% rise and return seconds',(rise+1)*dt,(fall+1)*dt)
 r.u=-.6;tick()
 for(let i=0;i<100;i++){r.u=i%2?-.49:-.51;tick()}
 assert.ok(rig.reverse>.99)
 rig.tick({...r,u:0},dt)
 assert.equal(rig.reverse,0)
})
test('both shoulders and grades, swept clearance and camera cadence',async()=>{
 await R.init()
 let minGap=Infinity,worst=0
 for(const sign of [-1,1])for(const grade of [-.12,.12])for(const kind of ['rock','post','rail']){
  const world=new R.World({x:0,y:-9.81,z:0})
  const shape=kind==='rock'?R.ColliderDesc.ball(.58):kind==='post'?R.ColliderDesc.cylinder(5,.28):R.ColliderDesc.cuboid(3,.2,.1)
  const collider=world.createCollider(shape.setTranslation(sign*(kind==='post'?.22:.13),kind==='post'?4:1.4,3.8))
  world.step()
  const tracks=[]
  for(const fps of [30,60,120]){
   const cam=new PerspectiveCamera(60,2,.05,500),rig=new CameraRig(),track=[]
   const r={u:0,v:0,a:0,s:0,x:0,y:0,time:0,sim:{world},motor:{reverse:false}}
   for(let i=0;i<=360;i++){
    r.time=i*dt;r.motor.reverse=i>=60&&i<220;r.u=i>=220?1:0
    rig.tick(r,dt)
    if(i%(120/fps))continue
    rig.chase(cam,r,0,grade,0,0,0)
    const gap=cam.position.distanceTo(collider.projectPoint(cam.position,true).point)
    assert.ok(gap>.239)
    minGap=Math.min(minGap,gap)
    cam.updateMatrixWorld()
    const c=new Vector3(0,.64,0).project(cam)
    assert.ok(Math.abs(c.x)<1&&Math.abs(c.y)<1&&c.z<1)
    if(i%4===0)track.push(cam.position.clone())
   }
   tracks.push(track)
  }
  for(const track of tracks.slice(1))track.forEach((p,i)=>{worst=Math.max(worst,p.distanceTo(tracks[0][i]))})
  world.free()
 }
 console.log('nearest obstacle m, peak position difference m',minGap,worst)
 assert.ok(worst<.16)
})
test('parallel wall clears and normal forward chase returns',async()=>{
 await R.init()
 const world=new R.World({x:0,y:-9.81,z:0})
 world.createCollider(R.ColliderDesc.cuboid(.1,4,10).setTranslation(1.4,4,0))
 world.step()
 const rig=new CameraRig(),cam=new PerspectiveCamera(60,2,.05,500)
 const r={a:0,u:0,v:0,time:0,x:0,y:0,s:0,sim:{world},motor:{reverse:false}}
 for(let i=0;i<1200;i++){
   r.time=i*dt;r.motor.reverse=i>=20&&i<180;r.u=r.motor.reverse?-1:i>=180?4:0
   r.y+=r.u*dt
   rig.tick(r,dt);rig.chase(cam,r,0,0,0,0,0)
   if(i===420)assert.ok(rig.tight<.05)
   if(i===420)console.log('beside wall, forward travel, tight',r.y,rig.tight)
 }
 assert.equal(rig.tight,0);assert.ok(cam.position.y<3.01)
 world.free()
})
