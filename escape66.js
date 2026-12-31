// HUD only. Give the driver time to release gas and transfer to brake.
export function escapeHint(){
 let effort=0,linger=0
 return (car,input,dt)=>{
  if(!car?.motor||car.motor.reverse||input.slide||!car.wheels.some(w=>w.load>0)||Math.hypot(car.u,car.v)>=.35){
   effort=linger=0
   return false
  }
  effort=input.gas>.25&&!input.brake?effort+dt:0
  linger=effort>=.8||(linger>0&&input.gas>.05&&input.brake>.5)?2:Math.max(0,linger-dt)
  return linger>0
 }
}
