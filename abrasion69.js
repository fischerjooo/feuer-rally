// Coulomb sliding exposure proxy, never a second charge against kinetic energy.
export function rub(state,p,localVelocity,j){
 if(Math.abs(p.x)<.68||Math.abs(p.y)>.45||Math.abs(localVelocity.z)<.4)return
 const side=+(p.x>0)
 const wear=state.rub??=[0,0]
 wear[side]+=Math.abs(localVelocity.z)*j*(.26+.35)/2
}
export function finishWear(shell){
 const {position:p,color,finish}=shell.geometry.attributes
 let prev=0,original
 return wear=>{
  const a=wear?.map(x=>Math.min(12,Math.floor(Math.sqrt(x/500))))??[0,0]
  const key=a[0]*16+a[1]
  if(key===prev)return
  prev=key
  original??=color.array.slice()
  color.array.set(original)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)
   if(Math.abs(x)<.77||y<.32||y>.92||finish.array[4*i+2]!==8)continue
   const exposure=a[+(x>0)]/12
   const stain=exposure*Math.exp(-((y-.59)**2)/.05)*(.63+.25*Math.cos(y*73))
   for(let k=0;k<3;k++)color.array[3*i+k]=Math.round(original[3*i+k]*(1-stain)+3200*stain)
  }
  color.needsUpdate=true
 }
}

import {Vector3,Quaternion} from 'three'
export function surfaceRub(state,shape,other,body,j,dt){
 // The event is mandatory. The closest pair is used only to locate a mark.
 const v=new Vector3().copy(body.linvel()),w=new Vector3().copy(body.angvel())
 const gap=Math.min(.2,.002+dt*(v.length()+2.2*w.length()))
 const pair=shape.contactCollider(other,gap)
 if(!pair)return
 const q=new Quaternion().copy(body.rotation()).invert()
 const r=new Vector3().copy(pair.point1).sub(body.translation())
 const local=v.add(w.cross(r)).applyQuaternion(q)
 rub(state,r.applyQuaternion(q),local,j)
}
