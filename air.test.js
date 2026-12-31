import test from 'node:test'
import assert from 'node:assert/strict'
globalThis.location={search:'?stage=falke&weather=wet'}
const {ready}=await import('./rigid.js')
const {createCar}=await import('./car.js')
const {policy}=await import('./driver.js')
await ready

test('Air drag acts once at the chassis in both directions without wheel contact',()=>{
 const car=createCar()
 try{
  for(const speed of [20,-20,40,0]){
   car.reset(100,0,0,speed)
   const body=car.sim.body,p=body.translation()
   body.setTranslation({...p,y:p.y+4},true)
   const mass=body.mass()
   car.step(1/120,{})
   assert.ok(car.wheels.every(w=>!w.load&&!w.brake))
   assert.ok(Math.abs(car.u-(speed-.84*speed*Math.abs(speed)/mass/120))<1e-5)
   assert.ok(Math.abs(car.w)<1e-6)
  }
 }finally{car.dispose()}
})

test('Released rear wheels regain rolling grip under coast torque on the descent',()=>{
 const car=createCar()
 try{
  for(const wet of [true,false]){
   car.rain=wet
   car.reset(3451,0,0,23)
   for(let tick=0;tick<300&&car.s<3490;tick++){
    car.step(1/120,{turn:policy(car).turn,brake:+(tick>=58&&tick<150)})
    for(const w of car.wheels){
     if(tick===149)assert.ok(w.ratio<-.95)
     if(tick>=150){
      assert.equal(w.service,0)
      assert.ok(Math.hypot(w.fx,w.fy)<=w.limit+1e-5)
     }
    }
   }
   assert.ok(car.s>=3490&&car.u>10&&!car.impacts)
   assert.ok(car.wheels.every(w=>w.load>0&&Math.abs(w.ratio)<.15&&Math.abs(w.k)<.15))
  }
 }finally{car.dispose()}
})
