import test from 'node:test'
import assert from 'node:assert/strict'
import {impact,ready68} from './contact68.js'
await ready68
test('Passive rail, post and floor collisions dissipate energy at fractional impact phases',()=>{
 for(const hz of [120,240,480])for(const p of [0,3,7,13,17,31])
 for(const kind of ['plain','joint','post','floor','combined','proud']){
  const r=impact(kind,hz,p)
  assert.ok(r.peak<=r.entry+.1&&r.exit<r.entry&&r.net>0)
  assert.ok(r.events.some(e=>e.name===(kind==='floor'||kind==='post'?kind:'beam')&&e.j>0)||kind==='proud')
  if(kind==='combined')assert.ok(!r.events.some(e=>e.name==='post'))
 }
})
test('continuous straight barrier reduces sensitivity to impact phase without losing contact',()=>{
 for(const hz of [120,240,480]){
  const range=solid=>{
   const v=Array.from({length:32},(_,p)=>{
    const r=impact('joint',hz,p,solid)
    assert.ok(r.events.length&&r.v.x<4)
    return r.exit
   })
   return Math.max(...v)-Math.min(...v)
  }
  assert.ok(range(true)<range(false))
 }
})
