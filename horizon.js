import * as T from 'three'

// Warm high air stays above the valley. Terrain and crowns fade into the
// shaded foothills at the streaming boundary, independently of the sky tint.
export function valley(cloud,lean){
 const mist=new T.Color(cloud?0x788a96:0x948780)
 // Match optical depth at each chunk cutoff, retaining some distant contrast.
 const range=lean?200:265
 return new T.FogExp2(mist,(cloud?1.84:1.64)/range)
}

// Distant relief follows the camera. Bake the sunlit spurs and shaded
// gullies once, sharing every slope ring including the wraparound seam.
export function horizon(cloud){
 const positions=[],colors=[],indices=[]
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
   const massif=.064*sin(4*a)+.047*cos(7*a)+.022*sin(13*a)
   const ridge=1-abs(sin(10*a+.7*sin(5*a)))
   const teeth=.012*sin(39*a)+.009*cos(73*a)+.005*sin(99*a)
   heights.push(.275-layer*.116+massif+.074*ridge+teeth)
  }
  const rings=[0,.18,.47,.92,2.7]
  for(const [j,t] of rings.entries()){
   for(let i=0;i<n;i++){
    const a=2*PI*i/n,b=a+layer*1.93
    // Wind the drainage lines obliquely down each flank.
    const flow=(layer===1?-.19:.16)+.086*sin(4*b)+.045*cos(8*b)
    const angle=a+Math.min(1,t)*flow
    const relief=sin(20*b+sin(7*b)+3*t)+.55*cos(35*b-4*t)
    const radius=r*(1-.09*t-.018*relief*Math.min(1,t))
    const h=j===4?-.82:heights[i]*(1-.64*t)-.24*t+.026*relief*t
    const slope=(heights[(i+n-1)%n]-heights[(i+1)%n])*n/(4*PI)
    const stone=sin(55*b+4*t+sin(17*b))+cos(36*b-5*t)
    const facet=unit(.49+.65*stone)
    const face=unit(.25+.23*cos(a-.52)+.38*slope*sin(a-.52)+.16*relief+.24*(facet-.5))
    const color=dark.clone().lerp(sun,face*(cloud?.18:.58)*(1-unit(t)))
    // Broken frost caps follow the high headwalls only.
    const frost=layer===0?unit((h-.305-.046*relief+.027*stone)*46):0
    color.lerp(snow,frost*.94)
    color.lerp(haze,unit(.42-.17*layer+.29*t))
    if(layer===2){
     // Cooler forested gullies and warmer exposed shoulders lose contrast
     // where the lower slopes disappear into valley mist.
     const shade=unit(.44-.32*relief+.16*cos(31*b))
     color.lerp(forest,shade*.45)
     color.lerp(mist,unit(.5+.38*t-h*.85))
    }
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
 return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide}))
}
