// Approximate the crown by a tapered screen on the sun-facing plane.
// The same ray test applies at the road, verge and car heights.
export function sunlightField(sun,tiers=0){
 const length=Math.hypot(sun.x,sun.z)
 const x=sun.x/length,z=sun.z/length,slope=sun.y/length
 return (trees,X,Y,Z)=>{
   let cover=0
   for(let j=0;j<trees.length;j++){
     const tree=trees[j],dx=tree.X-X,dz=tree.Z-Z
     const dist=dx*x+dz*z
     if(dist<=0||dist>32)continue
     const lateral=Math.abs(dx*z-dz*x)
     if(lateral>tree.h*.36)continue
     const u=(Y+dist*slope-tree.Y)/tree.h
     if(u<=0)continue
     if(tiers){
       // Envelope of the actual stacked conifers. Blend through the
       // ragged skirts so crossing a cone base doesn't flash the cabin.
       let radius=.14
       for(let k=0;k<tiers;k++){
         const v=u-.20-k*.68/tiers
         if(v>-.09&&v<.54)
           radius=Math.max(radius,tree.h*(.24-.033*k)*Math.min(1+v/.09,1-v/.54))
       }
       const tip=.74+(tiers-1)*.68/tiers
       const f=Math.max(0,Math.min(1,(tip-u)*12,.5+(radius-lateral)/(.65+.05*dist)))
       cover=Math.max(cover,f*f*(3-2*f))
       continue
     }
     if(u>1)continue
     const span=tree.broad?.32*Math.max(0,1-5.4*(u-.585)**2):
       u<.23?0:(1-u)*.21+.045*(1-(u*5%1))
     const penumbra=.32+.036*dist
     const f=Math.min(1,Math.max(0,.5+(Math.max(.125,span*tree.h)-lateral)/penumbra))
     cover=Math.max(cover,f*f*(3-2*f))
   }
   return cover
 }
}

// Change only the RGB bytes of directly shaded terrain vertices.
// Keep original bytes to restore the exact baseline after demotion.
export function penumbra(geometry,sections,shade,sample,cloud){
 const {position:p,color}=geometry.attributes
 const original=color.array,indices=[],rgb=[]
 for(const [start,end,t] of sections){
   if(!shade[t]?.length&&!shade[t+2]?.length)continue
   for(let i=start;i<end;i++){
     const corner=(i-start)%6
     const value=sample(shade[t+(corner===2||corner===3||corner===5?2:0)],p.getX(i),p.getY(i),p.getZ(i))
     if(value<.02)continue
     const f=value*(cloud?.16:.58),k=i*3
     indices.push(k)
     for(let c=0;c<3;c++)rgb.push(original[k+c])
     rgb.push(f)
   }
 }
 if(!indices.length)return null
 const offsets=Uint32Array.from(indices),source=Float32Array.from(rgb)
 let last=0
 return strength=>{
   if(last===strength)return
   last=strength
   for(let j=0;j<offsets.length;j++){
     const k=offsets[j],u=4*j,f=strength*source[u+3]
     original[k]=Math.round(source[u]*(1-f))
     original[k+1]=Math.round(source[u+1]*(1-.86*f))
     original[k+2]=Math.round(source[u+2]*(1-.55*f))
   }
   color.needsUpdate=true
 }
}
