import test from 'node:test'
import assert from 'node:assert/strict'
import {growth} from './canopy.js'

test('grounded stems keep stand axis, scenery seed and triangle budgets',()=>{
 for(const wet of [.25,.72]) for(const h of [4,8,13])for(const side of [-1,1]){
  const verts=[],colors=[],uv=[],detail=[[],[],[]]
  let n=0
  const rand=()=>((++n*47)%117)/117
  const d=side*9,base=.72
  growth(verts,colors,uv,(x,y,z)=>[y,z,0],{width:4},side,{d,h,base},{wet,exposure:.4,grove:.2},rand,detail)
  assert.equal(n,(wet>.46?249:158)+14*(1+Math.floor(4*wet+.6)))
  assert.equal(verts.length/9,wet>.46?69:42)
  assert.equal(verts.length,colors.length)
  assert.equal(uv.length*3,2*verts.length)
  assert.ok(verts.every(Number.isFinite))
  for(let j=0;j<5;j++){
   const offset=j*27
   assert.ok(Math.abs(verts[offset]-d)<.4)
   assert.ok(verts[offset+1]<base && verts[offset+7]>base)
  }
 }
})
