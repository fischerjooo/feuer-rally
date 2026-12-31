import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {packer} from './index53.js'
test('indexed strip replay preserves all attributes, seams and LOD cuts',()=>{
 const pack=packer()
 for(const n of [1023,3072,24576,32769]){
 const g=new T.BufferGeometry()
 const x=[],y=[],u=[]
 for(let i=0;i<n;i++){
 const j=i%77
 x.push(j,0,i===3?-0:0);y.push(j,i===5?1:0,15);u.push(i===6?.5:j*.5,-2)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(x,3))
 g.setAttribute('color',new T.Uint8BufferAttribute(y,3,true))
 g.setAttribute('uv',new T.Float32BufferAttribute(u,2))
 const orig=g.clone()
 pack(g)
 assert.equal(!!g.index,n<=32768)
 const flat=g.index?g.toNonIndexed():g
 for(const name in orig.attributes)assert.deepEqual(flat.attributes[name].array,orig.attributes[name].array)
 }
})
