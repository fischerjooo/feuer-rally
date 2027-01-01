import {stretch} from './catalogue.js'
import {Vector3 as V,Quaternion as Q} from 'three'
// Only upward faces of physical obstacles may replace terrain support.
export function supportRay(sim,ray,length){
 const {world,shape,floor}=sim
 const hit=world.castRayAndGetNormal(ray,length,false,undefined,undefined,shape)
 if(!hit||hit.collider.handle===floor.handle)return hit
 if(hit.timeOfImpact>0&&hit.normal.y>.55&&ray.dir.y<-.55)return hit
 return world.castRayAndGetNormal(ray,length,true,undefined,undefined,shape,undefined,c=>c.handle===floor.handle)
}
export function kinetic(b){
 const v=b.linvel(),w=new V().copy(b.angvel()).applyQuaternion(new Q().copy(b.rotation()).invert())
 return .5*(b.mass()*(v.x*v.x+v.y*v.y+v.z*v.z)+w.clone().multiply(b.principalInertia()).dot(w))
}
export function fresh(){return {live:new Map(),corners:[0,0,0,0],cooling:0,panels:[],work:0}}
export function account(c,hits){
 const state=c.crash
 for(const [id,episode] of state.live)if(!hits.has(id)&&!c.sim.shape.contactCollider(c.sim.world.getCollider(id),.002))state.live.delete(id)
 for(const [id,{energy,point,normal,located=true}] of hits){
 let e=state.live.get(id)
 if(!e){e={work:0,paid:0};state.live.set(id,e)}
 e.work+=energy
 state.work+=energy
 if(e.work<3500)continue
 if(!e.counted){e.counted=true;c.impacts++;c.penalty+=2;c.hit=1}
 const severity=Math.min(1,(e.work-3500)/42000)
 if(severity<=e.paid)continue
 const delta=severity-e.paid
 e.paid=severity
 c.damage=Math.max(c.damage,severity)
 if(!located)continue // retain the penalty without inventing a contact at the centre
 const {x,y,z}=point
 for(const [i,w] of c.wheels.entries()){
 const distance=(x-w.side)**2+(z+w.forward)**2+(y+.25)**2
 state.corners[i]=Math.min(1,state.corners[i]+delta*Math.exp(-distance/1.1))
 }
 state.cooling=Math.min(1,state.cooling+delta*(normal?Math.max(0,normal.z):1)*Math.max(0,-z-1)*Math.exp(-x*x))
 // Two bumper halves, two arches and one door per side. Store the
 // work-weighted centre and inward force direction of each crush zone.
 const slot=(x>0?1:0)+(z<-1.72?0:z<-.65?2:z<.75+stretch?4:z<1.8+stretch?6:8)
 const old=state.panels[slot],prior=old?.severity??0
 if(prior>=1)continue
 const severityNext=Math.min(1,prior+delta)
 const share=(severityNext-prior)/severityNext
 const blend=(key,v)=>v*share+(old?.[key]??0)*(1-share)
 state.panels=state.panels.slice()
 state.panels[slot]={x:blend('x',x),y:blend('y',y),z:blend('z',z),
   nx:blend('nx',normal?.x??-x),nz:blend('nz',normal?.z??-.5*z),severity:severityNext}
 }
}
