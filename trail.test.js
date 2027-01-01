import assert from 'node:assert/strict'
import test from 'node:test'
import {Trail,trails} from './particles.js'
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
test('wet plume responds to film, speed, shear and load',()=>{
 const rate=w=>sample({film:.55,roadSpeed:24,omega:70,...w}).count.spray
 const rolling=rate({})
 for(const change of [{film:.12},{roadSpeed:9},{load:1000}])assert.ok(rate(change)<rolling)
 assert.ok(rate({omega:0})>rolling)
 assert.ok(rate({crossSpeed:8})>rolling)
})
test('spray fans outward, disperses and expires inside the fixed pool',()=>{
 const t=new Trail('low'),origin={x:0,y:0,z:0}
 for(let i=0;i<90;i++)t.spawn('spray',origin,0,4,1,i%2?1:-1)
 assert.equal(t.pool.length,31)
 assert.ok(t.pool.every(p=>p.side*p.dx>0&&Number.isFinite(p.dy)))
 for(let i=0;i<48;i++)t.step({wheels:[]},1/120)
 assert.ok(t.pool.some(p=>p.life&&p.fine>.7))
 assert.ok(t.pool.every(p=>p.fine>.1||!p.life))
 for(let i=0;i<48;i++)t.step({wheels:[]},1/120)
 assert.ok(t.pool.every(p=>!p.life))
 t.reset();assert.equal(t.count.spray,0)
})
test('stones follow signed tread and sideways shear at the contact',()=>{
 const chip=change=>{
  const t=sample({roadSpeed:0,omega:32,side:.8,loose:1,...change})
  return t.pool.find(p=>p.kind==='chip')
 }
 const spin=chip({}),lock=chip({roadSpeed:12,omega:0})
 assert.ok(spin.dz>0&&lock.dz<0)
 const left=chip({crossSpeed:-5}),right=chip({crossSpeed:5})
 assert.ok(right.dx>left.dx+4)
 assert.ok(right.dx>chip({side:-.8,crossSpeed:5}).dx)
 assert.equal(chip({film:.8}),undefined)
 assert.equal(chip({load:0}),undefined)
})
test('gravel scatter stays bounded and responds to support and loose depth',()=>{
 const run=(load,loose)=>sample({load,loose,roadSpeed:18,omega:0})
 const full=run(3400,1)
 assert.ok(full.count.chip>run(1300,1).count.chip)
 assert.ok(full.count.chip>run(3400,.12).count.chip)
 assert.ok(full.count.chip<=9&&full.count.dust<=12)
 assert.equal(full.pool.length,56)
})
test('stone texture coordinates revert on slot reuse without extra draws',()=>{
 const doc=globalThis.document,meshes=[],car={},cam={matrixWorld:{elements:[1,0,0,0,0,1,0]}}
 try{
  globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}
  const render=trails({add:m=>meshes.push(m)},'low',0,2)
  render(car,cam,false)
  const draw=kind=>{
   car.effects.spawn(kind,{x:0,y:0,z:0},0,1,1,1,.8)
   render(car,cam,false)
  }
  draw('chip')
  const g=meshes[0].geometry,uv=g.attributes.uv
  assert.equal(g.drawRange.count,12)
  assert.ok(uv.getX(4)>.3)
  const version=uv.version
  render(car,cam,false)
  assert.equal(uv.version,version)
  draw('spray')
  draw('dust')
  assert.equal(uv.getX(4),0)
  assert.equal(uv.getY(6),1)
  assert.equal(meshes.length,1)
 }finally{globalThis.document=doc}
})
test('four spinning tyres saturate without growing the mobile pool',()=>{
 const t=new Trail('low')
 const wheels=[-1,1,-1,1].map(side=>({side,load:4400,hit:{},contact:{x:side,y:0,z:0},roadSpeed:0,crossSpeed:0,omega:90,gravel:true,loose:1}))
 const pool=t.pool.slice()
 for(let i=0;i<600;i++)t.step({a:0,wheels},1/120)
 assert.ok(t.cursor>pool.length*5)
 assert.equal(t.pool.length,31)
 assert.ok(t.pool.every((p,i)=>p===pool[i]&&Number.isFinite(p.y)))
 for(let i=0;i<120;i++)t.step({wheels:[]},1/120)
 assert.ok(t.pool.every(p=>p.life===0))
})
