import test from 'node:test'
import assert from 'node:assert/strict'
import {horizon} from './horizon.js'
test('Falkengrat relief is stable across lighting and wraps without cracks or foldbacks',()=>{
 const sun=horizon(false),cloud=horizon(true)
 const {position:p,color}=sun.geometry.attributes
 assert.deepEqual(p.array,cloud.geometry.attributes.position.array)
 assert.notDeepEqual(color.array,cloud.geometry.attributes.color.array)
 const ix=sun.geometry.index.array
 assert.equal(p.array.byteLength+color.array.byteLength+ix.byteLength,70848)
 let base=0,face=0
 for(const n of [240,192,144]){
  for(let j=0;j<5;j++)for(let i=0;i<n;i++){
   const u=base+n*j+i,v=base+n*j+(i+1)%n
   assert.ok(p.getX(u)*p.getZ(v)-p.getZ(u)*p.getX(v)>0)
   if(j===4)continue
   assert.ok(p.getY(u)>p.getY(u+n))
   assert.deepEqual([...ix.slice(face,face+6)],[u,v,u+n,v,v+n,u+n])
   face+=6
  }
  base+=5*n
 }
 assert.equal(face,ix.length)
})
