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
