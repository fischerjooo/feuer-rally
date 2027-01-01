import {stretch} from './catalogue.js'
// Synthetic SI geometry. Model-specific Ackermann, .8 m half track, 540 degree lock to lock.
const span=2.55+stretch
export const ratio=1.5*Math.PI/.55,caster=6*Math.PI/180,trail=.375*Math.tan(caster)
const limit=(v,max)=>Math.min(max,Math.max(-max,v))
export function geometry(rack,w){
 const t=Math.tan(rack)
 const front=w.forward>0
 const steer=front?Math.atan2(span*t,span-w.side*t):0
 // 1 mm total toe-in measured across 750 mm diameter rear tires
 w.delta=front?steer:-Math.sign(w.side)*Math.atan(.0005/.75)
 w.incline=-Math.asin(Math.sin(caster)*Math.sin(steer))
}
export function rack(c,turn,dt){
 // Reflected column inertia and critically damped equivalent driver servo.
 const k=16000,I=.25*ratio**2,b=Math.sqrt(k/I)
 let moment=0
 for(const w of c.wheels)if(w.forward>0&&w.load>0)moment+=trail*w.fy+w.mz
 const target=limit(limit(turn,1)*.55/(1+.004*c.u**2)-moment/k,.55)
 const x=c.steer-target,v=c.rackRate||0,h=v+b*x,e=Math.exp(-b*dt)
 const next=target+(x+h*dt)*e
 const dx=limit(next-c.steer,dt*4)
 c.steer=limit(c.steer+dx,.55)
 c.rackRate=Math.abs(c.steer)>=.55?0:limit((v-b*h*dt)*e,4)
 for(const w of c.wheels)geometry(c.steer,w)
}
