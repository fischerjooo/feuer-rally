// SI massless strut, unilateral support. Motion measured along suspension ray.
import {carId} from './catalogue.js'
const [rate,barRate,compressionDamping,extensionDamping]={
 awd:[29600,5200,2800,3600],compact:[27000,4300,2530,3330],
 // The long sedan needs firmer compression and faster return over crests.
 coupe:[33600,6200,3200,4070],sedan:[36000,5550,3550,3680],
 cross:[34500,6700,3150,4110]
}[carId]
export const droop=.73;
export function spring(x){
 x=Math.max(0,x);
 return rate*x+240000*x**3+1500000*Math.max(0,x-.145)**2
}
export function potential(x){
 x=Math.max(0,x);
 return rate/2*x*x+60000*x**4+500000*Math.max(0,x-.145)**3
}
function antiRoll(x,other){
 // A massless wheel cannot transfer more than its available elastic
 // support. Use the same limit at both ends so the bar adds no net load.
 const limit=spring(Math.min(x,other))
 return Math.max(-limit,Math.min(limit,barRate*(x-other)))
}
// Lengths in metres. A receding surface cannot pull the tyre down.
// With no unsprung inertia, rebound damping balances spring and bar.
// Evaluate the spring at mid-travel and stop at the first road contact.
export function rebound(prior,paired,ground,dt){
 if(prior==null||paired==null||ground<=prior)return ground
 const x=droop-prior,bar=antiRoll(x,droop-paired)
 let hi=ground-prior,lo=0
 if(extensionDamping*hi<dt*(spring(x-hi*.5)+bar))return ground
 // Only detached wheels need bisection. 16 steps resolve 0.73 m to 12 µm.
 for(let j=0;j<16;j++){
   const mid=(lo+hi)*.5
   if(extensionDamping*mid<dt*(spring(x-mid*.5)+bar))lo=mid
   else hi=mid
 }
 return Math.min(ground,prior+hi)
}
export function support(x,v,other,dt,m){
 if(x<=0)return 0
 const bar=antiRoll(x,other)
 const c=v>0?compressionDamping:extensionDamping
 // Midpoint estimate with nominal equilibrium acceleration removed.
 const f=spring(x)+c*v
 return Math.max(0,Math.min(11000,(f+c*dt*9.81/2)/(1+c*dt/(2*m))+bar))
}
