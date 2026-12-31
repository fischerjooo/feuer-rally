import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {vehicle} from './vehicle.js'
import {crew} from './crew.js'

test('Driver instrument corners stay framed and the road centre is clear',()=>{
 const {mounts,chassis,tyres,wheel}=vehicle()
 chassis.remove(tyres)
 const previous=globalThis.document
 let animate
 try{
   globalThis.document={createElement:()=>({getContext:()=>({fillText(){},fillRect(){}})})}
   animate=crew(chassis,wheel)
 }finally{globalThis.document=previous}
 const display=chassis.children.at(-1),arms=chassis.children.at(-2)
 const cam=new T.PerspectiveCamera(74,1,.05,1500)
 mounts[1].add(cam)
 const ray=new T.Raycaster(),matrix=new T.Matrix4(),v=new T.Vector3()
 for(const [w,h] of [[320,568],[390,844],[844,390],[1280,720]]){
   cam.aspect=w/h;cam.fov=w<h?74:67;cam.updateProjectionMatrix()
   chassis.updateMatrixWorld(true)
   for(let j=0;j<4;j++){
     v.fromBufferAttribute(display.geometry.attributes.position,j).applyMatrix4(display.matrixWorld).project(cam)
     assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1,JSON.stringify([w,v]))
   }
   for(let angle=-270;angle<=270;angle+=5){
     wheel.rotation.z=angle*Math.PI/180
     animate({u:14,gear:2},true)
     chassis.updateMatrixWorld(true)
     // Only the visible glove/cuff and lower sleeves. Upper arms run behind the eye.
     for(let j=0;j<arms.count;j++){
       if(j%7<2)continue
       arms.getMatrixAt(j,matrix)
       matrix.premultiply(arms.matrixWorld).premultiply(cam.matrixWorldInverse)
       v.setFromMatrixPosition(matrix)
       assert.ok(-v.z-matrix.getMaxScaleOnAxis()>cam.near)
     }
     // Physical panel UVs at both ends of the shift row, units and speed.
     for(const [x,y] of [[11,10],[116,10],[132,11],[174,11],[16,44],[33,67],[151,42]]){
       v.set((x/184-.5)*display.geometry.parameters.width,(.5-y/80)*.073,0).applyMatrix4(display.matrixWorld).project(cam)
       ray.setFromCamera(v,cam)
       assert.equal(ray.intersectObject(arms).length,0,JSON.stringify({angle,x,y}))
     }
     ray.setFromCamera({x:0,y:0},cam)
     assert.equal(ray.intersectObject(chassis).length,0)
   }
 }
})
