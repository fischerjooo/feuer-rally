import test from 'node:test'
import assert from 'node:assert/strict'
import {beads,swept,widthAt,height,windshield} from './windshield.js'
import {vehicle} from './vehicle.js'
import {crew} from './crew.js'
import {Vector3} from 'three'

test('bidirectional sweep clears the rubber span only and leaves beads outside it',()=>{
 for(const [a,b] of [[.1,.45],[.45,.1]]){
  for(const r of [.01,.095,.44,.715,.73])
   assert.equal(swept(-.47+r*Math.cos(.3),.028+r*Math.sin(.3),a,b),r>.092&&r<=.716)
 }
 const state=beads(320)
 for(let i=0;i<300;i++){
  const old=state.angle
  state.step(24)
  for(const d of state.drops)if(d.size){
   assert.ok(d.y>0&&d.y<height&&Math.abs(d.x)<widthAt(d.y))
   assert.ok(!swept(d.x,d.y,old,state.angle))
  }
 }
})

test('airflow reverses runoff, increases replenishment and reduces parked dwell',()=>{
 const run=speed=>{
  const s=beads(320)
  const sample=s.drops[0]
  Object.assign(sample,{x:.41,y:.31,size:.012})
  s.step(speed)
  const y=sample.y
  let moving=0,count=0
  for(let i=0;i<89;i++){
   s.step(speed)
   if(s.angle>.04)moving++
   count+=s.drops.filter(d=>d.age===1/30).length
  }
  return {moving,y,count}
 }
 const slow=run(0),fast=run(32)
 assert.ok(slow.y<.31&&fast.y>.31&&fast.moving>slow.moving&&fast.count>slow.count)
 assert.deepEqual(run(-10),slow)
})

test('blade stays on glass outside the real display through both strokes and camera switches',()=>{
 const {chassis,wheel}=vehicle(),doc=globalThis.document
 let glass,panel
 try{
  globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){},beginPath(){},ellipse(){},fill(){}})})}
  crew(chassis,wheel)
  panel=chassis.children.at(-1)
  glass=windshield(chassis,true)
 }finally{globalThis.document=doc}
 const pane=chassis.children.at(-1),[blade,drops]=pane.children,r={time:0,u:30}
 for(const view of [0,2,1]){glass(r,view);assert.equal(pane.visible,view===1)}
 for(let i=0;i<60;i++){
  r.time=i/30
  glass(r,1)
  chassis.updateMatrixWorld(true)
  assert.ok(drops.count<=176)
  for(const obj of [panel,blade]){
   const pos=obj.geometry.attributes.position
   for(let j=0;j<pos.count;j++){
    const p=pane.worldToLocal(obj.localToWorld(new Vector3().fromBufferAttribute(pos,j)))
    if(obj===panel)assert.ok(p.z>.025)
    else assert.ok(Math.abs(p.x)<widthAt(p.y)&&p.y>=0&&p.y<height&&p.z<.005)
   }
  }
 }
})
