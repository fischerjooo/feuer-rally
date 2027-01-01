import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,MeshLambertMaterial} from 'three'
import {road,rut} from './stage.js'
import {meadow,bankPoint,cover} from './meadow.js'

const at=(p,d)=>[p.x+d*Math.cos(p.a),p.h+rut(p,d)+p.bank*d,-p.y+d*Math.sin(p.a)]
test('verge stays dormant below tier eight and recycles one bounded mesh across cuts',()=>{
 const scene=new Scene(),draw=meadow(scene,new MeshLambertMaterial(),at,false)
 draw(30,1/60,false)
 assert.equal(scene.children.length,0)
 function settle(s){for(let i=0;i<50;i++)draw(s,1/60,true)}
 settle(80)
 const mesh=scene.children[0],p=mesh.geometry.attributes.position
 assert.equal(p.count,5184)
 const reference=p.array.slice(),version=p.version
 settle(80)
 assert.equal(p.version,version)
 for(const s of [0,road.length-1,200,158,109,80]){
   draw(s,1/60,true)
   assert.ok(p.array.every(Number.isFinite))
 }
 assert.equal(scene.children.length,1)
 // Unused rows can have different origins but no visible area.
 for(let i=0;i<p.array.length;i+=9){
  if(reference[i]!==reference[i+3])assert.deepEqual(p.array.subarray(i,i+9),reference.subarray(i,i+9))
  else assert.equal(p.array[i],p.array[i+3])
 }
 for(let i=0;i<18;i++)draw(80,1/60,false)
 assert.equal(mesh.visible,false)
})
test('both sides use the real shoulder triangle plane on grades and bends',()=>{
 for(let i=0;i+2<road.length;i+=24)for(const side of [-1,1]){
  const inner=j=>at(road[j],side*(road[j].width+1.4+.52*Math.sin(j*.73)))
  const outer=j=>at(road[j],side*(road[j].width+3))
  for(const [u,v,corner] of [[.2,.3,inner(i)],[.7,.8,outer(i+2)]]){
   const point=bankPoint(at,i,side,u,v)
   point.forEach((x,k)=>assert.ok(Math.abs(x-(.5*corner[k]+.2*outer(i)[k]+.3*inner(i+2)[k]))<1e-9))
  }
 }
})

test('bank drainage and grade affect established cover without a continuous planted strip',()=>{
 const p={h:40,s:64,bank:.05}
 const low=cover(p,p,-1),high=cover(p,p,1)
 assert.ok(low.moisture>high.moisture)
 assert.ok(low.moisture>cover(p,{...p,h:40.18},-1).moisture)
 let bare=0,rich=0
 for(let i=0;i<road.length-2;i+=2)for(const side of [-1,1]){
  const {vigor}=cover(road[i],road[i+2],side)
  assert.ok(vigor>=0&&vigor<=1.25)
  if(vigor<.16)bare++
  if(vigor>1)rich++
 }
 assert.ok(bare>road.length*.05&&rich>road.length*.1)
})

test('dry seed tips do not wrap normalized colour channels',()=>{
 const scene=new Scene(),draw=meadow(scene,new MeshLambertMaterial(),at,false)
 for(let s=40;s<road.length;s+=60){
  draw(s,.1,true)
  const color=scene.children[0].geometry.attributes.color
  for(let i=17;i<color.count;i+=18){
   const g=color.getY(i)
   if(g>.54)assert.ok(color.getX(i)>=g)
  }
 }
})
