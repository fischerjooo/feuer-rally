import {inertia,radius} from './tyre.js'
import {carId} from './catalogue.js'
// Synthetic crank torque (Nm), flywheel inertia (kg m²) and clutch capacity (Nm).
export const spec={
 awd:{gears:[-3.15,3.1,2.18,1.61,1.26,1],final:4.32,I:.22,eff:.91,shift:.1,capacity:395,curve:[[0,0],[850,155],[2200,266],[3900,335],[5500,310],[6900,240],[7450,0]]},
 compact:{gears:[-3.25,3.22,2.24,1.72,1.39,1.15],final:4.57,I:.17,eff:.91,shift:.09,capacity:340,curve:[[0,0],[850,125],[2200,191],[3900,264],[5400,293],[6800,245],[7450,0]]},
 coupe:{gears:[-3.1,3.02,2.08,1.54,1.19,.96],final:4.21,I:.255,eff:.9,shift:.12,capacity:480,curve:[[0,0],[850,150],[2200,228],[3850,378],[5100,401],[6900,304],[7450,0]]},
 sedan:{gears:[-3.2,3.14,2.12,1.59,1.25,1.02],final:4.43,I:.23,eff:.92,shift:.105,capacity:450,curve:[[0,0],[850,164],[2200,303],[3400,382],[5200,344],[6900,263],[7450,0]]},
 cross:{gears:[-3.24,3.08,2.21,1.67,1.32,1.08],final:4.35,I:.205,eff:.92,shift:.08,capacity:465,curve:[[0,0],[850,157],[2200,268],[3700,390],[5450,367],[6900,286],[7450,0]]}
}[carId]
const rad=Math.PI/30, unit=x=>Math.max(0,Math.min(1,x))
export function motor(rpm=1100){return {rpm,w:rpm*rad,gear:1,cut:0,hold:0,reverse:false,stalled:rpm<450,heat:0,work:0}}
export function torque(rpm){
 const a=spec.curve
 for(let i=1;i<a.length;i++)if(rpm<a[i][0]){
 const [x,y]=a[i-1];return y+(a[i][1]-y)*(rpm-x)/(a[i][0]-x)
 }
 return 0
}
export function shiftReady(rpm,g,axle){
 return rpm>6600 && g>0 && g<spec.gears.length-1 && axle*spec.final*spec.gears[g]>5600*rad
}
export function transmit(c,dt,gas,brake,manual,hand=false){
 const e=c.motor,{I,eff,gears,final}=spec
 // Hydraulic rear disconnect. Restore pressure over 150 ms after release.
 const bias=e.disconnect=c.lsd?(hand?1:Math.max(0,(e.disconnect||0)-dt/.15)):0
 const axle=c.wheels.reduce((s,w)=>s+w.omega,0)/4+
   bias*(c.wheels[0].omega+c.wheels[2].omega-c.wheels[1].omega-c.wheels[3].omega)/4
 // Reflect the same axle weights into clutch inertia and kinetic work.
 const reflected=1+bias*bias
 e.hold=!hand&&brake>.5&&gas<.05&&Math.abs(c.u)<.35?e.hold+dt:0
 if(e.hold>=.5-1e-9)e.reverse=true
 if(hand||gas>.05||brake<=.05)e.reverse=false
 const reverse=e.reverse
 const throttle=e.throttle=reverse?brake*.45*unit((5+c.u)/2):gas*(1-brake)*unit(1+c.u)
 e.service=reverse?0:Math.max(brake,c.u<-.35?gas:0)
 let g=e.gear
 if(reverse)g=0
 else if(!g)g=1
 else if(!e.cut){
 if(manual)g+=Math.sign(c.gear-g)
 else if(shiftReady(e.rpm,g,axle))g++
 else if(e.rpm<3400&&g>1)g--
 // A locked axle understates the RPM at grip recovery. Check both the
 // spinning shaft and the rolling speed before committing a lower ratio.
 if(g<e.gear&&Math.max(axle,c.u/radius)*final*gears[g]>7100*rad)g=e.gear
 }
 if(g!==e.gear){e.cut=spec.shift;e.gear=g}
 c.gear=g||1
 const ratio=gears[g]*final
 const starter=e.stalled&&throttle>.03?65:0
 const burn=e.stalled?0:torque(e.rpm)*Math.max(unit((1150-e.rpm)/250),e.cut?0:throttle)*(1-.25*c.damage)
 const friction=(15+.052*e.w)*unit(e.w/30)
 const free=Math.max(0,e.w+(burn+starter-friction)*dt/I)
 const slip=free-axle*ratio
 const efficiency=slip*ratio*axle>=0?eff:1/eff
 const cap=e.cut||e.stalled||(throttle===0&&axle*ratio<free)?0:spec.capacity*unit((e.rpm-900)/900)*unit((spec.shift-e.cut)/spec.shift)
 const j=Math.max(-cap*dt,Math.min(cap*dt,slip/(1/I+ratio**2*efficiency*reflected/(4*inertia))))
 const out=j*ratio*efficiency/4
 e.work+=(free**2-e.w**2)*I/2
 e.w=free-j/I
 e.heat+=I*(free**2-e.w**2)/2-4*out*(axle+out*reflected/(2*inertia))
 e.rpm=e.w/rad
 if(e.rpm<450)e.stalled=true
 if(e.rpm>850)e.stalled=false
 e.cut=Math.max(0,e.cut-dt);if(e.cut<1e-9)e.cut=0
 e.slip=slip;e.drive=out/dt
 return e.drive
}
