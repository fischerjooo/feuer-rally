import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cutProfile,rockPlane,rockUV,bedrock,limestone,bedding,packBeds} from './fracture.js'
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

test('outcrops retain projected area on caps, oblique faces and walls parallel to the old projection',()=>{
 const origin=[21,-8,57]
 function checkFace(b,c){
  const axis=rockPlane(origin,b,c)
  const [a,u,v]=[origin,b,c].map(p=>rockUV(p,axis))
  assert.ok([a,u,v].every(([x])=>Math.abs(x)<8192))
  const area=Math.abs((u[0]-a[0])*(v[1]-a[1])-(u[1]-a[1])*(v[0]-a[0]))*3.8*3.2
  const vec=p=>new T.Vector3(...p).sub(new T.Vector3(...origin))
  const actual=vec(b).cross(vec(c)).length()
  assert.ok(area>=actual/Math.sqrt(3)-1e-8 && area<=actual+1e-8)
  return axis
 }
 assert.equal(checkFace([20.32,-8,58],[21,-3,57]),0)
 assert.equal(checkFace([28,-8,57],[21,-8,62]),1)
 assert.equal(checkFace([28,-8,57],[21,-3,57]),2)
 for(let i=0;i<360;i++)checkFace([21+Math.sin(i),-7,57+Math.cos(i)],[24,-4+Math.sin(i*2),59])
})

test('outcrop erosion preserves buried roots, width limits and ordered courses',()=>{
 for(const desert of [false,true])for(const side of [-1,1]){
  const slopes=new Set()
  for(let t=0;t<3000;t+=4){
   const profile=cutProfile(t,side,desert)
   const tips=[]
   for(let j=0;j<4;j++){
    assert.deepEqual(profile(0,j),[1,0])
    let previous=-1
    for(const k of [1,2,3]){
     const [width,offset]=profile(k,j)
     assert.ok(width>0 && width<=1)
     const h=[-1,.04,.16,1][k]
     const y=h+offset+(desert?.33*h*Math.sin(t*.37+j*1.3):0)
     assert.ok(y>previous)
     previous=y
    }
    tips.push(previous)
   }
   slopes.add(Math.round((tips[0]-tips[2])*10))
  }
  assert.ok(slopes.size>=6)
 }
})
