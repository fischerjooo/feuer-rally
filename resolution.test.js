import test from 'node:test'
import assert from 'node:assert/strict'
import {graphics,ratio} from './resolution.js'

function run(g,n,dt){
  let b
  for(let i=0;i<n;i++)b=g.observe(typeof dt==='function'?dt(i):dt)
  return b
}
test('device estimates are provisional and independent of previous runs',()=>{
  for(const hints of [{cores:4},{memory:2},{coarse:true}]){
    const g=graphics({...hints,dpr:2})
    assert.equal(g.observe(0).scale,.72)
    assert.equal(run(g,1200,1/60).scale,1.3)
    assert.equal(graphics(hints).observe(0).scale,.72)
  }
  assert.equal(graphics().observe(0).scale,.92)
})
test('transient frame misses, pauses and unstable headroom do not resize',()=>{
  const g=graphics({preset:'low'})
  assert.equal(run(g,8,.12).scale,.72)
  assert.equal(g.observe(.5).scale,.72)
  g.observe(0)
  assert.equal(run(g,240,i=>i%60===12?.5:1/60).scale,.72)
  run(g,15,1/30)
  g.observe(0)
  assert.equal(run(g,15,1/30).scale,.72)
  assert.equal(run(g,300,1/56).scale,.72)
  assert.equal(run(g,60,.5).scale,.48)
})
test('automatic and explicit modes reduce effects and recover after sustained pressure',()=>{
  for(const [preset,min,max] of [[undefined,.48,1.3],['low',.48,.72],['mobile',.48,.72],['balanced',.6,1],['detail',.6,1.2]]){
    const g=graphics({preset,coarse:true,dpr:2})
    const initial=g.observe(0)
    assert.equal(run(g,29,1/30),initial)
    const first=g.observe(1/30)
    assert.equal(first.level,initial.level-1)
    assert.equal(run(g,20,1/30),first)
    const bottom=run(g,600,i=>i%2?1/30:1/60)
    assert.equal(bottom.scale,min)
    assert.equal(run(g,170,1/60),bottom)
    const previous=run(g,1800,i=>i%2?1/60:1/90)
    assert.ok(previous.scale>=Math.min(max,1.2))
    const top=run(g,1100,i=>i%2?1/60:1/90)
    assert.equal(top.scale,max)
    assert.ok(top.detail>bottom.detail&&top.particles>bottom.particles)
    assert.equal(run(g,2000,1/120),top)
  }
})
test('failed quality probes back off and never lock out recovery',()=>{
  const g=graphics({coarse:true})
  let b=g.observe(0),changes=0
  for(let i=0;i<3600;i++){
    const next=g.observe(b.level>2?1/30:1/60)
    if(next!==b)changes++
    b=next
  }
  assert.ok(changes>=4&&changes<=12)
  assert.equal(run(g,5000,1/60).scale,1)
})
test('viewport, rotation and high density respect the pixel cap',()=>{
  for(const [w,h] of [[390,844],[844,390],[1280,720],[3840,2160]]){
    for(const k of [.48,.6,.72,.92,1,1.2,1.3]){
      const r=ratio(w,h,k)
      assert.ok(Math.floor(r*w)*Math.floor(r*h)<=950000)
      assert.equal(r,ratio(h,w,k))
      assert.ok(r<=k)
    }
  }
})

test('severe pressure responds within ten 100 ms samples, cooldown limits buffer churn',()=>{
  const g=graphics({preset:'low'})
  assert.equal(g.capacity,31)
  assert.equal(run(g,9,.1).scale,.72)
  assert.equal(g.observe(.1).scale,.6)
  assert.equal(run(g,10,.1).scale,.6)
  assert.equal(run(g,6,.1).scale,.48)
})

test('adaptive trail density leaves fixed-step chassis and wheels unchanged',async()=>{
  const {ready}=await import('./rigid.js')
  const {createCar}=await import('./car.js')
  const {Trail}=await import('./particles.js')
  await ready
  function trace(adaptive){
    const c=createCar(),g=graphics({coarse:true,dpr:2}),out=[]
    try{
      c.reset(25,0,0,16)
      if(adaptive)c.effects=new Trail('low',0,g.capacity)
      for(let i=0;i<600;i++){
        if(adaptive&&i%2===0)c.effects.scale=g.observe(i<100?.1:1/60).particles
        c.step(1/120,{turn:i<100?.12:-.07,gas:i<180?.42:0,brake:i>=180?.75:0})
        if(i%12===0)out.push([c.s,c.u,c.a,c.impacts,...c.wheels.flatMap(w=>[w.omega,w.load])])
      }
      return out
    }finally{c.dispose()}
  }
  assert.deepEqual(trace(true),trace(false))
})

test('Auto probes distant detail after a longer stable window and backs out without growing the effect pool',()=>{
 for(const hz of [30,50,60]){
  const g=graphics({coarse:true,dpr:2})
  for(let i=0;i<=25;i++)g.idle(i*1000/hz)
  let b=g.observe(0)
  for(let i=0;b.level<6&&i<25*hz;i++)b=g.observe(1/hz)
  assert.equal(b.scale,1.2)
  assert.equal(run(g,5*hz,1/hz),b)
  const high=run(g,hz,1/hz)
  assert.deepEqual(high,{level:7,scale:1.3,detail:198,particles:b.particles})
  assert.equal(g.capacity,76)
  assert.equal(g.observe(.25),high)
  assert.equal(run(g,Math.ceil(hz*1.28),1.4/hz),b)
  assert.equal(run(g,4*hz,1/hz),b)
  assert.equal(run(g,20*hz,1/hz).scale,high.scale)
 }
})
test('Auto respects density thresholds and the global framebuffer ceiling',()=>{
 for(const [dpr,max] of [[1,1],[1.19,1],[1.2,1.2],[1.29,1.2],[1.3,1.3],[3,1.3]]){
  const b=run(graphics({dpr}),2400,1/60)
  assert.equal(b.scale,max)
  for(const [w,h] of [[844,390],[1920,1080],[960,640]]){
   const r=ratio(w,h,b.scale)
   assert.ok(r<=dpr&&Math.floor(w*r)*Math.floor(h*r)<=950000)
  }
 }
})

test('severe pressure at level seven sheds two rungs and a single stall cannot trigger it',()=>{
 const g=graphics({coarse:true,dpr:2})
 const top=run(g,1400,1/60)
 assert.equal(top.level,7)
 assert.equal(g.observe(.4),top)
 assert.equal(run(g,120,1/60),top)
 assert.equal(run(g,36,1/30).level,5)
 assert.equal(run(g,1000,1/60),top)
})

test('Auto adds roadside cover only after sustained headroom, without resizing',()=>{
 for(const hz of [30,50,60]){
  const g=graphics({dpr:2,coarse:true})
  for(let i=0;i<=25;i++)g.idle(i*1000/hz)
  let b=g.observe(0)
  for(let i=0;i<30*hz&&b.level<7;i++)b=g.observe(1/hz)
  assert.equal(b.level,7)
  assert.equal(run(g,8*hz,1/hz),b)
  const cover=run(g,2*hz,1/hz)
  assert.deepEqual(cover,{...b,level:8})
  assert.equal(g.observe(.25),cover)
  assert.equal(run(g,hz*1.5,1.3/hz),b)
  assert.equal(run(g,10*hz,1/hz),b)
  assert.equal(run(g,6*hz,1/hz),cover)
  assert.equal(run(g,Math.ceil(.65*hz),2/hz).level,5)
 }
})

test('Menu measures the same ladder faster and hands it to driving without resetting quality',()=>{
 const g=graphics({coarse:true,dpr:2})
 const race=graphics({coarse:true,dpr:2})
 for(let i=0;i<660;i++){g.observe(1/60,true);race.observe(1/60)}
 assert.equal(g.observe(0).level,8)
 assert.ok(race.observe(0).level<8)
 for(let i=0;i<36;i++)g.observe(1/30,true)
 assert.ok(g.observe(0).level<=5)
 for(let i=0;i<1800;i++)g.observe(1/60)
 assert.equal(g.observe(0).level,8)
})
test('Cached Auto quality obeys new display bounds, manual presets and sustained pressure',()=>{
 for(const hz of [30,50,60]){
  const g=graphics({coarse:true,dpr:2,seed:7})
  assert.equal(g.observe(0).level,7)
  for(let i=0;i<=31;i++)g.idle(i*1000/hz)
  for(let i=0;i<hz*6;i++)g.observe(1/hz,true)
  assert.equal(g.verified(),true)
  assert.equal(g.observe(0).level,8)
  for(let i=0;i<140;i++)g.observe(1/15,true)
  assert.equal(g.observe(0).level,0)
 }
 assert.equal(graphics({seed:8,dpr:1}).observe(0).level,5)
 assert.equal(graphics({seed:8,preset:'low'}).observe(0).level,2)
})
