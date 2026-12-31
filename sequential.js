import {spec,shiftReady} from './motor.js'
export function requestGear(car,delta){
 const e=car.motor
 if(e?.reverse||e?.cut||Math.abs(delta)!==1)return false
 const g=(e?.gear??car.gear)+delta
 if(g<1||g>=spec.gears.length)return false
 car.gear=g
 return true
}
export function lamp(car){
 const e=car.motor
 if(!e||!car.manual||e.reverse)return ''
 if(e.cut)return 'cut'
 return shiftReady(e.rpm,e.gear,car.wheels.reduce((sum,w)=>sum+w.omega,0)/4)?'up':''
}
