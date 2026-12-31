// SI massless strut, unilateral support. Motion measured along suspension ray.
export const droop=.73;
export function spring(x){
 x=Math.max(0,x);
 return 29600*x+240000*x**3+1500000*Math.max(0,x-.145)**2
}
export function potential(x){
 x=Math.max(0,x);
 return 14800*x*x+60000*x**4+500000*Math.max(0,x-.145)**3
}
export function support(x,v,other,dt,m){
 if(x<=0)return 0
 // A massless wheel cannot transfer more than its available elastic
 // support. Use the same limit at both ends so the bar adds no net load.
 const limit=spring(Math.min(x,other))
 const bar=Math.max(-limit,Math.min(limit,5200*(x-other)))
 const c=v>0?2800:3600
 // Midpoint estimate with nominal equilibrium acceleration removed.
 const f=spring(x)+c*v
 return Math.max(0,Math.min(11000,(f+c*dt*9.81/2)/(1+c*dt/(2*m))+bar))
}
