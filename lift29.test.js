import test from 'node:test'
import assert from 'node:assert/strict'
import {support,spring} from './spring.js'
for(const hz of [120,240,480])test('one-wheel lift and return '+hz,()=>{
 const dt=1/hz,F=(x,y)=>support(x,0,y,dt,280)
 const base=F(.1,0)
 let peak=0,prev=base
 for(let i=0;i<=hz;i++){
  const y=.05*(1-Math.abs(2*i/hz-1))
  const delta=F(.1,y)-base
  peak=Math.max(peak,Math.abs(prev-F(.1,y)));prev=F(.1,y)
  assert.ok(delta<=spring(y)+1e-9)
  if(y>0)assert.ok(Math.abs(F(.1,y)+F(y,.1)-F(.1,.1)-F(y,y))<1e-8)
 }
 console.log(hz,peak)
 assert.ok(peak<3100/hz)
 assert.equal(F(0,.1),0)
})
