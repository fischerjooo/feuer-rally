import assert from 'node:assert/strict'
import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {models} from './catalogue.js'
test('FALKE-01 bypasses both a saved model and a car URL without altering either',()=>{
 const source=`
   globalThis.document={}
   globalThis.location={search:'?benchmark=1&car=cross'}
   globalThis.localStorage={feuerCar:'compact'}
   const {carId}=await import('./catalogue.js')
   console.log(carId,localStorage.feuerCar)
 `
 assert.equal(execFileSync(process.execPath,['--input-type=module','-e',source],{encoding:'utf8'}).trim(),'awd compact')
})
test('all five shells have unique shape and distinct body lengths before paint',()=>{
 const results=Object.keys(models).map(id=>JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',`
   import {vehicle} from './vehicle.js'
   const {chassis}=vehicle()
   const body=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
   body.geometry.computeBoundingBox()
   const {min,max}=body.geometry.boundingBox
   console.log(JSON.stringify([max.z-min.z,body.geometry.attributes.position.count]))
 `],{env:{...process.env,CAR:id},encoding:'utf8'})))
 assert.equal(results.length,5)
 assert.equal(new Set(results.map(([length])=>length.toFixed(3))).size,5)
 for(const [length,n] of results)assert.ok(length>3.7&&length<4.7&&n<60000)
})
for(const id of Object.keys(models).filter(name=>name!=='awd')){
 test(id+' clears swept tyres, damage, glass and tail checks',()=>{
   execFileSync(process.execPath,['--test','vehicle.test.js','hatch.test.js','tail.test.js'],{
     env:{...process.env,NODE_TEST_CONTEXT:undefined,CAR:id},stdio:'pipe'
   })
 })
}
