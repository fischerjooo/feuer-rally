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

test('Forest draw ranges keep their world bounds after index compaction',()=>{
 const g=new T.BufferGeometry(),v=[]
 // Each 768-entry draw block occupies a separate grove. A later grove
 // starts past the end of the compact position buffer.
 for(let block=0;block<4;block++)for(let j=0;j<256;j++){
  const x=block*30+j%8
  v.push(x,0,0,x+1,0,0,x,6,1)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.setAttribute('color',new T.Uint8BufferAttribute(new Uint8Array(v.length),3,true))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.length/3*2),2))
 const before=g.clone()
 packer()(g)
 assert.ok(g.index&&g.attributes.position.count<768)
 const camera=new T.OrthographicCamera(-5,5,5,-5,.1,30)
 for(let start=0;start<g.index.count;start+=768){
  const bounds=new T.Box3().setFromArray(before.attributes.position.array.subarray(start*3,(start+768)*3))
  const indexed=new T.Box3()
  for(let i=start;i<start+768;i++)
   indexed.expandByPoint(new T.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i)))
  assert.ok(indexed.equals(bounds))
  camera.position.set(94,3,10)
  camera.updateMatrixWorld()
  const clip=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  assert.equal(clip.intersectsBox(indexed),start===2304)
 }
})
