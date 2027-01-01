import * as T from 'three'
import {road,lake,sierra} from './stage.js'

// World-aligned relief below the surveyed shoulders. Shared vertices even
// where the road folds back on itself. This layer is outside wheel support.
export function valleyFloor(world,map){
 const pitch=18,n=27,half=(n-1)/2
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(n*n*3),3)
 const colors=new T.BufferAttribute(new Uint8Array(n*n*3),3,true)
 const uv=new T.BufferAttribute(new Float32Array(n*n*2),2)
 const ix=[]
 for(let j=1;j<n;j++)for(let i=1;i<n;i++){
   const k=j*n+i
   ix.push(k-n-1,k-1,k,k-n-1,k,k-n)
 }
 geo.setIndex(ix);geo.setAttribute('position',pos);geo.setAttribute('color',colors);geo.setAttribute('uv',uv)
 // Bake distant aerial perspective at shared vertices. Keep the terrain
 // texture on the near slopes and the normal scene colour conversion.
 const mat=new T.ShaderMaterial({
  vertexColors:true,
  uniforms:{stone:{value:map},haze:{value:world.fog?.color??new T.Color()},density:{value:world.fog?.density??0}},
  vertexShader:`
   varying vec3 ground;
   varying vec2 coord;
   varying float cover;
   uniform float density;
   void main(){
    vec4 eye=modelViewMatrix*vec4(position,1.);
    float u=eye.z*density;
    cover=exp(-u*u);
    coord=uv;
    ground=color;
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying vec3 ground;
   varying vec2 coord;
   varying float cover;
   uniform sampler2D stone;
   uniform vec3 haze;
   void main(){
    gl_FragColor=vec4(mix(haze,ground*texture2D(stone,coord).rgb,cover),1.);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(geo,mat)
 // Fill only the pixels left open by the foreground, before the skyline.
 mesh.renderOrder=900
 mesh.frustumCulled=false
 world.add(mesh)
 const {sin,cos,min,max}=Math
 // Bin by world coordinates so nearby hairpin legs share one drainage field.
 const bins=new Map(),key=(x,z)=>x*65536+z
 for(let i=0;i<road.length;i+=10){
   const p=road[i],a=Math.floor(p.x/128),b=Math.floor(-p.y/128)
   for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++){
     const id=key(a+j,b+k)
     if(!bins.has(id))bins.set(id,[])
     bins.get(id).push(p)
   }
 }
 const green=new T.Color(lake?0x536947:sierra?0xb78752:0x728846)
 const rock=new T.Color(sierra?0x8b4d32:lake?0x344e48:0x494c43)
 function sample(x,z){
   let weight=0,h=0,d=500,ceiling=Infinity
   for(const p of bins.get(key(Math.floor(x/128),Math.floor(z/128)))??[]){
     const q=(x-p.x)**2+(z+p.y)**2
     const r=Math.sqrt(q)
     d=min(d,r)
     const w=1/(900+q)**2
     weight+=w;h+=p.h*w
     ceiling=min(ceiling,p.h-6+.18*max(0,r-44))
   }
   const shoulder=min(1,max(0,(d-23)/95))
   const stream=sin(x*.031+cos(z*.038))+.52*cos(z*.057+x*.036)
   const spur=cos(z*.021+x*.018+stream*.4)+.35*sin(x*.093-z*.053)
   const height=min(ceiling,h/(weight||1)-6+shoulder*((lake?7:23)*spur-6-10*Math.abs(stream)))
   const color=green.clone().lerp(rock,min(1,.52-.23*spur+.16*stream))
   return {height,color}
 }
 let lastX,lastZ,cache=new Map()
 return (x,z)=>{
   const cx=Math.round(x/pitch),cz=Math.round(z/pitch)
   if(cx===lastX&&cz===lastZ)return
   lastX=cx;lastZ=cz
   const next=new Map()
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const a=cx+i-half,b=cz+j-half,k=key(a,b)
     next.set(k,cache.get(k)??sample(a*pitch,b*pitch))
   }
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const a=cx+i-half,b=cz+j-half,k=key(a,b),v=j*n+i
     const {height,color}=next.get(k)
     const light=max(.38,min(1.4,.94+.4*((next.get(k+65536)?.height??height)-height)/pitch))
     colors.setXYZ(v,color.r*light,color.g*light,color.b*light)
     uv.setXY(v,a*.37,b*.37)
     pos.setXYZ(v,a*pitch,height,b*pitch)
   }
   cache=next
   pos.needsUpdate=colors.needsUpdate=uv.needsUpdate=true
 }
}
