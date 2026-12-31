import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Euler,Vector3} from 'three'
import {treadRise} from './footprint.js'
globalThis.location={search:'?stage=falke'}
const {ready}=await import('./rigid.js')
const {createCar}=await import('./car.js')
const {point}=await import('./stage.js')
await ready

test('first tick sees the road and verge after creation, recovery and snapshot restart',()=>{
 let c=createCar(true)
 try{
  for(let i=0;i<3;i++){
   if(i===2){const next=c.restart();c.dispose();c=next}
   if(i===1)c.reset(25,0,point(25).width,16)
   const travel=c.wheels.map(w=>c.hubTravel(w))
   assert.ok(travel.every(t=>t>0&&t<.73))
   c.step(1/120,{})
   assert.ok(c.wheels.every(w=>w.hit&&w.load>0))
   assert.deepEqual(c.wheels.map(w=>w.travel),travel)
   if(i===1){
    assert.deepEqual(c.wheels.map(w=>w.off),[false,false,true,true])
    for(let j=0;j<30;j++)c.step(1/120,{brake:.82,turn:-.2})
    assert.ok(new Set(c.wheels.map(w=>w.service)).size>1)
   }
  }
 }finally{c.dispose()}
})

test('banked tread touches the sampled plane through steering, camber and jounce',()=>{
 for(const bank of [-.19,0,.19])for(const delta of [-.6,0,.6]){
  const incline=-.1*Math.sin(delta),w={delta,incline}
  const normal=new Vector3(bank,1,.07).normalize()
  const rise=treadRise(w,normal,.61)
  let min=Infinity
  for(const sign of [-1,1])for(let i=0;i<720;i++){
   const a=i*Math.PI/360
   const p=new Vector3(sign*.127,.375*Math.sin(a),.375*Math.cos(a))
   p.applyEuler(new Euler(0,-delta,incline,'YZX'))
   p.y+=.375+rise
   min=Math.min(min,p.dot(normal))
  }
  assert.ok(min>=-1e-8&&min<.000005)
  assert.ok(treadRise(w,normal,.401)<=.001001)
 }
 assert.ok(treadRise({},new Vector3(0,.6,.8),.64)<=.048)
 assert.equal(treadRise({},null,.73),0)
 assert.equal(treadRise({},new Vector3(0,1,0),.64),0)
})
