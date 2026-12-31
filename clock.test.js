import test from 'node:test'
import assert from 'node:assert/strict'
import {budget} from './clock.js'
for (const hz of [30,60,120]) test('foreground budget at '+hz+' Hz preserves stalls',()=>{
 let elapsed=0,acc=0,sim=0,extra=0
 for(let i=0;i<hz*3;i++){
  const t=i===7?1.8:i===11?.7:1/hz
  const {step,excess}=budget(t)
  assert.ok(step<=.5)
  elapsed+=t;extra+=excess;acc+=step
  while(acc>=1/120){acc-=1/120;sim+=1/120}
 }
 assert.ok(Math.abs(sim+acc+extra-elapsed)<1e-9)
 assert.ok(Math.abs(extra-1.5)<1e-9)
})
