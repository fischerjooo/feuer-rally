import test from 'node:test'
import assert from 'node:assert/strict'
import {trial} from './sled69.js'
for(const hz of [120,240,480]){
 test('Guided side contact separates friction from panel crush at '+hz,()=>{
  for(const speed of [0,8,20]){
   const single=trial('strike',hz,speed,2),double=trial('repeat',hz,speed,2)
   assert.equal(single.penalty,2)
   assert.equal(double.penalty,4)
   assert.ok(double.work>single.work&&double.strikes[1]>.5)
   assert.equal(trial('split',hz,speed,1).penalty,2)
   for(const kind of ['slide','floor','both']){
    const r=trial(kind,hz,speed,2)
    assert.equal(r.penalty,0)
    assert.equal(r.work,0)
    assert.equal(r.panels.length,0)
    if(speed)assert.ok(r.tangent>0&&r.v<speed)
    if(kind!=='floor')assert.ok(Math.abs(r.normal-6000)<5)
   }
  }
 })
}
import {rub,finishWear} from './abrasion69.js'
import {BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute,Uint8BufferAttribute} from 'three'
test('Sliding exposure stays on struck paint only and clears on reset',()=>{
 const state={}
 for(const [x,z] of [[0,8],[.89,0]])rub(state,{x,y:0},{z},6000)
 assert.equal(state.rub,undefined)
 rub(state,{x:.89,y:0},{z:-8},6000)
 assert.deepEqual(state.rub,[0,14640])
 const g=new BufferGeometry()
 g.setAttribute('position',new Float32BufferAttribute([-.85,.59,0,.85,.59,0,.85,.59,0],3))
 g.setAttribute('finish',new Uint8BufferAttribute([0,0,8,0,0,0,8,0,0,0,0,0],4))
 const color=new Uint16BufferAttribute(new Uint16Array(9).fill(60000),3)
 g.setAttribute('color',color)
 const mark=finishWear({geometry:g})
 mark(state.rub)
 assert.equal(color.array[0],60000)
 assert.ok(color.array[3]<60000)
 assert.equal(color.array[6],60000)
 mark()
 assert.ok(color.array.every(x=>x===60000))
})

import {postStrike} from './sled69.js'
import {account,fresh} from './damage.js'
for(const hz of [120,240,480]){
 test('guided post separates wheel alignment damage from radiator crush at '+hz,()=>{
  const front=postStrike('front',.4,hz),rear=postStrike('rear',.3,hz)
  const door=postStrike('side',-.1,hz),arch=postStrike('side',-1.16,hz)
  for(const r of [front,rear,door,arch]){
   assert.equal(r.penalty,2)
   assert.ok(Math.abs(r.impulse-1120*8*1.1)<2)
   assert.ok(Math.abs(r.work-560*64*.99)<5)
   assert.equal(r.panels.filter(Boolean).length,1)
  }
  assert.ok(front.cooling>.59 && front.panels.find(Boolean).nz>.99)
  assert.ok(rear.panels.find(Boolean).nz<-.99)
  assert.ok(arch.panels.find(Boolean).nx<-.99)
  for(const r of [rear,arch,door])assert.ok(r.cooling<.001)
  assert.ok(arch.corners[2]>.6 && arch.corners[2]>2*door.corners[2])
  assert.ok(arch.corners[0]<.1 && rear.corners[3]>rear.corners[2])
 })
}

test('distinct strikes preserve door and arch crush and bound repeat damage',()=>{
 const c={crash:fresh(),wheels:[],impacts:0,penalty:0,damage:0}
 function hit(z,energy){
  c.crash.live.clear() // separation
  account(c,new Map([[1,{point:{x:.89,y:0,z},normal:{x:-1,z:0},energy}]]))
 }
 hit(-1.16,30000)
 hit(-.1,12000)
 const dents=()=>c.crash.panels.filter(Boolean)
 assert.equal(dents().length,2)
 const first=dents()[0].severity
 hit(-1.16,15000)
 assert.ok(dents()[0].severity>first)
 hit(-1.16,50000)
 assert.equal(dents()[0].severity,1)
 assert.equal(c.penalty,8)
})
