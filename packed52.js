import * as T from 'three'
export function compatible(source=T.ShaderLib.basic.vertexShader){
 return ['#include <color_vertex>','#include <begin_vertex>'].every(key=>source.includes(key))
}
// One transparent batch. Local hub estimates come from the current suspension ray.
export function grounding(world){
 const geometry=new T.InstancedBufferGeometry(), index=[]
 const pos=new T.BufferAttribute(new Float32Array(17*3),3)
 const rgba=new T.BufferAttribute(new Float32Array(17*4),4)
 const dirs=[]
 for(let i=0;i<8;i++)dirs.push([Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)])
 {
  const o=0
  for(let i=0;i<8;i++){
   const a=o+1+i,b=o+1+(i+1)%8
   index.push(o,b,a,a,b,a+8,b,b+8,a+8)
  }
 }
 geometry.setIndex(index);geometry.setAttribute('position',pos);geometry.setAttribute('color',rgba)
 // Three packed vec4s per contact. One dynamic upload, no per-frame vertex rebuild.
 const data=new T.InstancedInterleavedBuffer(new Float32Array(60),12).setUsage(T.DynamicDrawUsage)
 for(const [i,name] of ['baseAlpha','axisU','axisV'].entries())
  geometry.setAttribute(name,new T.InterleavedBufferAttribute(data,4,i*4))
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 mesh.material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec4 baseAlpha,axisU,axisV;\n'+shader.vertexShader
   .replace('#include <color_vertex>','#include <color_vertex>\n vColor.a *= baseAlpha.w;')
   .replace('#include <begin_vertex>','vec3 transformed = baseAlpha.xyz + axisU.xyz * position.x + axisV.xyz * position.z;')
 }
 mesh.frustumCulled=false;mesh.renderOrder=-1;mesh.name='Contact shade';world.add(mesh)
 const points=Array.from({length:4},()=>new T.Vector3())
 const p=new T.Vector3(),side=new T.Vector3(),back=new T.Vector3(),n=new T.Vector3(),center=new T.Vector3()
 let count
 function put(v,a){pos.setXYZ(count,v.x,v.y,v.z);rgba.setXYZW(count++,.009,.006,.011,a)}
 count=0
 put(p,1)
 for(const k of [.51,1])for(const [a,b] of dirs)put(p.set(k*a,0,k*b),k===1?0:.79)
 function fan(x,width,length,alpha){
  const a=data.array,i=12*count++
  x.toArray(a,i);a[i+3]=alpha
  p.copy(side).multiplyScalar(width).toArray(a,i+4)
  p.copy(back).multiplyScalar(length).toArray(a,i+8)
 }
 return {mesh,points,update(car,wheels,inside){
  mesh.visible=false
  if(inside)return
  count=0;center.set(0,0,0)
  let weight=0,fade=1
  for(let i=0;i<4;i++){
   const w=wheels[i],x=points[i].applyQuaternion(car.quaternion).add(car.position)
   if(!(w.load>0&&w.hit?.normal))continue
   n.copy(w.hit.normal).normalize()
   if(n.y<.5)continue
   x.addScaledVector(n,.009)
   const load=Math.min(1,Math.sqrt(w.load/3000))
   fade=Math.min(fade,load*2)
   const a=w.delta||0
   side.set(Math.cos(a),0,Math.sin(a)).applyQuaternion(car.quaternion)
   back.crossVectors(side,n).normalize();side.crossVectors(n,back)
   fan(x,.335,.26+.22*load,.87*load)
   center.add(x);weight+=load
  }
  if(!count)return
  // Only project the broad underbody when all four corners support it.
  if(count===4){
   center.multiplyScalar(.25)
   side.subVectors(points[2],points[0]).add(points[3]).sub(points[1]).normalize()
   back.subVectors(points[1],points[0]).add(points[3]).sub(points[2]).normalize()
   n.crossVectors(back,side)
   if(n.y>.65)fan(center,1.42,2.66,.205*weight*fade)
  }
  geometry.instanceCount=count;data.needsUpdate=true;mesh.visible=true
 }}
}
