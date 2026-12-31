import test from 'node:test'
import assert from 'node:assert/strict'
import {mineralBase,packRGB} from './terrainBuffers.js'

test('aggregate base has the same opaque RGB texels and leaves placement RNG aligned',()=>{
 let state=772,expected=772,writes=0
 const advance=s=>s*16807%2147483647
 const ctx={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData({data},x,y){
   assert.equal(x,0);assert.equal(y,0);writes++
   assert.equal(data.length,65536)
   for(let i=0;i<data.length;i+=4){
    expected=advance(expected)
    const c=145+Math.floor(110*(expected/2147483647))
    assert.equal(data[i],c);assert.equal(data[i+1],c)
    assert.equal(data[i+2],c);assert.equal(data[i+3],255)
   }
  }
 }
 mineralBase(ctx,()=> (state=advance(state))/2147483647)
 assert.equal(writes,1)
 assert.equal(state,expected)
})

test('terrain RGB packing retains clamping and rounding for offset and empty views',()=>{
 const data=Float32Array.from({length:65538},(_,i)=>(i-16384)/32768)
 for(const colors of [data.subarray(1,65536),data.subarray(2,2)]){
  const expected=Uint8Array.from(colors,c=>Math.round(255*Math.max(0,Math.min(1,c))))
  const bytes=packRGB(colors)
  assert.deepEqual(bytes,expected)
  assert.equal(bytes.buffer.byteLength,colors.length)
 }
})
