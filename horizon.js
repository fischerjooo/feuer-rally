import * as T from 'three'

// Warm high air stays above the valley. Terrain and crowns fade into the
// shaded foothills at the streaming boundary, independently of the sky tint.
export function valley(cloud,lean){
 const mist=new T.Color(cloud?0x687d8a:0x756f69)
 // Match optical depth at each chunk cutoff, retaining some distant contrast.
 const range=lean?200:265
 return new T.FogExp2(mist,(cloud?1.84:1.64)/range)
}

// Bake fluted rock faces and drifted snow channels into a repeating strip.
// Derive lighting from adjacent heights so both sides of a spur agree.
function reliefMap(cloud,arid=false){
 const w=256,h=128,rgba=new Uint8Array(w*h*4)
 const {sin,cos,PI}=Math
 const row=new Float32Array(w)
 for(let j=0;j<h;j++){
  const t=j/(h-1)
  for(let i=0;i<w;i++){
   const a=2*PI*i/w
   // Tributaries converge downhill. Perturb both coordinates so ledges
   // cross the flutes instead of stretching one stripe down the cliff.
   const u=a+.086*sin(5*a+9*t)+.029*cos(13*a-21*t)
   const channel=sin(7*u+5*t+.45*sin(15*a))
   const fork=Math.abs(channel)-Math.max(0,.48-t)*1.7
   const joint=Math.min(Math.abs(channel),Math.abs(fork))
   const bed=46*t+1.9*sin(4*a)+.7*cos(16*a+12*t)+1.1*joint
   row[i]=.58+.35*sin(13*u+16*t)+.25*cos(23*u-42*t)
     +.18*sin(2*bed)+.14*cos(3*bed+9*a)-.56*Math.max(0,1-6*joint)
  }
  for(let i=0;i<w;i++){
   const slope=row[(i+1)%w]-row[(i+w-1)%w]
   const ice=Math.max(0,1-3*Math.abs(row[i])-2*t)
   // Broken ledges traverse the fall lines. Keep their frequency below
   // the texel limit and let the mip chain filter distant ridges.
   const a=i*2*PI/w
   const seam=sin(t*117+3*sin(4*a)+row[i]*2.7+sin(13*a+t*19))
   const fracture=sin(t*205+4*row[i]+sin(29*a+13*t)*2+sin(33*a-57*t))
   // Eroded ledges break at flutes. Steep lips catch the sun while
   // narrow gullies retain blue skylight. Bake into the same mip chain.
   const lip=Math.max(0,seam)**4
   const shade=Math.min(1,(1-t)*1.65)
   const face=(cloud?17:27)*slope+35*ice+34*(row[i]-.55)
   const ledge=((cloud?19:33)*(lip-.24)+12*seam+13*fracture)*Math.max(.12,1.4-t*1.6)
   const v=Math.max(0,Math.min(255,177+shade*(face+ledge)))
   const k=4*(j*w+i)
   const sky=shade*Math.max(0,177-v)*.35
   rgba[k]=v
   rgba[k+1]=v+sky*.45
   rgba[k+2]=v+sky
   rgba[k+3]=255
  }
 }
 // Lower slopes: bake stands along the same branching drainage as
 // the exposed rock. Each small crown shades its downslope neighbour.
 // Periodic horizontal addressing keeps both edges of the atlas joined.
 let seed=473
 function sample(){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   return seed/4294967296
 }
 for(let j=55;j<104;j++)for(let i=0;i<w;i++){
   const a=2*PI*i/w,t=j/(h-1)
   const gully=sin(7*a+5*t+.74*sin(4*a+9*t)+.45*sin(15*a))
   const patch=cos(15*a+sin(27*t+4*a))+sin(31*a-26*t)
   const shelter=.32+.17*gully+.23*patch+.11*cos(49*t+9*a)
   if(sample()>shelter*(arid?.26:.95))continue
   const height=2+Math.floor(sample()*(arid?2:5))
   const light=sample()*48+(arid?116:83)
   for(let y=0;y<height;y++){
     const width=y*3<height?0:1
     const row=j+y-height+1
     const alpha=Math.min(1,Math.max(0,(row-54)/18),(104-row)/22)
     for(let x=-width;x<=width;x++){
       const k=4*(row*w+(i+x+w)%w)
       const c=light+33*(1-y/height)-24*x
       rgba[k]+=alpha*(c*(arid?.96:.83)-rgba[k])
       rgba[k+1]+=alpha*(c-rgba[k+1])
       rgba[k+2]+=alpha*(c*.92-rgba[k+2])
     }
   }
 }
 const map=new T.DataTexture(rgba,w,h)
 map.wrapS=T.RepeatWrapping
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true
 map.needsUpdate=true
 return map
}

// Distant relief follows the camera. Bake the sunlit spurs and shaded
// gullies once, sharing every slope ring including the wraparound seam.
export function horizon(cloud){
 const positions=[],uv=[],colors=[],indices=[]
 const {sin,cos,PI,abs}=Math
 const haze=new T.Color(cloud?0xbccad1:0xe3cbb3)
 const mist=valley(cloud,false).color
 const forest=new T.Color(cloud?0x304654:0x36483f)
 const snow=new T.Color(cloud?0xd8e0e4:0xffefdc)
 const sun=new T.Color(cloud?0xb9c6cc:0xf1bb85)
 const unit=x=>Math.max(0,Math.min(1,x))
 for(let layer=0;layer<3;layer++){
  const r=810-198*layer,n=[240,192,144][layer],base=positions.length/3
  const dark=new T.Color((cloud?[0x596b83,0x445b70,0x2c4653]:[0x515e7b,0x364965,0x253e44])[layer])
  const heights=[]
  for(let i=0;i<n;i++){
   const a=i*2*PI/n+layer*1.93
   const massif=.077*sin(4*a)+.054*cos(7*a)+.026*sin(13*a)
   // Broad asymmetric spurs share the massif but break at different saddles.
   const fault=a+.073*sin(3*a)+.026*cos(9*a)
   const ridge=1-abs(sin(8*fault+sin(5*a)+.41*cos(11*a)))
   const teeth=.012*sin(39*a)+.009*cos(73*a)+.005*sin(99*a)
   // Glacial bowls cut into the back range. The lower foothills have
   // broader, less jagged saddles than the exposed alpine skyline.
   const bowl=Math.max(0,cos(6*a+sin(3*a)))**4
   // Uneven forest saddles sit below the pale middle range. Keep
   // all angular frequencies integral so the ridge wraps at 360°.
   if(layer===2){
    const spur=cos(6*a+.8*sin(4*a))
    heights.push(.064+.51*massif+.029*spur+.021*ridge+.009*sin(17*fault)+.004*cos(37*fault)-.018*bowl)
    continue
   }
   heights.push(.242-layer*.111+massif*(1-.22*layer)
     +(.084-.031*layer)*ridge+teeth*(1-.31*layer)-.042*bowl)
  }
  const rings=[0,.18,.47,.92,2.7]
  for(const [j,t] of rings.entries()){
   for(let i=0;i<n;i++){
    const a=2*PI*i/n,b=a+layer*1.93
    // Wind the drainage lines obliquely down each flank.
    const flow=.092*sin(4*b)+.056*cos(8*b)
    const angle=a+Math.min(1,t)*flow*(layer===2?.25:1)
    const relief=sin(20*b+sin(7*b)+3*t)+.55*cos(35*b-4*t)
    const radius=r*(1-.09*t-.018*relief*Math.min(1,t))
    const h=j===4?-.82:heights[i]*(1-.64*t)-.24*t+.026*relief*t
    const slope=(heights[(i+n-1)%n]-heights[(i+1)%n])*n/(4*PI)
    const stone=sin(55*b+4*t+sin(17*b))+cos(36*b-5*t)
    const facet=unit(.49+.65*stone)
    // Inward rock normal, tangent deflected by the crest gradient.
    // Project the stage sun (-80,54,-45) onto it, keeping cool sky fill.
    const twist=slope*(1-unit(t))+.56*relief
    const incidence=(cos(angle-.512)-twist*sin(angle-.512)+.25)/Math.sqrt(1.6+1.36*twist*twist)
    const face=unit(1.4*incidence-.48+.32*(facet-.5))
    const color=dark.clone().lerp(sun,face*(cloud?.17:.62)*(1-unit(t)))
    // Broken frost caps follow the high headwalls only.
    const frost=layer===0?unit((h-.296-.046*relief+.027*stone)*36):0
    color.lerp(snow,frost*(cloud?.62:.47+.51*face))
    color.lerp(haze,unit(.14-.09*layer+.55*t))
    if(layer===2){
     // A cooler forest band below exposed brows, broken by gullies
     // running obliquely across the slope. Fade into the original fog.
     const spur=sin(11*b+sin(6*b)+3*t)
     const shade=unit(.56-.22*relief+.19*cos(31*b)+.24*spur)
     const clearing=unit(.28+.5*face+.21*spur-.38*shade)
     color.copy(forest).lerp(sun,(cloud?.13:.32)*clearing*face)
     color.lerp(dark,.48*shade)
     color.lerp(mist,unit(.11+.68*t+.05*face+.08*spur))
    }
    // Fold the wrap at two spurs without splitting the ring or its indices.
    // The lower skirt samples neutral haze at the base of the relief.
    uv.push(Math.abs(i*2/n-1)*(layer===2?4.1:2.5-.25*layer)+.09*layer,layer===2?Math.min(1,.452+.83*t+.024*relief):unit(.79-1.54*h-.16*layer))
    positions.push(radius*cos(angle),r*h,radius*sin(angle))
    colors.push(color.r,color.g,color.b)
    if(j){
     const u=base+(j-1)*n+i,v=base+(j-1)*n+(i+1)%n
     indices.push(u,v,u+n,v,v+n,u+n)
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Uint8BufferAttribute(colors.map(c=>Math.round(c*255)),3,true))
 g.setIndex(indices)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 return new T.Mesh(g,new T.MeshBasicMaterial({map:reliefMap(cloud),color:new T.Color(255/177,255/177,255/177),vertexColors:true,fog:false,side:T.DoubleSide}))
}

// Share a single scattering colour across the valley, road, tree
// instances and the lower edge of the inner mountain belt.
export function basinMist(lake,sierra){
 return new T.Color(lake?0x966e77:sierra?0xc09069:0x8696a4)
}

// Two continuous belts replace the forty overlapping boulders behind
// each short course. Bake exposure once and use the same relief mip chain.
export function ranges(lake,sierra){
 const {sin,cos,PI,abs}=Math
 const positions=[],uv=[],colors=[],indices=[]
 const palette=lake?[0xc79a9c,0x966d85,0x654862,0x374056]:
  sierra?[0xffddb2,0xc18473,0xbc7450,0x77606a]:
  [0xf7eddc,0x92a6c1,0x84929a,0x465568]
 const [light,air,sun,shade]=palette.map(v=>new T.Color(v))
 const mist=basinMist(lake,sierra)
 const understory=new T.Color(lake?0x1d393d:sierra?0x553833:0x233d3a)
 for(let layer=0;layer<2;layer++){
  const n=layer?88:112,r=layer?490:820,start=positions.length/3
  const amplitude=(lake?.09:sierra?.174:.31)*(layer?.54:1)
  const heights=[]
  for(let i=0;i<n;i++){
   const a=i*2*PI/n+layer*1.7
   const fold=a+.09*sin(4*a)+.02*cos(11*a)
   const spur=1-abs(sin(7*fold+.48*cos(9*a)))
   const summit=sierra?Math.min(.96,.68+.58*spur):.62+.47*spur
   heights.push(amplitude*(summit+.21*cos(5*a)+.16*sin(3*a)+.063*sin(29*a)))
  }
  for(let j=0;j<3;j++)for(let i=0;i<=n;i++){
   const a=(i%n)*2*PI/n,h=heights[i%n]
   const slope=(heights[(i+n-1)%n]-heights[(i+1)%n])*n/(4*PI)
   // The skyline faces inward. Resolve crest slope against the same sun
   // azimuth as the road and let drainage twist the face below the crest.
   const gully=sin(13*a+1.1*sin(6*a)+layer+j*.53)
   const twist=slope*(j?.48:1)+.63*gully+.26*cos(33*a+j)
   const exposure=(cos(a-.512)-twist*sin(a-.512)+.31)/Math.hypot(1.26,twist)
   const t=Math.max(0,Math.min(1,1.28*exposure-.23))
   const color=shade.clone().lerp(layer?sun:light,(layer?.72:lake?.74:.64)*t)
   // Low sheltered spurs carry forest. High Sierra faces retain ochre.
   if(layer)color.lerp(understory,.38+.24*gully-.11*t)
   else color.lerp(air,.34+.09*gully)
   const angle=a+j*.037*sin(5*a+layer),radius=r*(1-.085*j)
   const y=j===0?h:j===1?.51*h-.052+.022*cos(17*a):-.85
   positions.push(radius*cos(angle),y*r,radius*sin(angle))
   if(j)color.lerp(layer?mist:air,j===1?.19:1)
   colors.push(color.r,color.g,color.b)
   uv.push(i/n*5, j===2?1:layer?(j===1?.96:.65-y*1.35):.48-y*1.35)
   if(i<n&&j){
    const k=start+(j-1)*(n+1)+i
    indices.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Uint8BufferAttribute(colors.map(c=>Math.round(c*255)),3,true))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 return new T.Mesh(g,new T.MeshBasicMaterial({map:reliefMap(lake,sierra),color:new T.Color(255/177,255/177,255/177),vertexColors:true,fog:false,side:T.DoubleSide}))
}
