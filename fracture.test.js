import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {bedrock,limestone,bedding,packBeds} from './fracture.js'
import {aggregate} from './finishes.js'
import {mobile39} from './mobile39.js'
const ctx={getImageData:()=>({data:new Uint8ClampedArray(128*128*4).fill(195)})}
const tile=limestone(ctx)
function check(s){
 assert.equal(s.uniforms.joints.value,tile)
 assert.match(s.fragmentShader,/uniform sampler2D joints;/)
 assert.match(s.fragmentShader,/>8192\. \? texture2D\(joints,/)
 assert.doesNotMatch(s.fragmentShader,/SOURCE|uvRock/)
}
test('limestone survives both aggregate and mobile shader assembly',()=>{
 for(const q of ['low','detail','balanced']){
  const m=aggregate(ctx,q)
  bedrock(m,tile)
  const s={fragmentShader:T.ShaderLib.lambert.fragmentShader,uniforms:{}}
  m.onBeforeCompile(s)
  check(s)
  assert.match(s.fragmentShader,/texture2D\(map,vMapUv\)/)
 }
 const baked=mobile39(tile,new T.FogExp2(0xffffff,.01))
 bedrock(baked,tile)
 check(baked)
 assert.match(baked.fragmentShader,/texture2D\(tile,coord\)/)
})
test('surveyed beds follow height and keep aggregate and lane tags separate',()=>{
 for(const side of [-1,1])for(let t=0;t<=5442;t+=2){
  const y=120+18*Math.sin(t*.004)
  const [u,v,shade,oxide]=bedding(t,side,y,8,4)
  const next=bedding(t+2,side,y+.2,8,4)
  assert.ok(u>8192&&next[0]>u&&next[0]-u<.36)
  assert.ok(Math.abs(next[1]-v)<.08)
  assert.ok(shade>.7&&shade<1.3&&oxide>=0&&oxide<=1)
  assert.ok(Math.abs(bedding(t,side,y+4.9,8,4)[1]-v-1)<1e-10)
  assert.deepEqual(bedding(t,side,y,8,5).slice(0,2),[u,v])
 }
})
test('low and baked terrain share a single packed lookup without changing aggregate RGB',()=>{
 const m=aggregate(ctx,'low'),b=mobile39(m.map,new T.FogExp2(0xffffff,.01))
 const before=m.map.image.data.slice()
 packBeds(m,b,tile)
 const s={fragmentShader:T.ShaderLib.lambert.fragmentShader,uniforms:{}}
 m.onBeforeCompile(s)
 for(const shader of [s,b]){
  assert.equal(shader.fragmentShader.match(/texture2D\((map|tile),/g).length,1)
  assert.match(shader.fragmentShader,/mineral.aaa,step\(8192\./)
 }
 for(let i=0;i<before.length;i++)assert.equal(m.map.image.data[i],i%4===3?tile.image.data[i-3]:before[i])
})
