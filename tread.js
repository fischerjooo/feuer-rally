// Synthetic bulk tread, SI. Only dissipative slip work heats the compound.
// No pressure, wear, brake conduction or permanent track changes.
export const compound=Object.freeze({
 ambient:25, capacity:4.5*1800, fraction:.55, still:12, airflow:1.8,
 road:22, water:70, warm:60, hot:85, coldLoss:.08, hotLoss:.22, fadeSpan:55
})
export function gripAt(temp,c=compound){
 const cold=Math.min(1,Math.max(0,(c.warm-temp)/(c.warm-c.ambient)))
 const hot=Math.min(1,Math.max(0,(temp-c.hot)/c.fadeSpan))
 return 1-c.coldLoss*cold*cold-c.hotLoss*hot*hot
}
export function tread(){return {temp:compound.ambient,work:0,lost:0,returned:0,scale:gripAt(compound.ambient)}}
export function heat(t,dt,watts,speed,load,film,c=compound){
 const contact=load>0?Math.min(1.5,Math.sqrt(load/2750)):0
 const h=c.still+c.airflow*Math.abs(speed)+contact*(c.road+c.water*Math.min(1,film||0))
 // Lagged forces can return stored strain energy. Carry that credit
 // forward so subsequent slip must repay it before adding heat.
 const available=(contact?watts*dt:0)-t.returned
 t.returned=Math.max(0,-available)
 const work=Math.max(0,available)
 const before=t.temp-c.ambient
 const change=(work*c.fraction/dt-h*before)*(-Math.expm1(-h*dt/c.capacity))/h
 t.work+=work
 t.lost+=work*c.fraction-change*c.capacity
 t.temp+=change
 t.scale=gripAt(t.temp,c)
}
