import test from 'node:test'
import assert from 'node:assert/strict'
globalThis.location={search:'?stage=falke&weather=wet'}
const {ready}=await import('./rigid.js')
const {createCar}=await import('./car.js')
const {pace,road}=await import('./stage.js')
const {policy}=await import('./driver.js')
await ready

test('Wet downhill release precedes turn-in and restores wheel rotation without automatic braking',()=>{
 const car=createCar()
 try {
  assert.ok(road[3491].h-road[3490].h<-.07)
  for(const release of [false,true]){
   car.reset(3451,0,0,23)
   assert.equal(car.pedalTime,0)
   let call,cue,entry
   for(let tick=0;tick<400&&!entry;tick++){
    const brake=+(tick>=58&&(!release||cue===undefined||tick<cue+24))
    car.step(1/120,{brake,gas:0,turn:policy(car).turn})
    assert.equal(car.brakeTime,0)
    if(!brake)assert.equal(car.pedalTime,0)
    call=pace(car.s,car.u,call,{brake,held:car.pedalTime,ax:car.ax,time:car.time})
    if(call.action==='EASE'&&cue===undefined){
     assert.ok(car.pedalTime>=.09&&car.s<3480)
     cue=tick
    }
    if(car.s>=3490)entry=tick
   }
   assert.ok(entry>cue+24)
   for(const w of car.wheels){
    assert.ok(w.load>0&&w.film>0)
    assert.ok(release?Math.abs(w.k)<.6:w.k<-.95)
   }
  }
 } finally { car.dispose() }
})
test('Short analog pedal press and reversing never accumulate forward release time',()=>{
 const car=createCar()
 try {
  car.reset(3478,0,0,16)
  for(let i=0;i<8;i++)car.step(1/120,{brake:.4})
  assert.ok(car.pedalTime>0&&car.pedalTime<.09)
  assert.notEqual(pace(car.s,car.u,null,{brake:.4,held:car.pedalTime,ax:-4}).action,'EASE')
  car.step(1/120,{brake:0})
  assert.equal(car.pedalTime,0)
  car.reset(100,0,0,0)
  for(let i=0;i<90;i++)car.step(1/120,{brake:1})
  assert.ok(car.motor.reverse)
  assert.equal(car.pedalTime,0)
 } finally { car.dispose() }
})
