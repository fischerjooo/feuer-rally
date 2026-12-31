import test from 'node:test'
import assert from 'node:assert/strict'
import clips from './calls.js'
globalThis.location={search:'?stage=falke&weather=wet'}
const {caller,survey}=await import('./engine.js')
const {pace}=await import('./stage.js')
test('Falkengrat announces crest before blind right without delaying turn',()=>{
 for(const hz of [4,30,60,120])for(const speed of [15,26,32,38]){
  const poll=caller(),calls=[]
  let free=0
  for(let i=0;i/hz*speed<167;i++){
   const t=i/hz,s=3100+t*speed,c=poll(s,speed,t,free)
   if(!c)continue
   if(!calls.length)assert.equal(pace(s,speed).hazard,'CREST')
   assert.ok(t>=free)
   free=t+atob(clips[c.name]).length/16000+.09
   calls.push([c.name,(c.s-s)/speed])
  }
  assert.deepEqual(calls.slice(0,2).map(c=>c[0]),['crest','right two'])
  assert.ok(calls[1][1]>=3.5-1/hz-1e-8)
 }
})
test('busy channel yields to the bend and brake, slow approach retains short range',()=>{
 assert.ok(survey.some(c=>c.s===3251))
 const poll=caller()
 assert.equal(poll(3140,28,0,1),undefined)
 assert.equal(poll(3170,28,1,1).name,'right two')
 assert.equal(pace(3170,8).hazard,undefined)
 assert.equal(pace(3220,28).action,'BRAKE')
})
