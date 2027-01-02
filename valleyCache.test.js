import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {valleyFloor} from './valleyFloor.js'
import {horizon} from './horizon.js'

test('grid shifts sample only entering strips and match fresh shading in both directions',()=>{
 const scene=new Scene(),move=valleyFloor(scene,null)
 for(const [a,b,count] of [[0,0,729],[1,0,27],[2,1,53],[1,0,53],[1,-1,27],[0,0,53],[90,-70,729],[0,0,729]]){
  const fresh=new Scene()
  valleyFloor(fresh,null)(18*a,18*b)
  assert.equal(move(18*a,18*b),count)
  assert.equal(move(18*a+4,18*b-4),undefined)
  for(const key of ['position','color','uv']){
   const values=s=>s.children[0].geometry.attributes[key].array
   assert.deepEqual(values(scene),values(fresh))
  }
 }
})

test('bedding follows elevation across adjacent mountain faces with bounded texture coordinates',()=>{
 const {position:p,uv}=horizon(false).geometry.attributes
 let index=0
 for(const [layer,n] of [240,192].entries()){
  const radius=810-198*layer
  for(let i=0;i<5*n;i++,index++){
   const v=uv.getY(index)
   assert.ok(v>=0&&v<=1)
   if(v>0&&v<1)assert.ok(Math.abs(v+1.54*p.getY(index)/radius+.16*layer-.79)<1e-6)
  }
 }
})

test('watershed tile stays world-locked and mipmapped on a single valley draw',()=>{
 const scene=new Scene(),move=valleyFloor(scene)
 move(0,0)
 const {geometry:g,material:m}=scene.children[0]
 const tex=m.uniforms.stone.value
 assert.equal(tex.image.data.byteLength,65536)
 assert.equal(tex.generateMipmaps,true)
 assert.equal(g.index.count,26*26*6)
 const uv=g.attributes.uv
 const centre=13*27+13
 const coord=i=>[uv.getX(i),uv.getY(i)]
 const sample=coord(centre+27)
 assert.notDeepEqual(sample,coord(centre))
 move(0,18)
 assert.deepEqual(coord(centre),sample)
 assert.equal(m.uniforms.stone.value,tex)
 assert.equal(scene.children.length,1)
})
