import test from 'node:test'
import assert from 'node:assert/strict'
import {horizon} from './horizon.js'
test('Falkengrat relief is stable across lighting and wraps without cracks or foldbacks',()=>{
 const sun=horizon(false),cloud=horizon(true)
 const {position:p,color}=sun.geometry.attributes
 assert.deepEqual(p.array,cloud.geometry.attributes.position.array)
 assert.notDeepEqual(color.array,cloud.geometry.attributes.color.array)
 const ix=sun.geometry.index.array
 assert.equal(p.array.byteLength+color.array.byteLength+ix.byteLength,70848)
 let base=0,face=0
 for(const n of [240,192,144]){
  for(let j=0;j<5;j++)for(let i=0;i<n;i++){
   const u=base+n*j+i,v=base+n*j+(i+1)%n
   assert.ok(p.getX(u)*p.getZ(v)-p.getZ(u)*p.getX(v)>0)
   if(j===4)continue
   assert.ok(p.getY(u)>p.getY(u+n))
   assert.deepEqual([...ix.slice(face,face+6)],[u,v,u+n,v,v+n,u+n])
   face+=6
  }
  base+=5*n
 }
 assert.equal(face,ix.length)
})
test('ridge texture stays continuous around each ring and fades into neutral valley haze',()=>{
 const clear=horizon(false),overcast=horizon(true)
 const map=clear.material.map,uv=clear.geometry.attributes.uv
 assert.ok(map.generateMipmaps)
 assert.equal(map.image.data.byteLength,131072)
 assert.equal(uv.array.byteLength,23040)
 assert.deepEqual(uv.array,overcast.geometry.attributes.uv.array)
 assert.notDeepEqual(map.image.data,overcast.material.map.image.data)
 for(const mesh of [clear,overcast]){
  const {data,width}=mesh.material.map.image
  for(let i=data.length-width*4;i<data.length;i+=4){
   assert.ok(Math.abs(data[i]*mesh.material.color.r/255-1)<1e-6)
  }
 }
 let offset=0
 for(const n of [240,192,144]){
  for(let j=0;j<5;j++,offset+=n)for(let i=0;i<n;i++){
   const k=offset+i
   assert.ok(Math.abs(uv.getX(k)-uv.getX(offset+(i+1)%n))<.06)
   if(j===4)assert.equal(uv.getY(k),1)
   else assert.ok(uv.getY(k)<=uv.getY(k+n))
  }
 }
})
test('foothills use shaded relief above the mist without stretching the lower skirt',()=>{
 for(const cloud of [false,true]){
  const {uv,position}=horizon(cloud).geometry.attributes
  const n=144,start=position.count-5*n
  for(let k=start;k<start+n;k++){
   // Cover at least half of the relief atlas before the neutral valley.
   assert.ok(uv.getY(k+3*n)-uv.getY(k)>.5)
   // Drainage lines should descend rather than streak sideways.
   const dx=position.getX(k+n)-position.getX(k)
   const dz=position.getZ(k+n)-position.getZ(k)
   assert.ok(Math.hypot(dx,dz)<position.getY(k)-position.getY(k+n))
  }
 }
})

test('forested saddles stay smoother than exposed peaks while retaining broad relief',()=>{
 const {position:p}=horizon(false).geometry.attributes
 const roughness=(base,n,r)=>{
  const heights=Array.from({length:n},(_,i)=>p.getY(base+i)/r)
  assert.ok(Math.max(...heights)-Math.min(...heights)>.1)
  return heights.reduce((sum,h,i)=>sum+Math.abs(2*h-heights[(i+n-1)%n]-heights[(i+1)%n]),0)/n
 }
 const foothills=roughness(2160,144,414)
 assert.ok(foothills<roughness(0,240,810)*.65)
 assert.ok(foothills<roughness(1200,192,612)*.65)
})

test('high wall texels follow elevation and span comparable horizontal and vertical distances',()=>{
 const {geometry:g,material:m}=horizon(false)
 const {uv}=g.attributes,{width,height}=m.map.image
 let start=0
 for(const n of [240,192]){
  // Angular length at unit radius versus vertical scale in valleyCache.test.
  const du=Math.abs(uv.getX(start+1)-uv.getX(start))
  const ratio=du*width*n/(2*Math.PI*1.54*height)
  assert.ok(ratio>.85&&ratio<1.15)
  start+=5*n
 }
})

import {ranges} from './horizon.js'
test('short courses have two closed descending ridges with no extra draws or skyline triangles',()=>{
 for(const [lake,sierra] of [[false,false],[true,false],[false,true]]){
  const mesh=ranges(lake,sierra),g=mesh.geometry
  const {position:p,color,uv}=g.attributes
  assert.equal(g.index.count,800*3)
  assert.equal(mesh.children.length,0)
  assert.equal(g.groups.length,0)
  let start=0
  for(const n of [112,88]){
   for(let j=0;j<3;j++){
    const a=start+j*(n+1)
    for(const attr of [p,color]){
     assert.deepEqual(attr.array.slice(3*a,3*a+3),attr.array.slice(3*(a+n),3*(a+n+1)))
    }
    assert.equal(uv.getX(a+n)-uv.getX(a),5)
    for(let k=a;k<a+n;k++){
     assert.ok(p.getX(k)*p.getZ(k+1)-p.getZ(k)*p.getX(k+1)>0)
     if(j<2)assert.ok(p.getY(k)>p.getY(k+n+1))
     else assert.ok(p.getY(k)<-300)
    }
   }
   start+=3*(n+1)
  }
  assert.equal(start,p.count)
  mesh.material.map.dispose();mesh.material.dispose();g.dispose()
 }
})

test('sheltered forest varies by habitat below the bare headwalls in the same texture budget',()=>{
 const forest=ranges(false,false),steppe=ranges(false,true)
 const pixels=m=>m.material.map.image.data
 const f=pixels(forest),s=pixels(steppe)
 assert.equal(f.byteLength,256*128*4)
 assert.equal(s.byteLength,f.byteLength)
 assert.deepEqual(f.slice(0,54*256*4),s.slice(0,54*256*4))
 const stands=data=>{
   let cells=0,open=0
   for(let i=72*256*4;i<95*256*4;i+=4){
     if(data[i+1]-data[i]>9)cells++
     if(data[i]>150)open++
     assert.equal(data[i+3],255)
   }
   assert.ok(open>500)
   return cells
 }
 assert.ok(stands(f)>stands(s)*1.5)
 assert.deepEqual(pixels(ranges(false,false)),f)
})
