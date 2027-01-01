import * as T from 'three'
// Periodic skewed joint cells, baked once. Two intersecting fault sets,
// shadow in the joint, sunlit lip, and residual aggregate at small scales.
export function limestone(ctx){
 const n=128, data=ctx.getImageData(0,0,n,n).data
 const {sin,cos,abs,min,max,floor}=Math
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n,y=j/n,t=2*Math.PI,a=x*t,b=y*t
  const o=4*(j*n+i), grain=data[o]/255-.78
  const u=x*3+y+.28*sin(b+a)+.10*cos(4*b-a)+grain*.14
  const v=y*5-x+.28*cos(a)+.12*sin(4*a+b)+grain*.16
  const bed=floor(v),joint=u+.13*sin(a+2*b),block=floor(joint)
  const d=v-bed,e=joint-block
  const stain=sin(t*(block*5-bed)*3/16)*.21+.08*cos(a*4-b*3)
  const vein=min(d,1-d,min(e,1-e)+.12*max(0,sin(2*b-a)))
  const shade=.79+grain*.84+stain+.1*sin(2*b+a)+.08*cos(13*b-2*a)
    -.58*max(0,1-vein*13)+.17*max(0,1-abs(d-.115)*17)
  data[o]=data[o+1]=data[o+2]=shade*255
  data[o+3]=128
 }
 const map=new T.DataTexture(new Uint8Array(data),n,n)
 map.flipY=true
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
export function bedrock(material,tile){
 // Tagged UV domain is disjoint from the ordinary aggregate coordinates.
 const sample='uvRock.x>8192. ? texture2D(joints,uvRock) : texture2D(SOURCE,uvRock)'
 if(material.isShaderMaterial){
  material.uniforms.joints={value:tile}
  material.fragmentShader='uniform sampler2D joints;\n'+material.fragmentShader.replace('texture2D(tile,coord)', '('+sample.replaceAll('uvRock','coord').replace('SOURCE','tile')+')')
 }else{
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-joints'
  material.onBeforeCompile=s=>{
   compile(s)
   s.uniforms.joints={value:tile}
   s.fragmentShader='uniform sampler2D joints;\n'+s.fragmentShader.replace('texture2D(map,vMapUv)',sample.replaceAll('uvRock','vMapUv').replace('SOURCE','map'))
  }
 }
}

// Project dipping beds in metres. Evaluate by survey endpoint so the same
// ledge has identical mineral colour and coordinates on both adjoining faces.
export function bedding(station,side,y,d,k){
 const {sin,cos}=Math
 const fold=sin(station*.036+side)
 const level=y+.26*d+1.7*fold
 const joint=station+.29*y+.64*cos(.21*station+side)
 const deposit=.5+.5*sin(level*1.7+.32*cos(.53*joint))
 const fissure=.5+.5*cos(.88*joint+.35*level)
 const oxide=deposit*fissure
 const shade=(.79+.24*deposit+.21*fissure)*(k===2?.72:k===5?.84:1)
 return [16384+joint/7.2,level/4.9,shade,oxide]
}

// Low has no microfacet relief. Reuse that channel for limestone so all
// fragments sample one tile, including the baked mobile terrain shader.
export function packBeds(material,baked,tile){
 const data=material.map.image.data
 for(let i=0;i<data.length;i+=4)data[i+3]=tile.image.data[i]
 material.map.needsUpdate=true
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-packed-beds'
 material.onBeforeCompile=s=>{
  compile(s)
  s.fragmentShader=s.fragmentShader.replace('vec4 mineral=texture2D(map,vMapUv);',
    'vec4 mineral=texture2D(map,vMapUv); mineral.rgb=mix(mineral.rgb,mineral.aaa,step(8192.,vMapUv.x));')
 }
 if(baked)baked.fragmentShader=baked.fragmentShader.replace(
  'rgb*=1.+(texture2D(tile,coord).rgb-.78)*(.65*shade.a);',
  '{ vec4 mineral=texture2D(tile,coord); rgb*=1.+(mix(mineral.rgb,mineral.aaa,step(8192.,coord.x))-.78)*(.65*shade.a); }')
}

// Project onto the coordinate plane with the largest triangle area.
// Adjacent faces on the same plane share phase in world metres. Vertical
// courses use elevation, caps use the horizontal footprint.
export function rockPlane(a,b,c){
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
 const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
 const nx=Math.abs(y*w-z*v),ny=Math.abs(z*u-x*w),nz=Math.abs(x*v-y*u)
 return ny>=nx&&ny>=nz?1:nx>nz?0:2
}
export function rockUV(p,axis){
 return [p[axis===0?2:0]/3.8,p[axis===1?2:1]/3.2]
}

// Keep the buried course fixed. Cut a sloping crown from the original
// envelope, with neighbouring spurs sharing a dip and locally broken tips.
export function cutProfile(t,side,desert){
 const dip=Math.sin(t*.057+side*2)
 const split=Math.cos(t*1.723+side)
 const erosion=.5+.5*Math.sin(t*.597+side)
 const taper=.98-.28*erosion
 return (k,j)=>{
   if(!k)return [1,0]
   const along=j<2?1:-1
   const across=j===0||j===3?side:-side
   const fall=.5+.5*(.58*along*dip+.42*across*split)
   const ledge=(desert?.21:.29)*erosion*(1-fall)
   const fracture=.5+.5*Math.sin(j*2.1+t*1.37+side)
   if(k===3)return [taper-.27*fracture,-(.04*erosion+(desert?.30:.41)*fall+.11*fracture)]
   return [k===1?1-.07*fall:.96-.25*fracture-.16*erosion,ledge-(k===1?.08:.03)*fall]
 }
}
