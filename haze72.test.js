import test from 'node:test'
import assert from 'node:assert/strict'
import {valley,horizon} from './horizon.js'
import {mobile39} from './mobile39.js'
test('Falkengrat visibility and mist match at both streaming limits and across shaders',()=>{
 for(const cloud of [true,false]){
  const {geometry,material}=horizon(cloud)
  const c=geometry.attributes.color
  for(const lean of [true,false]){
   const fog=valley(cloud,lean), mobile=mobile39(null,fog)
   const air=d=>Math.exp(-((fog.density*d)**2))
   assert.ok(air(20)>.96)
   const far=air(lean?200:265)
   assert.ok(far>.03 && far<.07)
   assert.equal(mobile.uniforms.density.value,fog.density)
   assert.ok(mobile.uniforms.haze.value.equals(fog.color.clone().convertLinearToSRGB()))
   for(let i=c.count-144;i<c.count;i++)fog.color.toArray().forEach((v,k)=>assert.ok(Math.abs(c.getComponent(i,k)-v)<1/255))
   mobile.dispose()
  }
  geometry.dispose()
  material.dispose()
 }
})

import {Scene,FogExp2} from 'three'
import {basinMist,ranges} from './horizon.js'
import {valleyFloor} from './valleyFloor.js'
test('distant foothills resolve to the same haze as the valley grid and mobile road',()=>{
 for(const [lake,sierra] of [[false,false],[true,false],[false,true]]){
  const scene=new Scene()
  scene.fog=new FogExp2(basinMist(lake,sierra),lake?.007:.0048)
  valleyFloor(scene,null)
  const {geometry,material}=ranges(lake,sierra)
  const c=geometry.attributes.color
  const mist=scene.children[0].material.uniforms.haze.value
  assert.ok(mist.equals(scene.fog.color))
  const mobile=mobile39(null,scene.fog)
  assert.ok(mobile.uniforms.haze.value.equals(mist.clone().convertLinearToSRGB()))
  for(let i=c.count-89;i<c.count;i++)mist.toArray().forEach((v,k)=>assert.ok(Math.abs(c.getComponent(i,k)-v)<1/255))
  mobile.dispose();geometry.dispose();material.map.dispose();material.dispose()
 }
})
