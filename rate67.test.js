import test from 'node:test'
import assert from 'node:assert/strict'
import {tyre} from './tyre.js'
import {support,spring} from './spring.js'

test('fixed patch history gives the same tire impulse and strain at all three chassis rates',()=>{
 function replay(n){
  const w={omega:32,relax:true,micro:true},dt=1/(120*n)
  let x=0,y=0
  for(let tick=0;tick<120;tick++)for(let j=0;j<n;j++){
   const load=tick<60?3200:2300
   tyre(w,dt,12,tick<40?.8:-.45,load,.65,.01,tick<70?520:0,tick<70?0:720)
   x+=w.fx*dt;y+=w.fy*dt
  }
  return [x,y,w.k,w.a,w.omega]
 }
 const reference=replay(4)
 assert.ok(Math.abs(reference[0])>1&&Math.abs(reference[1])>1)
 for(const n of [1,2])replay(n).forEach((v,i)=>assert.ok(Math.abs(v-reference[i])<1e-8))
})
test('equilibrium load is unchanged by the damping timestep, transient correction converges',()=>{
 const x=.09,m=spring(x)/9.81
 let error=Infinity
 for(const hz of [120,240,480]){
  assert.ok(Math.abs(support(x,0,x,1/hz,m)-m*9.81)<1e-9)
  const e=Math.abs(support(x,.25,x,1/hz,m)-spring(x)-700)
  assert.ok(e<error);error=e
 }
})
