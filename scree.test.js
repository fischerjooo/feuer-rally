import test from 'node:test'
import assert from 'node:assert/strict'
import {scree} from './scree.js'
import {strip} from './falke.js'

const area=([x,,z,a,,b,c,,d])=>(a-x)*(d-z)-(b-z)*(c-x)
test('Gravel replaces one verge face without holes, overlapping projections or detached bases',()=>{
 for(const side of [-1,1])for(const slope of [-.14,0,.13])for(const size of [.045,.175]){
  for(let i=0;i<=100;i++){
   const seed=i/100,cloud=!!(i%2)
   const w=3.4,ground=(x,z)=>100+x*.08+slope*z
   const point=(r,z)=>[side*(w+r),ground(side*(w+r),z),z]
   const a=point(.45,0),b=point(1.4,0),c=point(.45,2),d=point(1.4,2)
   const face=seed<.5?[...a,...b,...c]:[...c,...b,...d]
   const pos=[...a,...face,...d],rgb=pos.map(()=>1),uv=Array(10).fill(.5)
   scree(pos,rgb,uv,3,size,seed,cloud)
   assert.deepEqual(pos.slice(12,15),d)
   assert.equal(pos.length,87)
   assert.equal(rgb.length,87)
   assert.equal(uv.length,58)
   const patch=[...pos.slice(3,12),...pos.slice(15)]
   let total=0
   for(let j=0;j<81;j+=9){
    const ratio=area(patch.slice(j,j+9))/area(face)
    assert.ok(ratio>0)
    total+=ratio
    for(let k=0;k<9;k+=3){
     const [x,y,z]=patch.slice(j+k,j+k+3)
     assert.ok(Math.abs(x)>=w+.45-1e-8&&Math.abs(x)<=w+1.4+1e-8)
     const h=y-ground(x,z)
     if(j%27===18&&k===6)assert.ok(h>0&&h<=size)
     else assert.ok(Math.abs(h)<1e-8)
    }
   }
   assert.ok(Math.abs(total-1)<1e-8)
   assert.ok(rgb[9]>0&&rgb[9]<1)
  }
 }
})
test('Shoulder facets remain outside the drivable strip on both sides',()=>{
 for(const width of [3.18,4,4.6]){
  const row=strip({width})
  for(const k of [1,12])assert.deepEqual(row.slice(k,k+2).map(Math.abs).sort(),[width+.45,width+1.4])
 }
})
