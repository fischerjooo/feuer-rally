import {test} from 'node:test'
import assert from 'node:assert/strict'
import {terrainQueue} from './stream.js'

function rig(radius){
 const q=terrainQueue(5444,radius),jobs=new Map(),chunks=[]
 let slices,urgent
 function build(k,immediate){
  assert.ok(k>=0&&k*80<5442)
  if(immediate)urgent++
  else slices++
  const steps=(jobs.get(k)||0)+1
  if(immediate||steps===10){
   chunks.push({atS:k*80+39})
   jobs.delete(k)
  }else jobs.set(k,steps)
 }
 function frame(s,next){
  slices=urgent=0
  q.prepare(next)
  q.advance(s,chunks,jobs,c=>assert.ok(Math.abs(c.atS-s)>408),build)
  assert.ok(slices<=1)
  const present=new Set(chunks.map(c=>c.atS))
  assert.equal(chunks.length,present.size)
  for(let k=0;k*80<5442;k++){
   const center=k*80+39
   if(Math.abs(center-s)<radius)assert.ok(present.has(center))
   assert.ok(!present.has(center)||!jobs.has(k))
  }
  assert.ok(chunks.length+jobs.size<=11+Math.ceil(2*radius/80))
  return urgent
 }
 return {frame,chunks}
}
for(const radius of [200,265]){
 test('terrain '+radius+' m: cuts use spare slices with no missing strips',()=>{
  const {frame}=rig(radius)
  const stops=[12,691,3150,2348]
  for(const [i,start] of stops.entries()){
   for(let t=0;t<450;t++){
    const urgent=frame(start+t*.5,stops[i+1])
    if(t===0&&i)assert.equal(urgent,0)
   }
  }
 })
 test('terrain '+radius+' m: forward, reverse, cancellation, repeat and unexpected recovery',()=>{
  const {frame,chunks}=rig(radius)
  for(let i=0;i<3;i++){
   for(let t=0;t<=5443;t+=5)frame(t)
   for(let t=5443;t>=0;t-=5)frame(t)
   for(let t=0;t<90;t++)frame(55,3900)
   frame(55)
   assert.ok(chunks.every(c=>c.atS<464))
   assert.ok(frame(2990)>0)
   frame(5443)
  }
 })
}
