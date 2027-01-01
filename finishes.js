import * as T from 'three'

// One mip chain. RGB = linear aggregate tint, alpha = baked microfacet relief.
// Fixed sunlight makes prefiltering the aggregate gradient cheap and stable.
export function aggregate(ctx,quality,wet=false){
 const n=128,source=ctx.getImageData(0,0,n,n).data
 const data=new Uint8Array(source)
 const sample=(x,y)=>source[4*((x&127)+128*(y&127))]/255
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const a=sample(x-1,y)-sample(x+1,y),b=sample(x,y-1)-sample(x,y+1)
   const relief=(-.8*a-.45*b)/Math.hypot(1,a,b)
   data[4*(x+n*y)+3]=Math.round(128+117*relief)
 }
 const tile=new T.DataTexture(data,n,n)
 tile.flipY=true
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tile.generateMipmaps=true;tile.minFilter=T.LinearMipmapLinearFilter
 tile.magFilter=T.LinearFilter;tile.colorSpace=T.NoColorSpace;tile.needsUpdate=true
 const m=new T.MeshLambertMaterial({map:tile,vertexColors:true,flatShading:true,side:T.DoubleSide})
 m.customProgramCacheKey=()=>quality+wet
 m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
     vec4 mineral=texture2D(map,vMapUv);
     float closeUp=1.-smoothstep(9.,38.,vViewPosition.z);
     diffuseColor.rgb*=mineral.rgb*(1.+(mineral.a-.502)*closeUp*${quality==='low'?'0.0':'0.83'});
   `)
   if(quality==='detail')s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     // Single dry dielectric GGX sunlight lobe, faded before the far field.
     if(closeUp>0.){
       float ground=smoothstep(.24,.62,inverseTransformDirection(normal,viewMatrix).y);
       vec3 L=directionalLights[0].direction,V=normalize(vViewPosition);
       vec3 H=normalize(V+L);
       float nl=max(dot(normal,L),0.),nv=max(dot(normal,V),.001);
       float nh=max(dot(normal,H),0.),vh=max(dot(V,H),0.);
       float rough=${wet?'.65-.22*mineral.r':'.95-.23*mineral.r'}, a2=pow(rough,4.);
       float d=nh*nh*(a2-1.)+1., k=(rough+1.)*(rough+1.)*.125;
       float spec=a2*(.04+.96*pow(1.-min(vh,1.),5.))/(12.56637*d*d*mix(nv,1.,k)*mix(nl,1.,k));
       outgoingLight+=directionalLights[0].color*(spec*nl*closeUp*ground);
     }
     #include <opaque_fragment>`)
 }
 return m
}
// Packed per-vertex clear coat, roughness, metal and road film. Linear RGB.
export function finish(g,values){
 const p=g.attributes.position, data=new Uint8Array(p.count*4)
 for(let i=0;i<p.count;i++){
  const dust=values[0]===.8?Math.min(1,Math.max(0,.94-p.getY(i))):0
  data.set([values[0]*255*(1-dust),255*Math.min(1,values[1]+dust*.56),255*values[2],255*dust],4*i)
 }
 g.setAttribute('finish',new T.Uint8BufferAttribute(data,4,true))
}
// Baked angular probe. The camera-centred mountain rings give the same
// horizon in world space for the entire drive. No screen or scene capture.
export function stageProbe(peaks,sky,soil,cloud){
 const n=32,bins=96,heights=new Float32Array(bins),stone=[]
 const {position:p,color:c}=peaks.geometry.attributes
 function bin(x,z){return Math.floor((Math.atan2(z,x)/Math.PI*.5+.5)*bins)%bins}
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),b=bin(x,z),h=p.getY(i)/Math.hypot(x,z)
   if(h>heights[b]){
     heights[b]=h
     stone[b]=new T.Color().fromBufferAttribute(c,i)
   }
 }
 const tint=new T.Color(),ground=new T.Color(soil)
 const ridge=new T.Color(cloud?0x465567:0x36414b)
 const faces=[]
 for(let f=0;f<6;f++){
   const data=new Uint8Array(4*n*n)
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const a=(i+.5)*2/n-1,b=(j+.5)*2/n-1
     const [x,y,z]=[[1,-b,-a],[-1,-b,a],[a,1,b],[a,-1,-b],[a,-b,1],[-a,-b,-1]][f]
     const h=y/Math.hypot(x,z),k=bin(x,z)
     if(h<0)tint.copy(ground).multiplyScalar(.45+.37/(1+h*h))
     else if(h<heights[k])tint.copy(ridge).lerp(stone[k],.19+.43*h/heights[k])
     else{
       const row=Math.round((1-y/Math.hypot(x,y,z))*225)*4
       tint.setRGB(sky[row]/255,sky[row+1]/255,sky[row+2]/255,T.SRGBColorSpace)
     }
     const u=(j*n+i)*4
     data[u]=Math.round(255*tint.r);data[u+1]=Math.round(255*tint.g);data[u+2]=Math.round(255*tint.b);data[u+3]=255
   }
   faces.push(new T.DataTexture(data,n,n))
 }
 const probe=new T.CubeTexture(faces)
 probe.generateMipmaps=true
 probe.minFilter=T.LinearMipmapLinearFilter
 probe.needsUpdate=true
 return probe
}
export function paint(probe=null,cloud=false){
 const m=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,clearcoat:1,clearcoatRoughness:.21})
 const film=m.userData.roadFilm=new Float32Array(4)
 m.onBeforeCompile=s=>{
  s.uniforms.ridgeMap={value:probe}
  s.uniforms.roadFilm={value:film}
  s.uniforms.rainFilm={value:cloud?.65:0}
  s.vertexShader='uniform vec4 roadFilm; attribute vec4 finish; varying vec4 coat; varying vec3 localP; varying float upward;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=finish; localP=position; upward=normal.y;'+
   `if(finish.a>0.){
        // Rear wake spreads inward. Keep the flanks biased toward the nearest wheel.
        vec2 side=mix(roadFilm.xy,roadFilm.zw,smoothstep(-.54,.54,localP.x));
        float pickup=mix(side.x,side.y,smoothstep(-1.16,1.39,localP.z));
        float plume=.34+.55*abs(localP.x)+.19*smoothstep(1.4,1.9,localP.z);
        coat.a=clamp(coat.a*(.16+pickup*2.6*plume),0.,1.);
   }`)
  s.fragmentShader='uniform samplerCube ridgeMap; uniform float rainFilm; varying vec4 coat; varying vec3 localP; varying float upward;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
      // Bonnet surfaces are double-sided and mirrored. Darken the exposed underside.
      bool liner=localP.z<-.72 && localP.y>.62 && abs(localP.x)<.712 && coat.r>.28 && (gl_FrontFacing?upward:-upward)<-.12;
      float mud=0.;
      if(liner)diffuseColor.rgb=vec3(.009,.011,.016);
      else if(coat.a>0.0){
        vec3 cell=floor(localP*104.);
        float fleck=fract(dot(fract(cell*.1031),fract(cell.yzx*.0973))*47.);
        mud=coat.a*(.33+.63*step(.59,fleck));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.085,.038),mud);
      }`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=liner?.96:mix(coat.g,.94,mud);')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=coat.b;')
    .replace('#include <lights_physical_fragment>',T.ShaderChunk.lights_physical_fragment.replace('material.clearcoat = clearcoat;', 'material.clearcoat = liner?0.0:coat.r*(1.-mud);').replace('material.clearcoatRoughness = clearcoatRoughness;', 'material.clearcoatRoughness = mix(.19,.10,rainFilm)+mud*.42;'))
    .replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      if(material.clearcoat>.04 || coat.b>.1){
        float gloss=material.clearcoat*(1.-mud);
        float fresnel=.04+.96*pow(1.-clamp(dot(eye,normal),0.,1.),5.);
        vec3 reflection=textureCube(ridgeMap,reflected,roughnessFactor*2.5).rgb;
        float energy=gloss*min(.59,fresnel)*(1.+rainFilm*.13);
        outgoingLight=outgoingLight*(1.-energy)+reflection*(energy*1.42+coat.b*(.48-.33*coat.g));
      }
      #include <opaque_fragment>`)
 }
 return m
}
