import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {grounding as base} from './ground51.js'
import {grounding} from './packed52.js'
test('packed contact geometry and opacity match loaded, suspended and hidden wheels',()=>{
 const a=base(new T.Group()),b=grounding(new T.Group()),car=new T.Object3D()
 const g=b.mesh.geometry,{position,color,baseAlpha}=g.attributes
 const data=baseAlpha.data.array
 assert.equal(data.byteLength,240)
 for(let k=0;k<128;k++){
 const inside=k%9===0
 car.position.set(5*k,2,-k*20)
 car.rotation.set(.14*Math.sin(k),k*.22,-.15)
 const wheels=a.points.map((p,i)=>{
 p.set(i<2?-.8:.8,.1*Math.sin(k+i),i%2?1.39:-1.16);b.points[i].copy(p)
 return {load:k&(1<<i)?(i+1)*800:0,delta:i%2?0:Math.sin(k)*.6,hit:{normal:new T.Vector3(.15,.98,.11)}}
 })
 for(const o of [a,b])o.update(car,wheels,inside)
 assert.equal(a.mesh.visible,b.mesh.visible)
 assert.equal(baseAlpha.data.array,data)
 if(!a.mesh.visible)continue
 assert.equal(g.instanceCount*72,a.mesh.geometry.drawRange.count)
 for(let i=0;i<g.instanceCount;i++)for(let j=0;j<17;j++){
 const off=12*i,ref=a.mesh.geometry.attributes,t=17*i+j
 assert.ok(Math.abs(color.getW(j)*data[off+3]-ref.color.getW(t))<1e-6)
 for(let d=0;d<3;d++){
 const x=data[off+d]+position.getX(j)*data[off+4+d]+position.getZ(j)*data[off+8+d]
 assert.ok(Math.abs(x-ref.position.array[t*3+d])<.0005)
 }
 }
 }
})
import {compatible} from './packed52.js'
test('use the original receiver if either shader insertion point disappears',()=>{
 assert.ok(compatible())
 for(const chunk of ['color_vertex','begin_vertex'])
  assert.ok(!compatible(T.ShaderLib.basic.vertexShader.replace(chunk,'removed')))
})
