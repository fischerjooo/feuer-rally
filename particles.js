import * as T from 'three'
import {radius} from './tyre.js'
const {min,max,abs,sin,cos,hypot}=Math
const unit=v=>min(1,max(0,v))
// Fixed-step visual observer. No writes to chassis forces or the terrain.
export class Trail{
 constructor(quality='balanced',moisture=0,capacity){
  this.wet=unit(moisture)
  this.scale=quality==='low'?.55:quality==='detail'?1.35:1
  this.pool=Array.from({length:capacity??Math.ceil(56*this.scale)},()=>({}))
  this.credit=new Float32Array(12)
  this.reset()
 }
 reset(){
  this.seed=3257;this.cursor=0;this.credit.fill(0)
  this.count={dust:0,chip:0,mark:0,debris:0,spray:0}
  for(const p of this.pool)p.life=0
 }
 rand(){return (this.seed=this.seed*16807%2147483647)/2147483647}
 spawn(kind,pos,heading,velocity,k,side=0,shear=0,cross=0){
  const p=this.pool[this.cursor++%this.pool.length]
  this.count[kind]++
  const dust=kind==='dust'||kind==='spray',mark=kind==='mark'
  p.kind=kind;p.x=pos.x;p.y=pos.y+(mark?.029:.08);p.z=pos.z;p.floor=pos.y
  p.a=heading;p.k=k;p.age=0;p.life=mark?1.15:dust?.67+.25*this.rand():.55
  const lateral=(this.rand()-.5)*(dust?1:5)
  p.dx=velocity*sin(heading)+lateral*cos(heading)
  p.dz=-velocity*cos(heading)+lateral*sin(heading)
  p.dy=dust?1.07+.72*this.rand():1+2.6*this.rand()
  if(kind==='chip'||kind==='dust'){
   p.shear=shear
   // A loose grain receives some tread velocity plus an outward kick.
   // Fine dust then entrains in the air, while chips follow gravity.
   const toss=Math.sign(side)*(1+shear*3.2)+max(-3,min(3,cross*.42))
   const fan=kind==='chip'?toss:toss*.87
   p.dx+=fan*cos(heading);p.dz+=fan*sin(heading)
   if(kind==='chip'){
    p.grade=(p.dy-1)/2.6
    p.dy=.8+p.grade*1.45+shear*1.65
   }else p.dy=.45+p.dy*.45+.5*shear
  }
  if(kind==='spray'){
   p.fine=this.rand()
   p.life=.36+.34*p.fine
   p.side=Math.sign(side)
   const out=p.side*(.7+1.6*this.rand()+.9*shear)+max(-1,min(1,cross*.24))
   p.dx+=out*cos(heading);p.dz+=out*sin(heading)
   p.dy=.95+1.3*k+.65*shear+.45*this.rand()
  }
 }
 impact(pos,energy){
  const n=min(12,Math.floor(Math.sqrt(max(0,energy)/1100)*this.scale))
  for(let i=0;i<n;i++)this.spawn('debris',pos,this.rand()*6.283,1+this.rand()*4,.95)
 }
 step(r,dt){
  for(const p of this.pool){
   if(!p.life)continue
   p.age+=dt
   if(p.age>=p.life){p.life=0;continue}
   if(p.kind==='mark')continue
   if(p.kind==='spray'){
    // Coarse drops fall back sooner than the mist entrained in the wake.
    const drag=3+3*p.fine
    p.dx+=(.48-p.dx)*dt*drag;p.dz+=(-.18-p.dz)*dt*drag
    p.dy+=dt*(-9.81*(1-.88*p.fine)-drag*p.dy)
   }else if(p.kind==='dust'){
    p.dx+=(.61-p.dx)*dt*4;p.dz+=(-.22-p.dz)*dt*4
   }else p.dy-=9.81*dt
   p.x+=dt*p.dx;p.y+=dt*p.dy;p.z+=dt*p.dz
   if(p.y<p.floor)p.life=0
  }
  for(let i=0;i<r.wheels.length;i++){
   const w=r.wheels[i],j=i*3
   if(!(w.load>0&&w.hit&&w.contact)){this.credit.fill(0,j,j+3);continue}
   const u=w.roadSpeed,v=w.crossSpeed,speed=hypot(u,v)
   const slip=hypot(w.omega*radius-u,v)
   const water=Math.min(1,(w.film||0)/.55)
   const power=unit(w.load/3400)*this.scale*(1-this.wet)*(1-water)
   const a=r.a+(w.delta||0)
   if(water&&speed>2){
    const k=unit((speed-2)/22)*water*unit(w.load/3000)
    const shear=unit(slip/9)
    if((this.credit[j]+=dt*this.scale*k*(19+7*shear))>=1){
      this.credit[j]--
      this.spawn('spray',w.contact,a,u*.19,k,w.side,shear,v)
    }
    continue
   }
   if(w.gravel){
    this.credit[j+2]=0
    const loose=.45+.55*unit(w.loose||0)
    const shear=unit(slip/8)
    const tread=max(-10,min(10,u-w.omega*radius))
    const k=unit((max(0,speed-2)*.029+slip*.13)*loose)
    if((this.credit[j]+=dt*power*k*12)>=1){
     this.credit[j]--
     this.spawn('dust',w.contact,a,u*.35+tread*.18,k*(1-this.wet),w.side,shear,v)
    }
    if((this.credit[j+1]+=dt*power*loose*min(9,slip*1.6+max(0,speed-7)*.22))>=1){
     this.credit[j+1]--
     this.spawn('chip',w.contact,a,u*.11+tread*.33,k,w.side,shear,v)
    }
   }else{
    this.credit[j]=this.credit[j+1]=0
    const k=unit((slip-2)/6)
    if((this.credit[j+2]+=dt*power*k*min(30,speed/.44))>=1){
      this.credit[j+2]--
      const yaw=r.a+Math.atan2(v,u)+(w.delta||0)
      this.spawn('mark',w.contact,yaw,0,k)
      const p=this.pool[(this.cursor-1)%this.pool.length],normal=w.hit.normal
      p.slope=(normal.z*cos(yaw)-normal.x*sin(yaw))/max(.35,normal.y)
      p.bank=-(normal.x*cos(yaw)+normal.z*sin(yaw))/max(.35,normal.y)
    }
   }
  }
 }
}
// All four effects plus contact shadows share one indexed, preallocated draw.
export function trails(world,quality,wet,capacity){
 const trail=new Trail(quality,wet,capacity),n=trail.pool.length*2
 const g=new T.BufferGeometry(),indices=[]
 const attribute=(name,size)=>{
   const a=new T.BufferAttribute(new Float32Array(4*n*size),size).setUsage(T.DynamicDrawUsage)
   g.setAttribute(name,a);return a
 }
 const pos=attribute('position',3),color=attribute('color',4),uv=attribute('uv',2)
 for(let i=0;i<4*n;i+=4){
  indices.push(i,i+1,i+2,i,i+2,i+3)
  for(let j=0;j<4;j++)uv.setXY(i+j,j===1||j===2?1:0,j>=2?1:0)
 }
 g.setIndex(indices)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32
 const ctx=canvas.getContext('2d'),f=ctx.createRadialGradient(16,16,0,16,16,16)
 f.addColorStop(0,'white');f.addColorStop(.36,'rgba(255,255,255,.62)');f.addColorStop(1,'rgba(255,255,255,0)')
 ctx.fillStyle=f;ctx.fillRect(0,0,32,32)
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,vertexColors:true,side:T.DoubleSide,depthWrite:false}))
 mesh.material.forceSinglePass=true;mesh.frustumCulled=false;world.add(mesh)
 let used=0,dirty=0
 function quad(x,y,z,ux,uy,uz,vx,vy,vz,r,b,c,a,stone=false){
  const remap=(uv.getX(used)>0)!==stone
  if(remap)dirty=used+4
  for(let j=0;j<4;j++){
   let u=j===1||j===2?1:-1,v=j>=2?1:-1
   // Sample the opaque core for a sharp, irregular fragment, retaining
   // the full soft falloff for the shadow, spray and suspended fines.
   const span=stone?.14:.5
   if(remap)uv.setXY(used,.5+span*u,.5+span*v)
   if(stone){if(j===2)u*=.52;if(j===0)v*=.4}
   pos.setXYZ(used,x+ux*u+vx*v,y+uy*u+vy*v,z+uz*u+vz*v)
   color.setXYZW(used++,r,b,c,a)
  }
 }
 let owner
 return (r,cam,inside,density)=>{
  if(density!==undefined)trail.scale=density
  if(owner!==r){if(owner)owner.effects=null;owner=r;r.effects=trail;trail.reset()}
  used=dirty=0
  if(!inside)for(const p of trail.pool){
   if(!p.life)continue
   const t=p.age/p.life,alpha=(1-t)*(1-t)
   if(p.kind==='mark'){
    const x=cos(p.a),z=sin(p.a)
    quad(p.x,p.y,p.z,.196*x,.196*p.bank,.196*z,.78*z,.78*p.slope,-.78*x,.009,.006,.004,.98*p.k*(1-t*t))
    continue
   }
   if(p.kind==='spray'){
    // Two crossed directions in the camera plane. Diffuse sky light catches
    // the raised mist while dense spray stays darker near the surface.
    const e=cam.matrixWorld.elements
    const w=.16+(.64+.53*p.fine)*Math.sqrt(t)
    const h=.09+(.33+.42*p.fine)*Math.sqrt(t)
    const lean=h*.36*p.side
    const lift=unit((p.y-p.floor)*2.4)
    const fade=alpha*unit((p.y-p.floor)*10)*unit(p.age*28)
    // Keep the billboard footprint above the road as it expands.
    quad(p.x,max(p.y,p.floor+h+.065),p.z,e[0]*w,e[1]*w,e[2]*w,
      e[4]*h+e[0]*lean,e[5]*h+e[1]*lean,e[6]*h+e[2]*lean,
      .44+.34*lift,.54+.33*lift,.62+.32*lift,.95*p.k*fade)
    continue
   }
   const e=cam.matrixWorld.elements
   if(p.kind==='dust'){
    // Broad and low near the contact patch, spreading as the wake rises.
    const spread=Math.sqrt(t),w=.24+(.86+.66*p.shear)*spread,h=.16+(.87+.52*p.shear)*spread
    const y=max(p.y,p.floor+h*.85)
    quad(p.x,y,p.z,e[0]*w,e[1]*w,e[2]*w,e[4]*h,e[5]*h,e[6]*h,
      .39+.43*t,.215+.35*t,.085+.29*t,p.k*(.88+.12*p.shear)*(1-t*t))
    continue
   }
   const chip=p.kind==='chip',q=chip?.024+.026*p.grade:.096
   if(chip)quad(p.x,p.floor+.016,p.z,.066,0,0,0,0,.07,.04,.025,.02,.55*alpha)
   const h=chip?q*.72:q
   const tilt=chip?(p.grade-.5)*2:0
   quad(p.x,p.y,p.z,(e[0]+e[4]*tilt)*q,(e[1]+e[5]*tilt)*q,(e[2]+e[6]*tilt)*q,
     (e[4]-e[0]*tilt)*h,(e[5]-e[1]*tilt)*h,(e[6]-e[2]*tilt)*h,
     chip?.064:.11,chip?.041:.074,chip?.024:.055,1-t*t,chip)
  }
  mesh.visible=used>0;g.setDrawRange(0,used*1.5)
  if(dirty){uv.clearUpdateRanges();uv.addUpdateRange(0,dirty*2);uv.needsUpdate=true}
  if(used)for(const a of [pos,color]){
    a.clearUpdateRanges()
    a.addUpdateRange(0,used*a.itemSize)
    a.needsUpdate=true
  }
 }
}
