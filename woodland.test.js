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

import {verge,exposed,growth as grass} from './woodland.js'

test('bank exposure follows local gradient across the one metre cut threshold',()=>{
 const bank=h=>[[4,0],[5,h/2],[6,h]]
 const value=h=>exposed(bank(h),1,.5)
 assert.equal(value(0),0)
 assert.equal(value(4),1)
 assert.ok(value(1.001)>value(.999) && value(1.001)-value(.999)<.002)
 assert.ok(exposed(bank(1),1,.1)>exposed(bank(1),1,.8))
})

test('verge drainage darkens existing clumps without moving roots or changing seed',()=>{
 const sample=damp=>{
  const [v,c,u]=[[],[],[]],detail=[[],[],[]]
  let seed=0
  grass(v,c,u,(_,d,y)=>[d,y,0],{s:1646,h:100,width:4},1,null,
   {wet:.5,grove:.2,exposure:.4,damp},()=>++seed/80,detail)
  return {detail,seed}
 }
 const dry=sample(0),wet=sample(1)
 assert.equal(dry.seed,42)
 assert.equal(wet.seed,dry.seed)
 assert.equal(dry.detail[0].length,81)
 assert.deepEqual(dry.detail[0],wet.detail[0])
 assert.ok(wet.detail[1].every((v,i)=>v>0 && v<dry.detail[1][i]))
 assert.ok(verge(1646,1,0,3).cover>verge(1646,1,160,3).cover)
})

test('Default forest changes crown silhouette with exposure while keeping ground cover and seed stable',()=>{
 for(const wet of [.24,.65]){
  function sample(exposure){
   const v=[],c=[],u=[],detail=[[],[],[]]
   let n=0
   grass(v,c,u,(_,d,y)=>[d,y,0],{s:120,h:20,width:4},1,{d:9,h:10,base:.4},
     {wet,grove:.25,exposure},()=>((++n*37)%113)/113,detail)
   assert.equal(n,(wet>.46?249:158)+14*(1+Math.floor(4*wet+.75)))
   assert.equal(v.length/9,wet>.46?69:42)
   assert.ok(v.every(Number.isFinite)&&c.every(Number.isFinite))
   for(let i=0;i<v.length;i+=3)assert.ok(v[i]>4)
   return {v,detail}
  }
  const sheltered=sample(.1),exposed=sample(.62)
  assert.notDeepEqual(sheltered.v,exposed.v)
  assert.deepEqual(sheltered.detail,exposed.detail)
 }
})

import {tree} from './canopy.js'
test('broadleaf crowns are closed around the branches and preserve the scenery stream',()=>{
 for(const side of [-1,1])for(const h of [5,13]){
  const faces=[]
  let calls=0
  tree((a,b,c)=>faces.push([a,b,c]),(_,d,y)=>[d,y,0],{},
   {d:side*10,base:.3,h},{wet:.6,grove:.7,exposure:.3},()=>++calls*37%113/113)
  assert.equal(calls,249)
  assert.equal(faces.length,69)
  for(const start of [14,32,50]){
   const edges=new Map(),vertices=new Set()
   for(const face of faces.slice(start,start+16)){
    face.forEach((v,i)=>{
     vertices.add(v)
     const edge=[v.join(','),face[(i+1)%3].join(',')].sort().join('/')
     edges.set(edge,(edges.get(edge)??0)+1)
    })
   }
   assert.equal(vertices.size,10)
   assert.equal(edges.size,24)
   assert.ok([...edges.values()].every(n=>n===2))
   const joint=faces[start+16][2]
   for(let axis=0;axis<3;axis++){
    const values=[...vertices].map(v=>v[axis])
    assert.ok(Math.min(...values)<joint[axis]&&joint[axis]<Math.max(...values))
   }
  }
 }
})

test('crown light is continuous at every shared point and biased toward the stage sun',()=>{
 for(const wet of [.24,.68]){
  let n=0,lit=0,dark=0,lc=0,dc=0
  for(let seed=0;seed<40;seed++){
   const points=new Map()
   tree((a,b,c,rgb,shade,light)=>{
    if(!light)return
    for(const [i,v] of [a,b,c].entries()){
     const l=light[i]*shade
     assert.ok(l>0&&l<1.5)
     if(points.has(v))assert.equal(l,points.get(v))
     points.set(v,l)
    }
   },(_,d,y)=>[d,y,0],{},{d:0,h:9,base:0},{wet,exposure:.32,grove:.6},()=>++n*73%311/311)
   assert.equal(points.size,wet>.46?30:32)
   for(const [[x,,z],l] of points){
    if(-80*x-45*z>45){lit+=l;lc++}
    if(-80*x-45*z<-45){dark+=l;dc++}
   }
  }
  assert.ok(lit/lc>dark/dc+.1)
 }
})
