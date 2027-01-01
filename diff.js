import { inertia } from './tyre.js'
import {carId} from './catalogue.js'
// Synthetic clutch capacities in wheel-side Nm, followed by drive and coast ramps.
export const packs = {
 awd:[[36,.17,.07],[12,.10,.04],[24,.18,.08]],
 compact:[[29,.14,.05],[10,.08,.03],[25,.19,.09]],
 coupe:[[46,.21,.10],[18,.13,.06],[30,.2,.09]],
 sedan:[[35,.16,.08],[14,.10,.05],[21,.16,.07]],
 cross:[[42,.20,.06],[16,.12,.04],[33,.22,.06]]
}[carId]
export const rearPacks={Stock:packs[2],Loose:[5,.075,.015],Tight:[52,.26,.15]}
export function split(w,base,dt,reverse=false,rearPack=packs[2],bias=0){
 const [lf,lr,rf,rr]=w.map(x=>x.omega)
 const drive=reverse?base<0:base>0
 let loss=0
 function pack(i,slip,input,J){
  const p=i===2?rearPack:packs[i],cap=(p[0]+Math.abs(input)*p[drive?1:2])*(i===0?1-bias:1)
  const transfer=Math.sign(slip)*Math.min(cap,Math.abs(slip)*J/dt)
  loss+=dt*transfer*(slip-.5*dt*transfer/J)
  return transfer
 }
 // Centre acts between two carriers of inertia 2I, axles between two wheels of inertia I.
 // Compute carrier slip after the unequal engine impulses.
 const center=pack(0,(lf+rf-lr-rr)/2+2*bias*base*dt/inertia,4*base,inertia)
 const front=base*(1+bias)-center/2,rear=base*(1-bias)+center/2
 const f=pack(1,lf-rf,2*front,inertia/2),r=pack(2,lr-rr,2*rear,inertia/2)
 return {out:[front-f,rear-r,front+f,rear+r],loss,center,f,r}
}
