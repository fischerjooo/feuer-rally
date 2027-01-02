import * as T from 'three'
import {road,lake,sierra} from './stage.js'

// A world-locked 192 m ground-cover tile. Broken stands follow
// branching draws, leaving the intervening ridges as open grass.
// Bake crown variation and exposed grass into one mip chain.
function watershed(){
 const n=128,data=new Uint8Array(n*n*4)
 const {cos,sin,PI}=Math
 let seed=971
 function rand(){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   return seed/4294967296
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const x=i*2*PI/n,y=j*2*PI/n
   const bend=sin(y+2*x)+.35*cos(3*y-x)
   const basin=sin(2*x-y+bend)+.6*cos(3*x+2*y-bend)+.32*sin(8*x+7*y)
   const crown=basin+.86*rand()>(sierra?1.23:lake?.23:.57)
   const light=crown?54+rand()*74:172+rand()*69
   const k=4*(j*n+i)
   data[k]=light*(crown?.59:1)
   data[k+1]=light*(crown?.83:1)
   data[k+2]=light*(crown?1.12:.81)
   data[k+3]=255
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true
 map.needsUpdate=true
 return map
}

// World-aligned relief below the surveyed shoulders. Shared vertices even
// where the road folds back on itself. This layer is outside wheel support.
export function valleyFloor(world){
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
  uniforms:{stone:{value:watershed()},haze:{value:world.fog?.color??new T.Color()},density:{value:world.fog?.density??0}},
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
 const green=new T.Color(lake?0x64794d:sierra?0xc19058:0x84974d)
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
   const color=green.clone().lerp(rock,min(1,.49-.36*spur+.27*stream))
   return {height,color}
 }
 // Two fixed grids preserve the exact world lattice on reverse and jumps.
 // A one-cell move samples one entering strip, retaining 702 of 729 cells.
 let lastX,lastZ,cache=new Array(n*n),next=new Array(n*n)
 return (x,z)=>{
   const cx=Math.round(x/pitch),cz=Math.round(z/pitch)
   if(cx===lastX&&cz===lastZ)return
   const dx=cx-lastX,dz=cz-lastZ
   let fresh=0
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const a=i+dx,b=j+dz,v=j*n+i
     if(a>=0&&a<n&&b>=0&&b<n)next[v]=cache[b*n+a]
     else{
       next[v]=sample((cx+i-half)*pitch,(cz+j-half)*pitch)
       fresh++
     }
   }
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const a=cx+i-half,b=cz+j-half,v=j*n+i
     const cell=next[v],{height,color}=cell
     // Upward normal dotted with the stage sun (-80, elevation, -45).
     // Never cache the edge fallback when a strip enters the grid.
     let light=.86
     if(i<n-1&&j<n-1){
       if(cell.light===undefined){
         const dx=(next[v+1].height-height)/pitch,dz=(next[v+n].height-height)/pitch
         const elevation=lake?.6:sierra?.875:.675
         const sun=(dx+.5625*dz+elevation)/Math.sqrt((1+dx*dx+dz*dz)*(1.31640625+elevation*elevation))
         cell.light=.40+1.04*max(0,sun)
       }
       light=cell.light
     }
     colors.setXYZ(v,color.r*light,color.g*light,color.b*light)
     uv.setXY(v,(a*.8+b*.6)*.09375,(b*.8-a*.6)*.09375)
     pos.setXYZ(v,a*pitch,height,b*pitch)
   }
   const old=cache
   cache=next
   next=old
   lastX=cx;lastZ=cz
   pos.needsUpdate=colors.needsUpdate=uv.needsUpdate=true
   return fresh
 }
}
