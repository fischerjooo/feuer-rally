import R from '@dimforge/rapier3d-compat'
import {Euler,Quaternion,Vector3} from 'three'
import {point} from './stage.js'
import {spring,droop} from './spring.js'

// Invert the same force curve used by the massless struts.
function restTravel(load){
  let lo=0,hi=.145
  for(let i=0;i<16;i++){
    const m=(lo+hi)/2
    if(spring(m)<load)lo=m
    else hi=m
  }
  return droop-(lo+hi)/2
}

// Only called on confirmation. Fit the four ray lengths together so a rut
// changes individual spring compression without twisting the rigid chassis.
export function placement({world,shape,floor,body},wheels,s){
  const [lf,lr,rf]=wheels
  const span=lf.forward-lr.forward, track=rf.side-lf.side
  const weight=body.mass()*9.81/2
  // Tail length offsets the collision box, while static axle loads follow
  // the car's independent CG. Both are measured from the shared body origin.
  const localOffset=shape.translationWrtParent()
  const cg=body.localCom().z
  for(let back=0;back<=6;back++){
    const station=Math.max(0,s-back),p=point(station)
    const x=new Vector3(p.x,p.h+.64,-p.y),q=new Quaternion()
    let pitch=0,roll=0
    for(let pass=0;pass<4;pass++){
      q.setFromEuler(new Euler(pitch,-p.a,roll,'YXZ'))
      const down=new Vector3(0,-1,0).applyQuaternion(q)
      const hits=wheels.map(w=>{
        const at=new Vector3(w.side,0,-w.forward).applyQuaternion(q).add(x)
        return world.castRayAndGetNormal(new R.Ray(at,down),1.4,false,undefined,undefined,shape)
      })
      if(hits.some(h=>!h||h.collider.handle!==floor.handle||h.normal.y<.7))break
      const travel=hits.map(h=>h.timeOfImpact)
      if(pass===3){
        if(travel.every(t=>t>droop-.145&&t<droop-.01)&&
           !world.intersectionWithShape(new Vector3().copy(localOffset).applyQuaternion(q).add(x),q,shape.shape,undefined,undefined,shape))
          return {station,x,q,pitch,roll,travel,hits}
        break
      }
      const normalWeight=weight*hits.reduce((sum,h)=>sum+h.normal.y,0)/4
      const front=restTravel(normalWeight*(-lr.forward-cg)/span)
      const rear=restTravel(normalWeight*(lf.forward+cg)/span)
      const [fl,rl,fr,rr]=travel
      const df=front-(fl+fr)/2,dr=rear-(rl+rr)/2
      x.y+=(df*-lr.forward+dr*lf.forward)/span/-down.y
      pitch+=(df-dr)/span
      roll+=(fl+rl-fr-rr)/(2*track)
    }
    if(!station)break
  }
  return null
}
