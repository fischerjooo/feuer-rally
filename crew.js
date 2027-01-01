import {lamp} from './sequential.js'
import * as T from 'three'
const V=T.Vector3
// Push-pull steering: follow the rim then slip the glove within its own half.
export function pose(side,angle){
 const a=.28+side*.95*Math.tanh(angle/.95)
 const wrist=new V(side*.18*Math.cos(a),.18*Math.sin(a),.024)
   .applyAxisAngle(new V(1,0,0),-.278).add(new V(-.365,.872,-.231))
 const shoulder=new V(-.365+side*.192,.982,.419)
 const axis=wrist.clone().sub(shoulder),d=axis.length()
 axis.normalize()
 const pole=new V(side*.47,-1,0)
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const upper=.335,lower=.37,x=(upper**2-lower**2+d*d)/(2*d)
 const elbow=shoulder.clone().addScaledVector(axis,x).addScaledVector(pole,Math.sqrt(Math.max(0,upper**2-x*x)))
 return {shoulder,elbow,wrist}
}
export function crew(car,wheel){
 const arms=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshLambertMaterial(),14)
 arms.frustumCulled=false
 car.add(arms)
 const node=new T.Object3D(),up=new V(0,1,0)
 const canvas=document.createElement('canvas')
 canvas.width=184;canvas.height=80
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const display=new T.Mesh(new T.PlaneGeometry(.235*184/256*.61,.073*.61),new T.MeshBasicMaterial({map}))
 display.position.set(-.21870,1.11555,-.25875);display.rotation.x=-.22
 car.add(display)
 car.userData.instrument=display
 let last='',prev=Infinity,i
 function link(a,b,width,color){
   node.position.lerpVectors(a,b,.5)
   node.scale.set(width,a.distanceTo(b)*.58,width)
   node.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
   node.updateMatrix()
   arms.setMatrixAt(i,node.matrix)
   if(prev===Infinity)arms.setColorAt(i,new T.Color(color))
   i++
 }
 return (r,inside)=>{
  arms.visible=display.visible=inside
  if(inside){
  const angle=wheel.rotation.z
  if(prev!==angle){
   i=0
   for(const s of [-1,1]){
    const {shoulder,elbow,wrist}=pose(s,angle)
    const cuff=wrist.clone().lerp(elbow,.24)
    link(shoulder,elbow,.065,0x1d2938)
    link(elbow,cuff,.058,0x29394c)
    link(cuff,wrist,.046,0xed4825)
    link(cuff,cuff.clone().lerp(wrist,.2),.049,0xf9e4c2)
    link(wrist.clone().lerp(elbow,.13),wrist.clone().add(new V(0,.046,-.014)),.048,0x182432)
    link(wrist,wrist.clone().add(new V(-s*.048,.006,-.022)),.023,0xf15b31)
    link(wrist.clone().add(new V(0,.005,.043)),wrist.clone().add(new V(0,.03,.034)),.012,0xffcc88)
   }
   arms.instanceMatrix.needsUpdate=true
   prev=angle
  }
  }
  const gear=r.motor?.reverse?'R':r.gear,speed=Math.round(Math.abs(r.u)*3.6)
  const rpm=r.motor?.rpm||0
  const signal=lamp(r),upshift=signal==='up'
  const lit=Math.round(16*rpm/7450),key=[gear,speed,lit,signal].join('/')
  if(key===last)return
  last=key
  ctx.fillStyle='#07131c';ctx.fillRect(0,0,184,80)
  for(let k=0;k<16;k++){
    ctx.fillStyle=k>=lit?'#283645':k>12?'#ff5132':k>9?'#ffd343':'#57eaae'
    ctx.fillRect(8+k*7,4,6,12)
  }
  if(upshift){
    ctx.fillStyle='#ff632a';ctx.fillRect(125,0,59,80)
    ctx.fillStyle='#100e12'
    for(let j=0;j<4;j++)ctx.fillRect(150-j*5,2+j*5,10+j*10,5)
  }else if(signal==='cut'){
    ctx.fillStyle='#fff';ctx.fillRect(125,0,59,80)
  }
  ctx.font='bold 64px monospace';ctx.fillStyle=signal?'#100e12':'#ffb33c';ctx.fillText(gear,135,72)
  ctx.fillStyle='#f6ffff';ctx.fillText(String(speed).padStart(3),6,71)
  if(!signal){ctx.font='bold 22px monospace';ctx.fillText('KM/H',127,18)}
  map.needsUpdate=true
 }
}
