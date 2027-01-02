import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {sunlightField,penumbra} from './canopyLight.js'
const field=sunlightField({x:-1,y:1,z:0})
const trees=[{X:0,Y:0,Z:0,h:10,broad:true}]
test('crown casts downsun, falls off at shoulder and clears roof above it',()=>{
 assert.equal(field(trees,-5,0,0),0)
 assert.equal(field(trees,5,0,0),1)
 assert.equal(field(trees,5,0,6),0)
 assert.equal(field(trees,5,6,0),0)
 const edge=field(trees,5,0,3)
 assert.ok(edge>0&&edge<1)
})
test('partial and full shade restore exact colour bytes on demotion without accumulated tint',()=>{
 const g=new T.BufferGeometry()
 g.setAttribute("position",new T.Float32BufferAttribute(Array(6).fill([5,0,0]).flat(),3))
 const color=new T.Uint8BufferAttribute(Array(18).fill(172),3,true)
 g.setAttribute("color",color)
 const apply=penumbra(g,[[0,6,0]],[trees,[],trees],field,false)
 for(let k=0;k<10;k++){
   apply(.5);const mid=color.array[0];apply(1)
   assert.ok(color.array[0]<mid&&mid<172&&color.array[0]<color.array[2])
   const v=color.version;apply(1);assert.equal(color.version,v)
   apply(0);assert.ok(color.array.every(x=>x===172))
 }
})
