import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {grounding} from './ground51.js'
test('contact coverage follows ray load, slope and camera',()=>{
 const group=new T.Group(),g=grounding(group),car=new T.Object3D()
 const wheels=g.points.map(()=>({hit:{normal:new T.Vector3(0,.8,.6)},load:3000,delta:.3}))
 function draw(inside=false){
 g.points.forEach((p,i)=>p.set(i<2?-.8:.8,0,i%2?1.39:-1.16))
 g.update(car,wheels,inside)
 return g.mesh.visible?g.mesh.geometry.drawRange.count/72:0
 }
 assert.equal(draw(),5)
 const {position,color}=g.mesh.geometry.attributes
 for(let i=0;i<17;i++)assert.ok(Math.abs(position.getY(i)*.8+(position.getZ(i)+1.16)*.6-.009)<1e-6)
 const a=color.getW(0)
 wheels[0].load=150;draw();assert.ok(color.getW(0)<a)
 wheels[0].load=0;assert.equal(draw(),3)
 wheels[1].hit=null;assert.equal(draw(),2)
 assert.equal(draw(true),0)
 wheels.forEach(w=>w.load=0);assert.equal(draw(),0)
 assert.equal(group.children.length,1)
})
