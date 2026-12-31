// Synthetic per-corner disc, SI. Nominal axle share under 0.8 g at level ride height.
export const share=(1.39+.64*.8)/2.55
export function brakes(wheels,pedal,hand,dt,abs,frontShare=share){
 for(const w of wheels){
 const speed=w.patchSpeed||0
 const slip=1-w.omega*.375/speed
 const active=abs&&pedal>0&&Math.abs(speed)>2&&w.load>0
 const rate=slip>.18?-18:slip<.1?5:0
 w.pressure=active?Math.min(1,Math.max(0,(w.pressure??1)+rate*dt)):1
 }
 const rear=Math.min(wheels[1].pressure,wheels[3].pressure)
 for(const w of wheels){
 const front=w.forward>0
 w.temp??=25
 w.fade=Math.max(.55,1-Math.max(0,w.temp-450)*.0015)
 w.service=2325*pedal*(front?frontShare*w.pressure:(1-frontShare)*rear)*w.fade
 w.hand=!front&&hand?1087.5:0
 w.startOmega=w.omega
 w.patchSpeed=0
 }
}
export function cool(w,dt){
 const work=(w.service+w.hand)*Math.abs(w.omega+w.startOmega)*.5*dt
 w.temp=25+(w.temp-25+work/(w.forward>0?4000:3000))*Math.exp(-dt*(.008+.0005*Math.abs(w.patchSpeed)))
}
