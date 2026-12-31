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
