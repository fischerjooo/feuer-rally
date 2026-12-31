import test from 'node:test'
import assert from 'node:assert/strict'
import {renderScale} from './resolution.js'
test('short stalls preserve detail and sustained pressure is reversible on low',()=>{
 const step=renderScale(true)
 const repeat=(n,t)=>Array.from({length:n},()=>step(t)).at(-1)
 assert.equal(repeat(8,.12),.72)
 assert.equal(step(.5),.72)
 assert.equal(repeat(18,.07),.6)
 assert.equal(repeat(15,.1),.6)
 assert.equal(step(.1),.48)
 assert.equal(repeat(119,.04),.48)
 assert.equal(step(.02),.6)
 assert.equal(repeat(120,.02),.72)
})
test('normal and detail modes keep existing resolution floor',()=>{
 const step=renderScale(false)
 for(let i=0;i<1000;i++)assert.ok(step(.2)>=.6)
})
test('one capped pause is ignored but successive capped paints still adapt',()=>{
 const step=renderScale(true)
 assert.equal(step(.5),.72)
 for(let i=0;i<34;i++)step(.5)
 assert.equal(step(0),.48)
 for(let i=0;i<240;i++)step(.02)
 assert.equal(step(.02),.72)
})
