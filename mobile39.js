import * as T from 'three'
// Static daylight. Orient two-sided facets toward the sky, including
// underside-wound road tiles. Store tint in the same RGB8 stream as Low.
export function bake39(g,sun,sky){
 const p=g.attributes.position,c=g.attributes.color
 const a=new T.Vector3(),b=a.clone(),n=a.clone(),L=sun.position.clone().normalize()
 const light=new T.Color()
 for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i)
  b.fromBufferAttribute(p,i+1).sub(a)
  n.fromBufferAttribute(p,i+2).sub(a).cross(b).normalize()
  if(n.y<0)n.negate()
  light.copy(sky.groundColor).lerp(sky.color,.5+.5*n.y).multiplyScalar(sky.intensity)
  light.r+=sun.color.r*sun.intensity*Math.max(0,n.dot(L))
  light.g+=sun.color.g*sun.intensity*Math.max(0,n.dot(L))
  light.b+=sun.color.b*sun.intensity*Math.max(0,n.dot(L))
  for(let j=i;j<i+3;j++)c.setXYZ(j,c.getX(j)*light.r/Math.PI,c.getY(j)*light.g/Math.PI,c.getZ(j)*light.b/Math.PI)
 }
}
export function mobile39(tile,fog){
 return new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
 uniforms:{tile:{value:tile},haze:{value:fog.color.clone().convertLinearToSRGB()},density:{value:fog.density}},
 vertexShader:`
 uniform float density;
 uniform vec3 haze;
 varying vec2 coord;
 varying vec4 shade;
 void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 float d=max(0.,-v.z);
 float air=exp(-density*density*d*d);
 coord=uv;
 shade=vec4(mix(haze,sqrt(color)*.89,air),air*(1.-smoothstep(28.,84.,d)));
 gl_Position=projectionMatrix*v;
 }`,
 fragmentShader:`
 varying vec2 coord;
 varying vec4 shade;
 uniform sampler2D tile;
 void main(){
 vec3 rgb=shade.rgb;
 if(shade.a>.001)rgb*=1.+(texture2D(tile,coord).rgb-.78)*(.65*shade.a);
 gl_FragColor=vec4(rgb,1.);
 }`})
}

// Shared bank normals for static daylight. Compensate each flat Lambert
// face in its existing linear tint stream, including across chunk seams.
// No extra attributes, lighting passes or runtime normal lookups.
export function bankLighting(sun,sky,point,last){
 const L=sun.position.clone().normalize()
 const corners=[0,1,2,2,1,3]
 const rows=new Array(8),u=new T.Vector3(),v=u.clone()
 function row(t,side){
   const key=(t&6)+(side>0?1:0)
   if(rows[key]?.t!==t)rows[key]={t,p:point(t,side),lit:[]}
   return rows[key]
 }
 function irradiance(n,out){
   if(n.y<0)n.negate()
   out.copy(sky.groundColor).lerp(sky.color,.5+.5*n.y).multiplyScalar(sky.intensity)
   return out.add(direct.copy(sun.color).multiplyScalar(sun.intensity*Math.max(0,n.dot(L))))
 }
 const direct=new T.Color(),flat=new T.Color(),a=u.clone(),b=u.clone(),c=u.clone()
 function light(t,side,k){
   const {p,lit}=row(t,side)
   if(!lit[k]){
     const prev=row(Math.max(0,t-2),side),next=row(Math.min(last,t+2),side)
     u.subVectors(next.p[k],prev.p[k])
     v.subVectors(p[Math.min(k+1,p.length-1)],p[Math.max(0,k-1)])
     lit[k]=irradiance(u.cross(v).normalize(),new T.Color())
   }
   return lit[k]
 }
 return (verts,colors,t,side,k)=>{
   for(let j=verts.length-18;j<verts.length;j+=9){
     a.fromArray(verts,j)
     b.fromArray(verts,j+3).sub(a)
     c.fromArray(verts,j+6).sub(a)
     irradiance(b.cross(c).normalize(),flat)
     for(let i=0;i<3;i++){
       const key=corners[(j===verts.length-18?0:3)+i]
       const shared=light(t+(key>>1)*2,side,k-1+(key&1))
       const start=j+3*i
       colors[start]*=shared.r/flat.r
       colors[start+1]*=shared.g/flat.g
       colors[start+2]*=shared.b/flat.b
     }
   }
 }
}
