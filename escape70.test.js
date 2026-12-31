import test from 'node:test'
import assert from 'node:assert/strict'
import {CameraRig} from './camera.js'
import {escapeHint} from './escape66.js'
import {PerspectiveCamera} from 'three'
test('Stopped throttle reveals the nose only after the escape cue and releases on reverse and reset',()=>{
 const car={time:0,s:10,x:0,y:0,u:0,v:0,a:0,wheels:[{load:2000}],motor:{reverse:false}}
 const rig=new CameraRig(),cam=new PerspectiveCamera(60,2,.05,500),hint=escapeHint()
 function tick(){
  car.time+=1/120
  rig.tick(car,1/120,hint(car,{gas:1},1/120))
  rig.chase(cam,car,0,0,0,0,0)
 }
 for(let i=0;i<90;i++)tick()
 assert.equal(rig.inspect,0)
 const initial=cam.position.clone()
 for(let i=0;i<150;i++)tick()
 assert.ok(cam.position.y>initial.y+4&&cam.position.z<3)
 assert.equal(rig.backing,false)
 car.motor.reverse=true
 for(let i=0;i<180;i++)tick()
 assert.ok(rig.backing&&rig.inspect<.01)
 car.time=0;car.motor.reverse=false;hint(null);tick()
 assert.ok(cam.position.distanceTo(initial)<1e-9)
})
