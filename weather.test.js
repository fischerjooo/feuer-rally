import test from 'node:test'
import assert from 'node:assert/strict'
import {water,flooded} from './weather.js'
test('bank drains, wheel paths collect, drying follows material half-life',()=>{
 const p={bank:0}
 const film=(d,t)=>water(p,0,d,false,t).film
 assert.ok(film(.79,0)>film(0,0))
 assert.equal(film(.79,13),film(.79,0)/2)
 assert.ok(water({bank:.09},0,.79,false,0).film<film(.79,0))
})
test('water displacement scales with speed squared until load limit',()=>{
 const f=(v,l=3400)=>flooded({bank:0},0,0,false,v,l,0)
 assert.equal(f(10).drag,4*f(5).drag)
 assert.equal(f(-10).drag,f(10).drag)
 assert.equal(f(20,0).drag,0)
 assert.ok(f(70).scale>0&&f(70).drag<=3400*.07)
})
test('four independent pavement, shoulder and gravel samples',()=>{
 const sample=(d,g)=>flooded({bank:0,gravel:g},50,d,d>3,16,3000,0).scale
 assert.equal(new Set([sample(0,false),sample(4,false),sample(.79,false),sample(0,true)]).size,4)
})
