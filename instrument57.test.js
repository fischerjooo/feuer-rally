import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {vehicle} from './vehicle.js'
import {crew} from './crew.js'
test('Driver field corners under head correction, hand sweep and drivetrain shift lamp',()=>{
 const {chassis,wheel,mounts}=vehicle()
 const text=[],doc=globalThis.document
 let draw
 try {
   globalThis.document={createElement:()=>({getContext:()=>({fillText(t){text.push(t)},fillRect(x,y,w,h){if(x===125&&this.fillStyle==='#ff632a')text.push('UP')}})})}
   draw=crew(chassis,wheel)
 }finally{globalThis.document=doc}
 const panel=chassis.children.at(-1),arms=chassis.children.at(-2)
 const eye=new T.PerspectiveCamera(74,390/844,.05,1500)
 mounts[1].add(eye)
 const point=new T.Vector3(),ray=new T.Raycaster()
 for(const pitch of [-.075,0,.075])for(const yaw of [-.02,0,.02])for(const roll of [-.08,0,.08]){
   eye.rotation.set(pitch,yaw,roll)
   chassis.updateMatrixWorld(true)
   for(let i=0;i<4;i++){
     point.fromBufferAttribute(panel.geometry.attributes.position,i).applyMatrix4(panel.matrixWorld).project(eye)
     assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y))<1)
   }
 }
 const origin=eye.getWorldPosition(new T.Vector3())
 for(let deg=-270;deg<=270;deg+=3){
   wheel.rotation.z=deg*Math.PI/180
   draw({u:35,gear:4},true)
   chassis.updateMatrixWorld(true)
   for(const y of [.1,.5,.92])for(const x of [.06,.26,.56,.94]){
     point.set((x-.5)*panel.geometry.parameters.width,(.5-y)*panel.geometry.parameters.height,0).applyMatrix4(panel.matrixWorld)
     ray.set(origin,point.sub(origin).normalize())
     assert.equal(ray.intersectObjects([arms,wheel]).length,0,JSON.stringify({deg,x,y}))
   }
 }
 for(const [gear,rpm,omega,reverse,cut,lit] of [[4,6600,138,false,0,false],[4,6601,138,false,0,true],[4,6601,0,false,0,false],[4,7200,138,false,.1,false],[5,7200,160,false,0,false],[1,7200,150,true,0,false]]){
   text.length=0
   draw({manual:true,gear,u:51,motor:{gear,rpm,reverse,cut},wheels:Array(4).fill({omega})},true)
   assert.equal(text.includes('UP'),lit)
   assert.ok(text.includes('184')&&text.includes(reverse?'R':gear))
 }
})
