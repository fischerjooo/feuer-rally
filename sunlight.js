// Local horizon in sun space. Across is perpendicular to the light ray.
// Each two-metre survey edge spans one or more four-metre bins. Store
// linear height and depth so receivers need no raycast.
export function skyline(sun){
 const length=Math.hypot(sun.x,sun.z), x=sun.x/length,z=sun.z/length
 const rise=sun.y/length, bins=new Map()
 function edge(a,b,t){
   const u=a[0]*z-a[2]*x, v=b[0]*z-b[2]*x
   if(Math.abs(u-v)<1e-6)return
   const d=a[0]*x+a[2]*z, e=b[0]*x+b[2]*z
   const line={t,u,v,d,dd:(e-d)/(v-u),y:a[1],dy:(b[1]-a[1])/(v-u)}
   for(let i=Math.floor(Math.min(u,v)/4);i<=Math.floor(Math.max(u,v)/4);i++){
     if(!bins.has(i))bins.set(i,[])
     bins.get(i).push(line)
   }
 }
 function shade([X,Y,Z],station){
   const u=X*z-Z*x,d=X*x+Z*z
   const lines=bins.get(Math.floor(u/4))
   if(!lines)return 0
   let cover=0
   for(const l of lines){
     // Bound support by survey distance so later chunks cannot change this sample.
     if(Math.abs(station-l.t)>72)continue
     if((u-l.u)*(u-l.v)>0)continue
     const distance=l.d+l.dd*(u-l.u)-d
     if(distance<=0)continue
     const gap=l.y+l.dy*(u-l.u)-Y-distance*rise
     // Filter the penumbra to the receiver sampling footprint. Fade
     // self-intersection on the rim and restrict to the local cutting.
     const width=.65+.035*distance
     const f=Math.min(1,.5+.5*gap/width,distance*.55,(48-distance)/12)
     if(f>cover)cover=f
   }
   return cover*cover*(3-2*cover)
 }
 return {edge,shade}
}
