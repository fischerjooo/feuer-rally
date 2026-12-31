import {test} from 'node:test'
import assert from 'node:assert/strict'
globalThis.location={search:'?stage=falke'}
const {createCar}=await import('./car.js')
const {ready}=await import('./rigid.js')
await ready
test('shipping AWD car transfers load through four independent Rapier patches',()=>{
 const c=createCar()
 try{
  assert.equal(c.wheels.length,4)
  assert.ok(c.rig&&c.power&&c.lsd&&c.discs&&c.brushModel&&c.contactPatch)
  assert.ok(Math.abs(c.sim.world.timestep-1/120)<1e-8)
  const sample=()=>c.wheels.map(w=>[w.load,w.travel,w.fx,w.fy,w.omega])
  for(let i=0;i<360;i++)c.step(1/120,{gas:1})
  const launch=sample(),u=c.u
  assert.ok(u>8&&c.motor.rpm>1000)
  assert.ok(c.wheels.every(w=>w.hit&&w.load>0&&w.omega>0))
  for(let i=0;i<36;i++)c.step(1/120,{brake:1,turn:.2})
  const stop=sample()
  console.log(JSON.stringify({units:'N,m,N,N,rad/s',launch,stop,u,braking:c.u}))
  assert.ok([...launch,...stop].flat().every(Number.isFinite))
  assert.ok(c.u<u&&stop.some(w=>Math.abs(w[3])>5))
  const front=ws=>ws[0][0]+ws[2][0]
  assert.ok(front(stop)>front(launch))
  assert.ok(stop.some((w,i)=>Math.abs(w[1]-launch[i][1])>.005))
 }finally{c.dispose()}
})
