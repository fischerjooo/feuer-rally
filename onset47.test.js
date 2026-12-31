import {test} from 'node:test'
import assert from 'node:assert/strict'
import {brush,tyre,radius} from './tyre.js'
for(const mu of [1.08,.76,.43]){
 test('combined force envelope and load sensitivity '+mu,()=>{
  let prev=Infinity
  for(const load of [1500,2750,5000]){
   const pure=brush(20/radius,20,2,load,mu)
   assert.ok(pure.limit/load<prev)
   prev=pure.limit/load
   for(const k of [-1,-.2,-.05,.05,.2,1]){
    const c=brush((20+k*20)/radius,20,2,load,mu)
    assert.ok(Math.hypot(c.fx,c.fy)<=c.limit+1e-8)
    assert.ok(Math.abs(c.fy)<Math.abs(pure.fy)&&c.fx*k>0)
   }
  }
 })
 test('relaxation under load steps and recontact '+mu,()=>{
  for(const u of [8,20,32])for(const hz of [120,240,480]){
   const w={omega:u/radius,micro:true,relax:true}
   for(let i=1;i<=hz/10-.01;i++){
    const load=i<=hz/20?1500:5000
    tyre(w,1/hz,u,u*.1,load,mu,0,0,0)
    assert.ok(Math.abs(w.a-Math.atan(.1)*(1-Math.exp(-i*u/(hz*.36))))<1e-10)
    assert.ok(w.fy<0&&Math.hypot(w.fx,w.fy)<=w.limit+1e-8)
   }
   tyre(w,1/hz,u,1,0,mu,0,0,0)
   assert.deepEqual([w.a,w.k,w.fx,w.fy],[0,0,0,0])
   tyre(w,1/hz,u,0,2750,mu,0,0,0)
   assert.ok(Math.abs(w.fy)<1e-6)
  }
 })
}
