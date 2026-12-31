import test from 'node:test'
import assert from 'node:assert/strict'
import {vehicle} from './vehicle.js'

test('formed rear glass seats on both pillars and responds to weather',()=>{
  const glass=vehicle().chassis.getObjectByName('Hatch')
  const p=glass.geometry.attributes.position
  for(const [i,x,y,z] of [[0,.572,1.346,1.77],[55,.727,.879,1.954]]){
    assert.ok(Math.abs(p.getX(i)+x)<1e-6 && Math.abs(p.getX(i+10)-x)<1e-6)
    assert.ok(Math.abs(p.getY(i)-y)<1e-6 && Math.abs(p.getZ(i)-z)<1e-6)
    assert.ok(p.getZ(i+5)>z+.03)
  }
  assert.ok(glass.material.transparent && !glass.material.depthWrite)
  assert.ok(!glass.material.uniforms.sky.value.equals(vehicle(true).chassis.getObjectByName('Hatch').material.uniforms.sky.value))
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
