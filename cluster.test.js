import test from 'node:test'
import assert from 'node:assert/strict'
import {speedAngle,tachAngle} from './cluster.js'

test('mechanical speed needle reads road speed magnitude through reverse and stops at 200 km/h',()=>{
 for(const speed of [0,1,4.5,15,28,56,85]){
  assert.equal(speedAngle(-speed),speedAngle(speed))
  assert.ok(Math.abs(speedAngle(speed))<=2.15)
 }
 assert.equal(speedAngle(0),2.15)
 assert.equal(speedAngle(100/3.6),0)
 assert.equal(speedAngle(200/3.6),-2.15)
})

test('tach face and needle share an 8000 rpm sweep with headroom above the engine cutoff',()=>{
 assert.equal(tachAngle(0),2.15)
 assert.equal(tachAngle(4000),0)
 assert.ok(tachAngle(7450)<tachAngle(6600))
 assert.ok(tachAngle(7450)>tachAngle(8000))
 assert.equal(tachAngle(8400),-2.15)
})

test('the printed speed scale uses the same arc and units as the live needle',async()=>{
 const {cluster}=await import('./cluster.js')
 const labels=[],doc=globalThis.document
 const c={beginPath(){},arc(){},fill(){},fillRect(){},save(){},restore(){},translate(){},rotate(){},
  fillText(t,x,y){if(x>256&&Number.isFinite(Number(t)))labels.push([Number(t),x,y])}}
 try{
  globalThis.document={createElement:()=>({getContext:()=>c})}
  cluster({add(){}})
 }finally{globalThis.document=doc}
 assert.deepEqual(labels.map(row=>row[0]),[0,40,80,120,160,200])
 for(const [speed,x,y] of labels)
  assert.ok(Math.abs(Math.atan2(384-x,128-y)-speedAngle(speed/3.6))<1e-10)
})
