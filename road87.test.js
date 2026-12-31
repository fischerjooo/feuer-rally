import test from 'node:test'
import assert from 'node:assert/strict'
import {surfaceTile,roadU,pavement} from './road87.js'
import {strip} from './falke.js'
import {bedrock} from './fracture.js'

test('Width changes keep the worn lines and broken edges on their surveyed strip vertices',()=>{
 const tile=surfaceTile()
 assert.deepEqual(tile.image.data,surfaceTile().image.data)
 assert.equal(tile.generateMipmaps,true)
 for(const width of [3.18,4.3]){
  const lane=strip({width})
  for(const gravel of [false,true]){
   function mean(d){
    const x=(roadU(lane.indexOf(d),gravel)+4096)*512
    let total=0
    for(let y=0;y<256;y++)total+=tile.image.data[4*(x+y*512)+1]
    return total/256
   }
   for(const side of [-1,1]){
    assert.ok(mean(side*width)<mean(side*1.42)-20)
    assert.ok(mean(side*.92)<mean(0)-8)
   }
  }
 }
})
test('Balanced and Detail preserve the mineral path outside the road',async()=>{
 const {aggregate}=await import('./finishes.js')
 const tile=surfaceTile()
 for(const quality of ['balanced','detail']){
  const m=aggregate({getImageData:()=>({data:new Uint8Array(128*128*4)})},quality,true)
  bedrock(m,tile)
  pavement(m,tile)
  const s={uniforms:{},fragmentShader:'#include <map_fragment>'}
  m.onBeforeCompile(s)
  for(const id of ['map','joints','pavement'])assert.ok(s.fragmentShader.includes('texture2D('+id+','))
  assert.equal(s.uniforms.pavement.value,tile)
 }
})

test('Low vertex wear stays bounded on the same four strip lines across chunk joins',async()=>{
 const {wear}=await import('./road87.js')
 for(let t=0;t<=5444;t+=2)for(let k=0;k<15;k++){
  const shade=wear(t,k)
  assert.ok(shade>=.60&&shade<=1.06)
  if(![3,5,9,11].includes(k))assert.equal(shade,1)
  else assert.notEqual(shade,wear(t+2,k))
 }
})
