import assert from 'node:assert/strict'
import test from 'node:test'
globalThis.location={search:'?stage=falke'}
const {ready,Rigid}=await import('./rigid.js')
const {split}=await import('./diff.js')
const {inertia}=await import('./tyre.js')
await ready

test('partial centre engagement dissipates only relative energy',()=>{
 for(const hz of [120,240,480])for(const bias of [0,.25,.5,.75,1])for(const torque of [-200,400]){
  const wheels=[28,2,29,0].map(omega=>({omega}))
  const result=split(wheels,torque,1/hz,false,undefined,bias)
  const energy=out=>wheels.reduce((s,w,i)=>s+.5*inertia*(w.omega+out[i]/hz/inertia)**2,0)
  const direct=wheels.map((_,i)=>torque*(1+(i%2?-bias:bias)))
  assert.ok(Math.abs(energy(direct)-energy(result.out)-result.loss)<1e-8)
  assert.ok(result.loss>=0)
  assert.ok(Math.abs(result.out.reduce((a,b)=>a+b)-4*torque)<1e-8)
 }
})

for(const substeps of [1,2,4])test('powered handbrake and re-engagement at '+substeps*120+' Hz',()=>{
 const c=new Rigid({substeps,finite:true,aligned:true,crush:true,rig:true,steering:true,power:true,lsd:true,discs:true,brushModel:true,micro:true,soil:true,relax:true,edges:true})
 try{
  for(const wet of [false,true])for(const turn of [.22,-.22]){
   c.reset(25,0,0,12)
   c.rain=wet
   const started=c.time
   let locked=0,front=0,yaw=0
   for(let i=0;i<180;i++){
    const slide=i>=30&&i<96
    c.step(1/120,{turn:i<75?turn:i<110?-turn*.5:0,gas:i<95?.35:.6,slide})
    const [a,b,d,e]=c.wheels
    if(slide){
     if(b.omega===0&&e.omega===0)locked++
     assert.ok(c.diff.center===0)
     assert.ok(Math.abs(c.diff.out[1]+c.diff.out[3])<1e-8)
     front+=c.diff.out[0]+c.diff.out[2]
     yaw+=c.sim.body.angvel().y
     assert.ok(a.omega>0&&d.omega>0)
    }
    if(i>=96)assert.ok(Math.abs(c.motor.disconnect-Math.max(0,1-(i-95)/18))<1e-8)
   }
   // 120 Hz input samples. Bound dry onset against the 480 Hz reference.
   if(!wet)assert.ok(Math.abs(locked-16)<=4, "dry lock duration "+locked)
   assert.ok(Math.abs(c.time-started-1.5)<1e-8)
   assert.ok(Math.abs(c.sim.world.timestep-1/(120*substeps))<1e-8)
   assert.ok(locked>=10&&front>0&&yaw*turn<0)
   assert.ok(c.u>9&&c.wheels.every(w=>w.omega>0)&&Math.abs(c.sim.body.angvel().y)<.1)
   assert.equal(c.impacts,0)
  }
 }finally{c.dispose()}
})

test('rear disconnect restores the current world step even on recovery',()=>{
 const car={motor:{disconnect:0},lsd:true,substeps:1,sim:{world:{timestep:1/120}}}
 const calls=[]
 car.integrate=dt=>{
  assert.equal(dt,car.sim.world.timestep)
  calls.push(dt)
  if(calls.length===1)car.sim={world:{timestep:1/120}}
 }
 Rigid.prototype.step.call(car,1/120,{slide:1})
 Rigid.prototype.step.call(car,1/120,{brake:1})
 assert.deepEqual(calls,[1/240,1/240,1/120])
 assert.equal(car.sim.world.timestep,1/120)
})
