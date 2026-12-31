import test from 'node:test'
import assert from 'node:assert/strict'
import {split,rearPacks} from './diff.js'
import {inertia} from './tyre.js'

for(const hz of [120,240,480])test('rear clutch conserves torque and dissipates relative motion at '+hz,()=>{
 const dt=1/hz
 for(const reverse of [false,true])for(const sign of [-1,1])for(const torque of [700,0,-120]){
  const base=reverse?-torque:torque
  const w=[30,32+sign*9,26,32-sign*9].map(omega=>({omega}))
  const stock=split(w,base,dt,reverse)
  const locks=[]
  for(const pack of Object.values(rearPacks)){
   const r=split(w,base,dt,reverse,pack)
   assert.equal(r.center,stock.center)
   assert.equal(r.f,stock.f)
   if(pack===rearPacks.Stock)assert.deepEqual(r,stock)
   assert.ok(Math.abs(r.out.reduce((a,b)=>a+b)-4*base)<1e-9)
   const free=w.map(v=>v.omega+base*dt/inertia)
   const end=w.map((v,i)=>v.omega+r.out[i]*dt/inertia)
   const energy=a=>a.reduce((n,x)=>n+.5*inertia*x*x,0)
   assert.ok(r.loss>=0 && Math.abs(energy(free)-energy(end)-r.loss)<1e-8)
   assert.ok(sign*(end[1]-end[3])>=-1e-9)
   locks.push(sign*r.r)
  }
  assert.ok(locks[1]<locks[0]&&locks[0]<locks[2])
 }
})
