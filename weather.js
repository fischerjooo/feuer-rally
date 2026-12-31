// Frozen survey at a chosen time after rainfall. Film depth in mm.
const query=new URLSearchParams(globalThis.location?.search)
export const rain=query.get('weather')==='wet'
export const minutes=Math.max(0,Number(query.get('drying'))||0)
export const materials={
 sealed:[.78,.29,13], gravel:[.55,.16,9], shoulder:[.92,.24,21]
}
export function water(p,s,d,off,age=minutes){
 const [depth,loss,half]=materials[off?'shoulder':p.gravel?'gravel':'sealed']
 const rut=Math.exp(-((Math.abs(d)-.79)**2)/.12)
 const basin=Math.max(0,Math.cos(s*.117)+.35*Math.sin(s*.41)-.52)
 const drainage=1+Math.abs(p.bank)*14
 const film=(depth+rut*(.37+basin*3.1)/drainage)*2**(-age*drainage/half)
 return {film,loss}
}
export function flooded(p,s,d,off,speed,load,age){
 const {film,loss}=water(p,s,d,off,age)
 const fraction=Math.min(1,film/.6)
 // Dynamic pressure times immersed frontal area, limited by wheel support.
 const drag=Math.min(.07*load,.5*1000*.21*film*.001*speed**2)
 return {film,drag,scale:1-fraction*loss-Math.min(.14,film*speed**2*.00011)}
}
