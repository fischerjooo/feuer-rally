import test from 'node:test'
import assert from 'node:assert/strict'
import {heat,tread,compound as c,gripAt} from './tread.js'
import {tyre} from './tyre.js'
import {flooded} from './weather.js'
test('constant slip work, analytic heat balance, cooling and contact loss',()=>{
 for(const hz of [120,240,480]){
  const t=tread()
  for(let i=0;i<hz*30;i++)heat(t,1/hz,12000,20,2750,0)
  const target=25+12000*.55/70*(1-Math.exp(-70*30/8100))
  assert.ok(Math.abs(t.temp-target)<1e-9)
  assert.ok(Math.abs(t.work*.55-t.lost-8100*(t.temp-25))<1e-6)
  const peak=t.temp
  heat(t,10,1e6,20,0,1)
  assert.equal(t.work>360000.001,false)
  assert.ok(t.temp<peak&&t.temp>25)
  heat(t,1,-1e5,0,2750,0)
  assert.ok(t.work<360000.001)
 }
})
test('independent lock, free roll and wet heat transfer on a constant speed drum',()=>{
 const wet=flooded({bank:0,gravel:false},25,.79,false,20,2750,0)
 for(const moisture of [null,wet]){
 const rows=[]
 for(const hz of [120,240,480]){
 const w={micro:true,relax:true,tread:tread(),omega:0,film:moisture?.film||0}
 const mu=1.08*(moisture?.scale??1)
 const forces=[]
 for(let i=0;i<hz*60;i++){
   tyre(w,1/hz,20,0,2750,mu,0,0,2500)
   if([1,15,60].includes((i+1)/hz))forces.push([w.tread.temp,-w.endFx])
 }
 assert.ok(forces[1][1]>forces[0][1]&&forces[2][1]<forces[1][1])
 assert.equal(w.omega,0)
 const free={micro:true,tread:tread(),omega:20/.375}
 for(let i=0;i<hz;i++)tyre(free,1/hz,20,0,2750,mu,0,0,0)
 assert.ok(free.tread.work<.01)
 rows.push(forces.flat())
 }
 assert.deepEqual(rows[0],rows[1]);assert.deepEqual(rows[0],rows[2])
 console.log('drum',!!moisture,rows[0])
 }
 assert.equal(gripAt(60),1)
 assert.equal(gripAt(25),.92)
 assert.equal(gripAt(150),.78)
})
test('returned strain offsets subsequent slip, unloaded wheels cool in airflow',()=>{
 const t=tread()
 for(let i=0;i<100;i++){
   heat(t,.01,-5000,12,2500,0)
   heat(t,.01,5000,12,2500,0)
 }
 assert.equal(t.work,0)
 assert.equal(t.temp,25)
 const w={micro:true,tread:t,omega:30}
 t.temp=75
 tyre(w,1/120,0,0,0,0,0,0,0,30)
 assert.ok(Math.abs(t.temp-(25+50*Math.exp(-66/120/8100)))<1e-10)
 assert.equal(t.work,0)
})
