import {test} from 'node:test'
import assert from 'node:assert/strict'
import {graphics} from './resolution.js'

function scenario(graphics,hz){
  const g=graphics({coarse:true,dpr:2})
  function drive(n,rate){
    let b=g.observe(0)
    for(let i=0;i<n;i++)b=g.observe(1/rate(b.scale))
    return b.scale
  }
  const before=drive(180,()=>30)
  for(let i=0;i<=25;i++)g.idle(i*1000/hz)
  const recovered=drive(hz*30,()=>hz)
  drive(300,s=>s>.6?30:60) // Allow descent from the top of the ladder before measuring stability.
  let count=0
  drive(1500,s=>{if(s===.6)count++;return s>.6?30:60})
  const expensive=count/1500
  const restored=drive(3600,()=>60)
  g.idle()
  const hiddenReset=drive(300,()=>30)
  return [before,recovered,expensive,restored,hiddenReset]
}
for(const hz of [30,50,60])test('unloaded cadence '+hz+' Hz vs shader pressure',()=>{
  const [before,high,limited,restored,reset]=scenario(graphics,hz)
  assert.deepEqual([before,high,restored,reset],[.48,1.2,1.2,.48])
  if(hz===60)assert.ok(limited>.8, String(limited))
})
test('short, irregular or interrupted idle samples cannot grant a lower target',()=>{
  const g=graphics({coarse:true})
  for(let i=0;i<48;i++)g.idle(i*33+(i%2)*4)
  for(let i=0;i<180;i++)g.observe(1/30)
  assert.equal(g.observe(0).scale,.48)
})
test('partial idle histories cannot span a driving session or visibility change',()=>{
  const g=graphics({coarse:true})
  for(let i=0;i<22;i++)g.idle(i*1000/30)
  g.observe(1/30)
  for(let i=23;i<35;i++)g.idle(i*1000/30)
  for(let i=0;i<120;i++)g.observe(1/30)
  assert.equal(g.observe(0).scale,.48)
  g.idle()
  for(let i=0;i<30;i++)g.idle(i*1000/30)
  for(let i=0;i<240;i++)g.observe(1/30)
  assert.ok(g.observe(0).scale>.48)
})

test('fresh stages respect preset bounds and reject a stale ceiling',()=>{
  for(const [preset,min,max] of [['mobile',.48,.72],['low',.48,.72],['balanced',.60,1],['detail',.60,1.2]]){
    const g=graphics({preset,dpr:2})
    for(let i=0;i<30;i++)g.idle(i*1000/30)
    const drive=(n,hz)=>{for(let i=0;i<n;i++)g.observe(1/hz);return g.observe(0).scale}
    assert.equal(drive(900,30),max)
    drive(10,60)
    assert.equal(drive(600,30),min)
    assert.equal(drive(3600,60),max)
  }
})
