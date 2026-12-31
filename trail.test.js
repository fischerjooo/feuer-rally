import assert from 'node:assert/strict'
import test from 'node:test'
import {Trail} from './particles.js'
function sample(change={},wet=0,quality='balanced'){
 const t=new Trail(quality,wet)
 const w={load:3400,hit:{normal:{x:0,y:1,z:0}},contact:{x:1,y:0,z:2},roadSpeed:15,omega:40,crossSpeed:0,gravel:true,loose:.8,...change}
 for(let i=0;i<120;i++)t.step({a:0,wheels:[w]},1/120)
 return t
}
test('source requires loaded contact, material and relative motion',()=>{
 for(const w of [{load:0},{hit:null},{contact:null},{roadSpeed:0,omega:0},{gravel:false}])assert.equal(sample(w).cursor,0)
 assert.ok(sample({roadSpeed:0}).count.dust>0)
 assert.ok(sample({omega:0,gravel:false}).count.mark>0)
 assert.ok(sample({crossSpeed:7}).count.chip>sample().count.chip)
 assert.ok(sample().count.dust>sample({},.6).count.dust)
 assert.equal(sample({},1).count.dust,0)
 assert.ok(sample().count.dust>sample({load:200}).count.dust)
})
test('finite impact bursts and expiry across presets',()=>{
 for(const quality of ['low','balanced','detail']){
  const t=sample({},0,quality),capacity=t.pool.length
  t.impact({x:1,y:1,z:1},54000)
  assert.ok(t.count.debris>0&&t.count.debris<=12)
  for(let i=0;i<240;i++)t.step({wheels:[]},1/120)
  assert.ok(t.pool.every(p=>!p.life))
  t.reset();assert.equal(t.cursor,0);assert.equal(capacity,t.pool.length)
 }
})
test('both skid axes tangent to a banked descent',()=>{
 const n={x:.16,y:.97,z:-.17},t=sample({hit:{normal:n},gravel:false,omega:0,crossSpeed:2})
 const p=t.pool.find(p=>p.kind==='mark')
 assert.ok(Math.abs(n.x*Math.sin(p.a)+n.y*p.slope-n.z*Math.cos(p.a))<1e-8)
 assert.ok(Math.abs(n.x*Math.cos(p.a)+n.y*p.bank+n.z*Math.sin(p.a))<1e-8)
})
test('spray requires moving wetted support and replaces dust within the same budget',()=>{
 const wet=sample({film:.8},0,'low')
 assert.ok(wet.count.spray>0)
 assert.equal(wet.count.dust,0)
 assert.equal(wet.pool.length,31)
 for(const w of [{roadSpeed:0},{load:0},{hit:null},{film:0}])
   assert.ok(!sample({film:.8,...w}).count.spray)
})
