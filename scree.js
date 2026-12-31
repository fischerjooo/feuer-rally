// Cut a triangular footprint inside one surveyed verge face. Its six
// surrounding triangles plus three facets replace the face and eight
// faces of the old octahedron. No decal, depth bias or new collider.
export function scree(v,c,u,start,size,seed,cloud){
 const a=[]
 for(let j=0;j<3;j++){
  const p=start+3*j,q=p/3*2
  a.push([...v.slice(p,p+3),...c.slice(p,p+3),u[q],u[q+1]])
 }
 const x=.21+.29*seed,y=.19+.17*(1-seed)
 const center=a[0].map((value,k)=>value*(1-x-y)+a[1][k]*x+a[2][k]*y)
 const rim=a.map((point,j)=>{
  const r=size*(1.38+.61*((j+seed*3)%1.7))
  return point.map((value,k)=>center[k]+r*(value-center[k]))
 })
 // Darken the ground at the base, biased away from the key light.
 const contact=rim.map(point=>{
  const b=point.slice()
  const shade=.92-size*(cloud?.75:1.35)-.24*((b[0]-center[0])*.87+(b[2]-center[2])*.49)
  for(let k=3;k<6;k++)b[k]*=shade
  return b
 })
 const rock=(p,g)=>[...p.slice(0,3),g*.26,g*.205,g*.15,p[0]/3,p[2]/3]
 const top=rock(center,(cloud?.72:1.12)+.26*seed)
 top[1]+=size*(.68+.28*seed)
 const base=rim.map(p=>rock(p,cloud?.28:.43))
 let index=start
 function emit(p){
  v[index]=p[0];v[index+1]=p[1];v[index+2]=p[2]
  c[index]=p[3];c[index+1]=p[4];c[index+2]=p[5]
  u[index/3*2]=p[6];u[index/3*2+1]=p[7]
  index+=3
  if(index===start+9)index=v.length
 }
 for(let j=0;j<3;j++){
  const k=(j+1)%3
  emit(a[j]);emit(a[k]);emit(contact[k])
  emit(a[j]);emit(contact[k]);emit(contact[j])
  emit(base[j]);emit(base[k]);emit(top)
 }
}
