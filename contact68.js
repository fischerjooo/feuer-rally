import R from '@dimforge/rapier3d-compat'
import {kinetic} from './damage.js'
export const ready68=R.init()
export function impact(kind,hz,phase,solid=false){
 const world=new R.World({x:0,y:0,z:0}), D=R.ColliderDesc
 world.timestep=1/hz
 const targets=[]
 function add(name,d){targets.push([name,world.createCollider(d.setFriction(.26).setRestitution(.25))])}
 if(['floor','proud','combined','jointFloor'].includes(kind))add('floor',D.cuboid(12,.5,12).setTranslation(0,-.5,0))
 if(['post','combined','proud'].includes(kind))add('post',D.cuboid(.09,.48,.09).setTranslation(kind==='post'?.09:kind==='proud'?.075:.22,.45,0))
 if(!['post','floor'].includes(kind)){
  if(solid===true)add('beam',D.cuboid(.08,.175,10).setTranslation(.08,.535,0))
  else{
   const vs=[],fs=[],step=kind==='plain'?20:2
   for(let z=-10;z<10;z+=step){
    const base=vs.length/3
    for(const a of [z,z+step])for(const [x,y] of [[0,.36],[0,.71],[.16,.71],[.16,.36]])vs.push(x,y,a)
    for(let k=0;k<4;k++){const a=base+k,b=base+(k+1)%4;fs.push(a,b,a+4,a+4,b,b+4)}
   }
   add('beam',D.trimesh(new Float32Array(vs),new Uint32Array(fs),solid==='edges'?R.TriMeshFlags.FIX_INTERNAL_EDGES_TWO_SIDED:solid==='weld'?R.TriMeshFlags.MERGE_DUPLICATE_VERTICES:0))
  }
 }
 world.step()
 const a=.24,t=.05+phase/3840,vx=4,vz=-13,vy=-1.5
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setCcdEnabled(true).setCanSleep(false)
  .setTranslation(-(.81*Math.cos(a)+1.86*Math.sin(a)+.08)-vx*t,.44-vy*t,1.86*Math.cos(a)-.81*Math.sin(a)-vz*t)
  .setRotation({x:0,y:-Math.sin(a/2),z:0,w:Math.cos(a/2)}).setLinvel(vx,vy,vz))
 const queue=new R.EventQueue(true)
 const car=world.createCollider(D.roundCuboid(.81,.36,1.86,.08).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setMass(1120).setFriction(.35).setRestitution(.08),body)
 const entry=kinetic(body),events=[]
 let peak=entry
 for(let i=1;i<=hz/4;i++){
  world.step(queue)
  const energy=kinetic(body);peak=Math.max(peak,energy)
  queue.drainContactForceEvents(e=>{
   const [name,c]=targets.find(([,c])=>[e.collider1(),e.collider2()].includes(c.handle))
   const manifolds=[]
   world.contactPair(car,c,(m,flip)=>{
    manifolds.push({contacts:m.numContacts(),n:m.normal(),flip,points:m.numSolverContacts()})
   })
   events.push({name,time:i/hz,j:e.totalForceMagnitude()/hz,manifolds,energy})
  })
 }
 const v=body.linvel(),net=body.mass()*Math.hypot(v.x-vx,v.y-vy,v.z-vz)
 const row={net,kind,hz,phase,solid,t,entry,peak,exit:kinetic(body),v:body.linvel(),yaw:body.angvel().y,events}
 queue.free();world.free()
 return row
}
