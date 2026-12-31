import test from 'node:test'
import assert from 'node:assert/strict'
import {budget,sliceEnd} from './clock.js'
for(const gap of [100,250,500,750])test('timer before pending edges, '+gap+' ms',()=>{
 let last=0,acc=0,lost=0,held=false
 const samples=[]
 function step(end){
  if(end<=last)return
  const {step,excess}=budget((end-last)/1000)
  lost+=excess;acc+=step;last=end
  if(excess)held=false
  while(acc+1e-12>=1/120){samples.push(held);acc-=1/120}
 }
 step(sliceEnd(last,gap))
 if(gap<=500){
  step(gap-33);held=true;step(gap-8);held=false
 }
 while(last<gap)step(sliceEnd(last,gap))
 assert.equal(samples.length,Math.min(60,gap*.12))
 assert.equal(samples.filter(Boolean).length,gap>500?0:3)
 assert.equal(samples.at(-1),false)
 assert.ok(Math.abs(samples.length/120+lost-gap/1000)<1e-9)
})
