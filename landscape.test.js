import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {Scene} from 'three'
import {valleyFloor} from './valleyFloor.js'
import {road} from './stage.js'
import {guarded,beam,terminal} from './verge.js'

test('world grid shares its relief across forward and reverse cell changes',()=>{
 const world=new Scene(),move=valleyFloor(world,null)
 const {geometry:g}=world.children[0],p=g.attributes.position
 const read=(x,z)=>{
   move(x,z)
   const field=new Map()
   for(let i=0;i<p.count;i++)field.set([p.getX(i),p.getZ(i)].join(','),p.getY(i))
   return field
 }
 const start=read(0,0),next=read(14,14)
 assert.equal(world.children.length,1)
 assert.ok(g.index.count<=2048*3)
 let common=0
 for(const [k,y] of next)if(start.has(k)){common++;assert.equal(start.get(k),y)}
 assert.ok(common>p.count*.9)
 for(const pt of road.filter((_,i)=>i%90===0)){
   const field=read(pt.x,-pt.y)
   assert.ok([...field.values()].every(Number.isFinite))
   for(const [k,y] of field){
     const [x,z]=k.split(',').map(Number)
     if(Math.hypot(x-pt.x,z+pt.y)<25)assert.ok(y<pt.h-2)
   }
 }
 assert.deepEqual(read(0,0),start)
})
test('openings terminate below the road surface with no upright exposed beam end',()=>{
 for(const side of [-1,1]){
  let changes=0
  for(let i=2;i<road.length-2;i+=2)if(guarded(i-2,side)!==guarded(i,side)){
   changes++
   assert.ok(beam(i,side).every(([,y])=>y<0))
   assert.ok(terminal(i+(guarded(i,side)?2:-2),side)>0)
  }
  assert.ok(changes>=2)
 }
})

for(const stage of ['falke','sierra','kesselpass','saarijarvi'])test(stage+' permits both off-road exits and returns safely',()=>{
 execFileSync(process.execPath,['--input-type=module','-e',`
 import assert from 'node:assert/strict'
 globalThis.location={search:'?stage=${stage}'}
 const {ready}=await import('./rigid.js')
 const {createCar}=await import('./car.js')
 const {road}=await import('./stage.js')
 const {guarded}=await import('./verge.js')
 await ready
 const c=createCar()
 for(const side of [-1,1]){
   assert.equal(guarded(64,side),false)
   c.reset(64,side*1.45,0,13)
   let supported=0,escaped=false
   const before=c.autoRecoveries
   for(let i=0;i<1080;i++){
     const penalty=c.penalty
     c.step(1/120,{gas:.7})
     if(c.autoRecoveries!==before){
       assert.equal(c.penalty-penalty,5)
       assert.ok(c.s<66&&c.d===0&&c.returned>0)
       break
     }
     if(Math.abs(c.d)>road[64].width+3&&c.wheels.some(w=>w.hit))supported++
     if(supported>5&&Math.abs(c.d)<road[64].width+1)escaped=true
   }
   assert.ok(supported>5)
   assert.ok(escaped||c.autoRecoveries===before+1)
   assert.deepEqual(c.times,[])
 }
 c.dispose()
 `])
})

test('neither kind of recovery awards an off-course split or finish',async()=>{
 const {ready}=await import('./rigid.js')
 const {createCar}=await import('./car.js')
 const {splits}=await import('./stage.js')
 await ready
 const c=createCar()
 try{
  for(const [i,gate] of splits.entries())for(const manual of [true,false]){
    c.reset(gate,0,manual?8:14)
    c.safeStation=gate-12
    c.times=splits.slice(0,i).map((_,j)=>15+j)
    const before=c.penalty
    if(manual)assert.ok(c.recover())
    c.step(1/120)
    assert.ok(c.s<=gate-11.9)
    assert.equal(c.penalty-before,5)
    assert.equal(c.times.length,i)
  }
 }finally{c.dispose()}
})

test('Kesselpass fill stays outside wheel support and never folds at the return bends',async()=>{
 const {bank}=await import('./verge.js')
 const row=(t,side)=>{
   const p=road[t],strip=bank(t,side)
   assert.equal(strip[3][0],15)
   assert.ok(strip[4][0]>15 && strip[5][0]>strip[4][0])
   return strip.map(([d])=>[p.x+side*d*Math.cos(p.a),p.y-side*d*Math.sin(p.a)])
 }
 for(let i=0;i<road.length-2;i+=2)for(const side of [-1,1]){
   const a=row(i,side),b=row(i+2,side)
   for(let j=3;j<5;j++){
     for(const [p,q,r] of [[a[j],a[j+1],b[j]],[b[j+1],b[j],a[j+1]]]){
       const det=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
       assert.ok(side*det>0,`inverted fill at ${i}, side ${side}`)
     }
   }
 }
})

test('bank daylight agrees across diagonals and separately prepared terrain chunks',async()=>{
 const T=await import('three')
 const {bankLighting,bake39}=await import('./mobile39.js')
 const {bank}=await import('./verge.js')
 const sun=new T.DirectionalLight(0xffdda9,2.68)
 sun.position.set(-80,70,-45)
 const sky=new T.HemisphereLight(0xddeaff,0x987864,1.67)
 const row=(t,side)=>bank(t,side).map(([d,h])=>{
   const p=road[t]
   return new T.Vector3(p.x+side*d*Math.cos(p.a),p.h+h+side*d*p.bank,-p.y+side*d*Math.sin(p.a))
 })
 const seen=new Map()
 let shared=0
 for(let t=798;t<=1040;t+=2){
   const shade=bankLighting(sun,sky,row,road.length-1)
   for(const side of [-1,1])for(let k=3;k<=5;k++){
     const a=row(t,side),b=row(t+2,side)
     const points=[a[k-1],a[k],b[k-1],b[k-1],a[k],b[k]]
     const pos=points.flatMap(p=>p.toArray()),rgb=Array(18).fill(.12)
     shade(pos,rgb,t,side,k)
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.BufferAttribute(new Float64Array(pos),3))
     g.setAttribute('color',new T.BufferAttribute(new Float64Array(rgb),3))
     bake39(g,sun,sky)
     points.forEach((p,i)=>{
       const key=p.toArray().join(','),lit=new T.Vector3().fromBufferAttribute(g.attributes.color,i)
       assert.ok(lit.length()>0 && lit.length()<1)
       if(seen.has(key)){
         shared++
         assert.ok(seen.get(key).distanceTo(lit)<1e-8)
       }
       seen.set(key,lit)
     })
   }
 }
 assert.equal(shared,122*2*18-123*2*4)
})
