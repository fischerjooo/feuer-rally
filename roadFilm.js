import {radius} from './tyre.js'

// Cosmetic exposure per wheel in LF, LR, RF, RR order. Rates express
// approximate pickup per metre, not measured soil mass or extra tire drag.
export function collectFilm(film,wheels,dt){
 for(let i=0;i<4;i++){
  const w=wheels[i]
  if(!w.hit||!w.contact||!(w.load>0))continue
  const water=Math.min(1,(w.film||0)/.55)
  if(!w.gravel&&!water)continue
  const speed=Math.abs(w.roadSpeed)
  const slip=Math.hypot(w.omega*radius-w.roadSpeed,w.crossSpeed)
  const travel=dt*Math.min(55,speed+.65*slip)*Math.min(1,w.load/3200)
  if(!travel)continue
  const rate=w.gravel?(.0016+.003*water)*(w.off?1.6:1):.00055*water
  const target=w.gravel?1:0
  film[i]+=(target-film[i])*(-Math.expm1(-rate*travel))
 }
}
