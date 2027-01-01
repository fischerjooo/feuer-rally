import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'

// Each process selects its chassis once, as a page load does.
test('Five AWD cars retain distinct mass, drivetrain and contact tuning after recovery',()=>{
  const profiles=[
    ['awd',1120,0,0,2.55],['compact',1020,-.22,.195,2.445],['coupe',1220,-.235,-.22,2.225],
    ['sedan',1250,.285,-.045,2.635],['cross',1270,.18,-.07,2.595]
  ]
  const results=profiles.map(([id,mass,tail,cg,span])=>{
    const raw=execFileSync(process.execPath,['--input-type=module','-e',`
      import assert from 'node:assert/strict'
      import {ready} from './rigid.js'
      import {createCar} from './car.js'
      import {spec,torque} from './motor.js'
      import {packs} from './diff.js'
      import {spring,potential} from './spring.js'
      import {brush,inertia} from './tyre.js'
      import {geometry} from './rack.js'
      await ready
      const car=createCar()
      try {
        car.reset(25)
        assert.ok(car.recover())
        const {body,shape,world}=car.sim
        const [lf,lr,rf,rr]=car.wheels
        const span=lf.forward-lr.forward
        assert.equal(span,rf.forward-rr.forward)
        assert.equal(lf.forward,1.16)
        // Both front wheel normals must intersect on the physical rear axle.
        for(const steer of [-.45,.45])for(const w of [lf,rf]){
          const sample={forward:w.forward,side:w.side}
          geometry(steer,sample)
          assert.ok(Math.abs(w.side+span/Math.tan(sample.delta)-span/Math.tan(steer))<1e-8)
        }
        // A teleported body's collider otherwise retains the old pose until step.
        world.propagateModifiedBodyPositionsToColliders()
        assert.ok(!world.intersectionWithShape(shape.translation(),shape.rotation(),shape.shape,undefined,undefined,shape))
        const h=.000001
        assert.ok(Math.abs((potential(.09+h)-potential(.09-h))/(2*h)-spring(.09))<.001)
        for(let i=0;i<240;i++)car.step(1/120,{gas:1})
        assert.ok(car.u>3 && car.impacts===0 && car.penalty===5)
        assert.ok(car.diff.out.every(t=>t>0))
        assert.ok(Math.abs(car.diff.out.reduce((s,t)=>s+t,0)-4*car.motor.drive)<1e-7)
        console.log(JSON.stringify({
          span,mass:body.mass(), cg:body.localCom().z, tail:shape.translationWrtParent().z*2,
          yaw:body.principalInertia().y, spring:spring(.1), torque:torque(3900),
          first:spec.gears[1]*spec.final, preload:packs[0][0], inertia,
          grip:brush(28,10,.4,2600,.8).fy, launch:car.u.toFixed(2)
        }))
      }finally{car.dispose()}
    `],{env:{...process.env,CAR:id},encoding:'utf8'})
    const r=JSON.parse(raw)
    assert.ok(Math.abs(r.span-span)<1e-9,id)
    assert.ok(Math.abs(r.mass-mass)<.001 && Math.abs(r.cg-cg)<1e-6 && Math.abs(r.tail-tail)<1e-6,id)
    return r
  })
  for(const key of Object.keys(results[0]))
    assert.equal(new Set(results.map(r=>r[key])).size,profiles.length,key)
})
