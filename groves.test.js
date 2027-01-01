import {test} from 'node:test'
import assert from 'node:assert/strict'
import {treeline,skerry} from './groves.js'

test('open trees occupy several depth planes outside recovery, inside the narrowest bench',()=>{
 for(const side of [-1,1]){
  const depths=[]
  for(let i=0;i<5400;i+=2){
   const d=treeline(i,side,(i%37)/37)
   assert.ok(d>=14.52 && d<18.4)
   depths.push(d)
  }
  assert.ok(Math.max(...depths)-Math.min(...depths)>3.4)
 }
})

test('lake groves root on the solid top hexagon with clearance from boathouses and road',()=>{
 for(const side of [-1,1])for(const seed of [0,.23,.47,.72,.99999]){
  let count=0
  for(let i=764;i<1042;i+=2){
   const island=skerry(i,side,seed)
   if(!island)continue
   const {depth,half,along,trees}=island
   count++
   assert.ok(depth-9>40 && depth+9<104)
   assert.ok(i+along-half*1.35>754 && i+along+half*1.35<1050)
   for(const {x,z,height} of trees){
    assert.ok(Math.hypot(x/9,z/(half*1.35))<.76*Math.cos(Math.PI/6))
    assert.ok(height>3 && height<15)
   }
  }
  assert.equal(count,9)
 }
})
