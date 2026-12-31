import test from 'node:test'
import assert from 'node:assert/strict'
import {poolReturn,surfaceTile,roadU,pavement} from './road87.js'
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

test('The two approach triangles agree at both surface changes',async()=>{
 const {roadMaterial}=await import('./road87.js')
 for(const gravel of [true,false]){
  const road=[{width:4,gravel},{width:4,gravel:!gravel}]
  strip(road[1]).forEach((d,k)=>{
   const at=onGravel=>roadMaterial(road,1,k,d,onGravel)
   assert.equal(at(true),at(false))
   if(Math.abs(d)>4)assert.equal(at(gravel),0x705941)
  })
 }
})

test('Phone wear varies only at surveyed wheel paths and edge vertices',async()=>{
 const {wear}=await import('./road87.js')
 const samples=strip({width:3.18}).map(()=>new Set())
 for(let t=0;t<=5444;t+=2){
  const offsets=strip({width:3.18+.62*Math.sin(t/200)**2})
  offsets.forEach((d,k)=>{
   const shade=wear(t,k)
   samples[k].add(shade)
   const distance=Math.abs(d)
   if(distance===.92||distance===offsets[11]){
    assert.ok(shade>=.63&&shade<=1.05)
   }else assert.equal(shade,1)
  })
 }
 assert.deepEqual(samples.flatMap((set,k)=>set.size>1?[k]:[]),[3,5,9,11])
})

test('Pooled highlights stay bounded and keep both shoulder endpoints unchanged',()=>{
 for(const width of [3.2,4]){
  for(let i=46;i<=100;i++){
   const pool=i/100
   const original=(pool-.46)**2*.29
   for(const d of strip({width})){
    const pavement=poolReturn(pool,{width,gravel:false},d)
    const gravel=poolReturn(pool,{width,gravel:true},d)
    if(Math.abs(d)>=width){
     assert.equal(pavement,original)
     assert.equal(gravel,original)
    }else{
     assert.ok(pavement>=gravel&&gravel>=original&&pavement<.158)
     if(i>46)assert.ok(pavement>gravel&&gravel>original)
    }
   }
  }
 }
})
