import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {bedrock,limestone} from './fracture.js'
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
