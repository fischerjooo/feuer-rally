import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Coordinates shared with the two front pillars, in chassis metres.
import {carId} from './catalogue.js'
// Common lower bulkhead. Vary rake, cowl depth and overhead clearance.
// Wipers and glazing share the same anchors.
export const [sill,header]={
 awd:[[.72,.898,-.71],[.613,1.445,-.191]],
 compact:[[.72,.9,-.816],[.595,1.432,-.144]],
 coupe:[[.72,.917,-.652],[.568,1.391,-.105]],
 sedan:[[.72,.88,-.792],[.584,1.411,.043]],
 cross:[[.72,.918,-.717],[.607,1.431,-.079]]
}[carId]
const dy=header[1]-sill[1],dz=header[2]-sill[2]
export const height=Math.hypot(dy,dz)
export const widthAt=y=>sill[0]+(header[0]-sill[0])*y/height
const px=-.47,py=.028,reach=.716,park=.038,limit=1.67
export function swept(x,y,a,b){
 const u=x-px,v=y-py,r=u*u+v*v
 if(r<.092**2||r>reach**2)return false
 const angle=Math.atan2(v,u)
 return angle>=Math.min(a,b)-.012 && angle<=Math.max(a,b)+.012
}

// Fixed-rate cosmetic simulation, independent of render cadence. Park
// between passes and shorten the dwell as forward airflow increases.
export function beads(count){
 let seed=96,cursor=0,credit=0,phase=0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const drops=Array.from({length:count},()=>({size:0}))
 function add(){
  const d=drops[cursor++%count]
  d.y=.055+rand()*(height-.11)
  d.x=(2*rand()-1)*(widthAt(d.y)-.05)
  d.size=.004+.012*rand()**2
  d.age=0
 }
 for(let i=0;i<count*.53;i++)add()
 const state={drops,angle:park,step(speed){
  const air=Math.max(0,Math.min(1,speed/32))
  const old=state.angle
  phase+=1/30
  if(phase>=1.05+1.9*(1-air))phase=0
  state.angle=park+(limit-park)*(.5-.5*Math.cos(2*Math.PI*Math.min(1,phase)))
  credit+=count*(.19+.38*air)/30
  while(credit>=1){add();credit--}
  for(const d of drops)if(d.size){
   d.age+=1/30
   const flow=(d.size/.016)**2/30
   d.y+=flow*(.24*air*air-.046)
   d.x+=flow*.068*air*d.x
   if(d.age>3.8||d.y<.04||d.y>height-.05||Math.abs(d.x)>widthAt(d.y)-.04||
      swept(d.x,d.y,old,state.angle))d.size=0
  }
 }}
 return state
}

export function windshield(car,lean){
 const pane=new T.Group()
 pane.position.set(0,sill[1],sill[2])
 pane.rotation.x=Math.atan2(dz,dy)
 car.add(pane)
 const part=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
 const blade=new T.Mesh(mergeGeometries([
  part(.404,0,0,.624,.009,.009),
  part(.19,.008,-.012,.38,.009,.009),
  part(.38,.004,-.006,.046,.02,.018),
  part(0,0,-.01,.032,.032,.024)
 ]),new T.MeshBasicMaterial({color:0x182028}))
 blade.position.set(px,py,-.006)
 pane.add(blade)
 // Small highlight and a dark meniscus. Only droplets shade pixels.
 const tile=document.createElement('canvas')
 tile.width=tile.height=32
 const ctx=tile.getContext('2d')
 const g=ctx.createRadialGradient(16,15,1,16,16,15)
 g.addColorStop(0,'#accde32a');g.addColorStop(.58,'#aacfea44')
 g.addColorStop(.8,'#1a354e99');g.addColorStop(1,'#102a4200')
 ctx.fillStyle=g;ctx.fillRect(0,0,32,32)
 ctx.fillStyle='#f5ffffdc';ctx.beginPath();ctx.ellipse(12,9,5,2.6,-.5,0,Math.PI*2);ctx.fill()
 const map=new T.CanvasTexture(tile)
 map.colorSpace=T.SRGBColorSpace
 const cap=lean?176:320
 const spray=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),cap)
 spray.frustumCulled=false
 pane.add(spray)
 const matrix=new T.Matrix4()
 let state,owner,tick
 return (r,view)=>{
  pane.visible=view===1
  if(!pane.visible)return
  const now=Math.floor(r.time*30)
  if(owner!==r||now<tick||now-tick>120){
   owner=r;state=beads(cap);tick=now
  }else if(now===tick)return
  while(tick<now){state.step(r.u);tick++}
  blade.rotation.z=state.angle
  let n=0
  for(const d of state.drops)if(d.size){
   const size=d.size*Math.min(1,(d.age+.033)*6)
   matrix.makeScale(size,size*(1.15+.7*Math.min(1,Math.abs(r.u)/32)),1)
   matrix.setPosition(d.x,d.y,0)
   spray.setMatrixAt(n++,matrix)
  }
  spray.count=n
  spray.instanceMatrix.needsUpdate=true
 }
}
