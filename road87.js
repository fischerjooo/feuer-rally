import * as T from 'three'

// Road-space strip indices pin both gutters and ruts through width changes.
// Separate negative domain leaves rock UVs and ordinary scenery alone.
const pixels=[2,8,16,26,80,96,112,128,144,160,176,230,240,248,254]
export const roadU=(k,gravel)=>-4096+(gravel? .5:0)+pixels[k]/512

export function surfaceTile(){
 const size=512, height=256, data=new Uint8ClampedArray(size*height*4)
 let seed=87
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)|0)>>>0)/4294967296
 for(let y=0;y<height;y++){
  const phase=y*Math.PI/128
  const sway=2.8*Math.sin(phase)+1.3*Math.sin(phase*3)
  // Hoist the side profiles out of the texel loop without changing
  // the seed sequence or the relative wear between the two materials.
  for(let block=0;block<4;block++){
   const side=block%2?1:-1,t=phase+side
   const center=side*(29+Math.cos(t*4)), edgeA=1.6*Math.sin(5*t), edgeB=1.3*Math.cos(11*t)
   const offset=.32*Math.cos(t*12), groove=.09*Math.sin(3*t), drift=Math.sin(t*4)
   for(let x=block*128;x<(block+1)*128;x++){
    const grit=x>=256, lateral=(x&255)-127.5
    const a=Math.abs(lateral)
    const rut=Math.abs(lateral-sway-center)
    const edge=a-102+edgeA+edgeB+5*(rand()-.5)
    const broken=Math.max(0,1-Math.abs(edge)*.17)
    const pressed=Math.max(0,1-rut/10)
    const streak=pressed?Math.sin(rut*1.7+offset)*.09+.06*Math.cos(rut*.87):0
    const grain=rand()-.5
    const loose=grit?1-pressed*.77:edge>0?1:.26
    const stone=rand()<loose*(.08+broken*.27)?rand()-.74:0
    const base=.79+grain*(.17+.33*loose)+stone*.87
      +pressed*(streak-.13+groove)-.29*broken
      +.048*Math.cos(.82*a+drift)+.045*Math.sin(t*6+a*.32)
    const dust=grit?grain*.06:broken*.18
    const i=(x+y*size)*4
    data[i]=255*(base+dust)
    data[i+1]=255*base
    data[i+2]=255*(base-dust)
   }
  }
 }
 // Prefilter small-scale relief along the same mip chain as the albedo.
 for(let i=0;i<data.length;i+=4){
  const previous=(i-2048)&(data.length-1)
  data[i+3]=128+.48*(data[previous]-data[i])
 }
 const tile=new T.DataTexture(new Uint8Array(data.buffer),size,height)
 tile.wrapT=T.RepeatWrapping
 tile.generateMipmaps=true
 tile.minFilter=T.LinearMipmapLinearFilter
 tile.magFilter=T.LinearFilter
 tile.needsUpdate=true
 return tile
}

export function pavement(material,tile){
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-pavement'
 material.onBeforeCompile=s=>{
  compile(s)
  s.uniforms.pavement={value:tile}
  s.fragmentShader='uniform sampler2D pavement;\n'+s.fragmentShader.replace('texture2D(map,vMapUv)',
    '(vMapUv.x < -4095. ? texture2D(pavement,vMapUv+vec2(4096.,0.)) : texture2D(map,vMapUv))')
 }
}

// Shared transition row. Dust migrates onto the sealed approach,
// with the wheels sweeping it away first. Surface IDs stay exact.
export function roadMaterial(road,t,k,d,gravel){
 if(Math.abs(d)>road[t].width)return 0x705941
 const worn=k===5||k===9
 if(t>0&&road[t-1].gravel!==road[t].gravel)
  return worn?0x605958:Math.abs(d)>1.42?0xb39876:0x917d69
 return gravel?(worn?0xa98660:0xc6a579):(worn?0x474955:0x565963)
}

// Low reuses the mineral sampler. Bake variation into the two wheel
// paths and crumbly margins once per surveyed vertex, including joins.
export function wear(t,k){
 if(k===5||k===9)return .84+.13*Math.sin(t*.39+k)+.07*Math.cos(t*.76)
 if(k===3||k===11)return .81+.15*Math.cos(t*1.21+k)
 return 1
}

// Use the existing water-depth mask. Sealed wheel paths reflect more
// diffuse sky than porous gravel. Keep the original verge response.
export function poolReturn(pool,bed,d){
 const gain=Math.abs(d)>=bed.width?.29:bed.gravel?.42:.54
 return (pool-.46)**2*gain
}
