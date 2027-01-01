import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
globalThis.location={search:'?stage=falke'}
const {road,finish,rut}=await import('./stage.js')
const {section}=await import('./geology.js')
const {Rigid,ready}=await import('./rigid.js')
await ready
const c=new Rigid({finite:true,aligned:true,edges:true,rig:true,crush:true})
c.step(1/120)
let max=0,n=0,miss=0
for(let i=0;i<finish;i+=2)for(const side of [-1,1]){
 const row=t=>section(t,side).slice(0,9).map(([d,h])=>{
 const p=road[t];d*=side
 return [p.x+d*Math.cos(p.a),p.h+d*p.bank+rut(p,d)+h,-p.y+d*Math.sin(p.a)]
 })
 const a=row(i),b=row(i+2)
 for(let k=1;k<9;k++)for(const v of [a[k-1],b[k]]){
 const [x,y,z]=v.map((x,j)=>(x+a[k][j]+b[k-1][j])/3)
 const ray=new R.Ray({x,y:y+.1,z},{x:0,y:-1,z:0})
 const h=c.sim.world.castRay(ray,.2,true,undefined,undefined,c.sim.shape,undefined,o=>o.handle===c.sim.floor.handle)
 if(h)max=Math.max(max,Math.abs(.1-h.timeOfImpact));else miss++
 n++
 }
}
console.log({n,miss,max})
assert(!miss&&max<.005)
const {bankPoint}=await import("./meadow.js")
const at=(p,d)=>[p.x+d*Math.cos(p.a),p.h+d*p.bank+rut(p,d),-p.y+d*Math.sin(p.a)]
let roots=0,error=0
for(let i=0;i<finish;i+=2)for(const side of [-1,1])for(const u of [.22,.78]){
 const [x,y,z]=bankPoint(at,i,side,u,.46)
 const h=c.sim.world.castRay(new R.Ray({x,y:y+.1,z},{x:0,y:-1,z:0}),.2,true,undefined,undefined,c.sim.shape,undefined,o=>o.handle===c.sim.floor.handle)
 assert.ok(h)
 error=Math.max(error,Math.abs(.1-h.timeOfImpact));roots++
}
console.log({roots,error})
assert(error<.005)
c.dispose()
