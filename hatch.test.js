import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicle} from './vehicle.js'
import {carId,stretch} from './catalogue.js'

test('formed rear glass seats on both pillars and responds to weather',()=>{
  const glass=vehicle().chassis.getObjectByName('Hatch')
  const p=glass.geometry.attributes.position
  // Independent measurements of the roof and tail rails in chassis metres.
  const [header,sill]={
    awd:[[.625,1.416,1.804],[.727,.879,1.954]],
    compact:[[.572,1.471,1.43],[.727,1.065,1.892666667]],
    coupe:[[.572,1.337,1.174],[.684,1.098,1.824]],
    sedan:[[.572,1.398,1.245],[.684,1.098,1.735]],
    cross:[[.572,1.398,1.307],[.684,1.098,1.76]]
  }[carId]
  for(const [i,x,y,z] of [[0,...header],[55,...sill]]){
    assert.ok(Math.abs(p.getX(i)+x)<1e-6 && Math.abs(p.getX(i+10)-x)<1e-6)
    assert.ok(Math.abs(p.getY(i)-y)<1e-6 && Math.abs(p.getZ(i)-z-stretch)<1e-6)
    const crown=i===55?({compact:.01559,coupe:.04353846}[carId]??.038):.038
    assert.ok(Math.abs(p.getZ(i+5)-z-stretch-crown)<1e-5)
  }
  assert.ok(glass.material.transparent && !glass.material.depthWrite)
  assert.ok(!glass.material.uniforms.sky.value.equals(vehicle(true).chassis.getObjectByName('Hatch').material.uniforms.sky.value))
})

test('transparent external glazing follows camera cutaway and hood pod stays off the exterior',()=>{
  const {chassis}=vehicle()
  const pane=chassis.getObjectByName('Windscreen and side glass')
  assert.ok(pane.material.transparent&&!pane.material.depthWrite)
  const pod=chassis.getObjectByName('Hood instrument')
  for(const view of [0,1,2,0]){
    chassis.userData.cutaway(view)
    assert.equal(pane.visible,view===0)
    assert.equal(pod.visible,view===2)
  }
})

test('braking brightens both clusters and high stop together through damage and reset',()=>{
  const {chassis,lamps:[light]}=vehicle()
  const glass=chassis.getObjectByName('Hatch')
  const {cutaway,brakes,deform}=chassis.userData
  const vertices=o=>o.geometry.attributes.position.array.slice()
  const pane=vertices(glass),lens=vertices(light)
  const zones=new Set()
  for(let i=0;i<lens.length;i+=3)zones.add(lens[i+1]>1?0:Math.sign(lens[i]))
  assert.deepEqual(zones,new Set([0,1,-1]))
  brakes(false)
  const dim=light.material.color.r
  deform([{x:.5,y:.1,z:2,nz:-1,nx:0,severity:.9}])
  assert.notDeepEqual(vertices(glass),pane)
  assert.notDeepEqual(vertices(light),lens)
  brakes(true)
  assert.ok(light.material.color.r>4*dim)
  for(const mode of [1,2,0]){
    cutaway(mode)
    assert.equal(light.visible,!mode)
    assert.equal(glass.visible,!mode)
  }
  brakes(false)
  deform(null)
  assert.equal(light.material.color.r,dim)
  assert.deepEqual(vertices(glass),pane)
  assert.deepEqual(vertices(light),lens)
})
