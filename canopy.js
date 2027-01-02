import {road} from './stage.js'
import {footing} from './geology.js'
const {sin,cos,abs,max,min}=Math
const unit=x=>min(1,max(0,x))
// Relative exposure along this particular 150 m climb. No simulated rainfall.
export function habitat(i,side){
 const p=road[i],grade=(road[i+2].h-p.h)/2
 const slope=(footing(i,side,12)-footing(i,side,9))/3
 const exposure=unit(p.h/163+.24*abs(slope))
 const wet=unit(.57+.22*cos(i*.032+side)+.18*sin(i*.095)-exposure*.4-abs(grade)*2)
 const grove=unit(.54+.37*sin(i*.043+side*2)+.26*cos(i*.091))
 return {wet,grove,exposure,density:(.23+.62*grove+.22*wet)*(1-.54*exposure)*unit(1.2-abs(slope))}
}
// Emit directly into the road batch. No scene nodes, textures or materials per plant.
export function growth(verts,colors,uv,at,p,side,stand,env,rand,detail){
 const {wet,grove,exposure}=env
 function tri(a,b,c,rgb,shade,light){
  verts.push(...a,...b,...c);uv.push(0,0,.14,0,.07,.12)
  for(const k of light??[.76,.94,1.18])for(const channel of rgb)colors.push(channel*k*shade)
 }
 function tuft([x,y,z],r,h,tone,n){
  const start=rand()*6.28,lean=(rand()-.5)*r
  const ring=Array.from({length:n},(_,j)=>{
   const a=start+6.2831853*j/n,b=r*(.7+rand()*.46)
   return [x+cos(a)*b,y+h*(rand()-.42)*.38,z+sin(a)*b]
  })
  const tip=[x+lean,y+h,z+.14*r]
  for(let j=0;j<n;j++)tri(ring[j],ring[(j+1)%n],tip,tone,.56+.33*cos(start+j*6.28/n)+.22*rand())
 }
 if(stand)tree(tri,at,p,stand,env,rand)
 ;[verts,colors,uv]=detail
 const grasses=1+Math.floor(4*wet+grove*3)
 for(let j=0;j<grasses;j++){
  const d=side*(p.width+1.18+rand()*1.57)
  const v=at(p,d,-.03)
  const h=.09+.26*wet+.14*rand()
  const w=.09+rand()*.17,angle=rand()*6.28, gust=(rand()-.5)*.18
  for(let k=0;k<3;k++){
   const a=angle+k*2.09,r=w*(.46+rand()*.54)
   const [x,y,z]=v,dx=r*cos(a),dz=r*sin(a)
   tri(v,[x+dx,y,z+dz],[x+dx*.86+gust,y+h*(.49+rand()*.59),z+dz],
     wet>.38?[.26,.3,.075]:[.54,.375,.15],.48+.18*k+.2*rand())
  }
 }
 if(grove>.47&&rand()<.58){
  const d=p.width+4.13
  tuft(at(p,side*d,footing(p.s,side,d)),.87,.44+wet*.86,[.21,.29,.078],6)
 }
}

export function tree(tri,at,p,stand,{wet,grove,exposure},rand){
  const {d,base,h}=stand
  const [x,y,z]=at(p,d,base)
  const deciduous=wet>.46&&exposure<.69
  // Preserve the shared scenery stream. Use the old per-tree random budget
  // for this tree only, so its shape cannot move the plants downstream.
  const budget=deciduous?249:158
  let cursor=0
  const next=()=>{cursor++;return rand()}
  const phase=next()*6.283,wind=(next()-.5)*h*(.06+.09*exposure)
  const radius=.095+.009*h+.045*next()
  const stem=[.115,.064,.033]
  const root=[],neck=[]
  // Sink a flared base through the local slope. No random vertical crown
  // displacement on trunk vertices, even on the tallest firs.
  for(let j=0;j<5;j++){
   const a=phase+j*2*Math.PI/5,dx=cos(a),dz=sin(a)
   root.push([x+dx*radius*1.44,y-.48,z+dz*radius*1.44])
   neck.push([x+dx*radius*.49+wind*.37,y+h*.59,z+dz*radius*.49])
  }
  for(let j=0;j<5;j++){
   const b=(j+1)%5,tone=.72+.28*cos(phase+j*1.257)
   tri(root[j],root[b],neck[j],stem,tone)
   tri(neck[j],root[b],neck[b],stem,tone)
   if(j<4){
    const a=phase+j*1.257
    const toe=[x+cos(a)*radius*3.2,y-.34,z+sin(a)*radius*3.2]
    tri(root[j],toe,[x+radius*cos(a),y+.52,z+radius*sin(a)],stem,tone)
   }
  }
  // Bake sun-facing outer growth and sheltered inner foliage per shared
  // point. The light points towards (-80,54,-45) on Falkengrat.
  function foliage(a,b,c,tone){
   tri(a,b,c,tone,1,[a.light,b.light,c.light])
  }
  function lit(point,value){
   point.light=min(1.45,value)
   return point
  }
  const sun=a=>.5-.435*cos(a)-.245*sin(a)
  if(deciduous){
   const leaf=next()<.23?[.38,.29,.057]:[.105+.15*grove,.245+.14*wet,.052]
   const narrow=next(),fork=1.95+.85*next()
   for(let j=0;j<3;j++){
    const a=phase+j*fork,b=(j===2?.038:.11+.046*next())*h
    const cy=.5+.102*j+.045*next()+narrow*.028*j,r=h*(.236+.046*next()-.06*narrow)
    const center=[x+b*cos(a)+wind*cy,y+h*cy,z+b*sin(a)]
    const lower=[],upper=[]
    const open=.54+j*.21
    for(let k=0;k<4;k++){
     const f=a+k*Math.PI/2,g=f+.77,m=r*(.84+.28*next()),n=r*(.78+.28*next())
     const flank=cos(f-a)
     lower.push(lit([center[0]+m*cos(f),center[1]-r*(.12+.32*next()),center[2]+m*sin(f)],
       .23+.35*sun(f)+.08*flank))
     upper.push(lit([center[0]+n*cos(g),center[1]+r*(.28+.34*next()),center[2]+n*sin(g)],
       .43+open*(.15+.71*sun(g))+.11*cos(g-a)))
    }
    const tip=lit([center[0]+wind*.26,center[1]+r*(.88+.21*next()),center[2]],.7+.59*open)
    const bottom=lit([center[0],center[1]-r*.78,center[2]],.21)
    for(let k=0;k<4;k++){
     const t=(k+1)%4
     foliage(lower[k],lower[t],upper[k],leaf)
     foliage(upper[k],lower[t],upper[t],leaf)
     foliage(upper[k],upper[t],tip,leaf)
     foliage(lower[t],lower[k],bottom,leaf)
    }
    for(let k=0;k<(j===2?3:2);k++)
     tri(neck[(j+k)%5],neck[(j+k+1)%5],center,stem,.73)
   }
  }else{
   const tone=[.033+.04*wet,.127+.09*grove,.067+.045*exposure]
   const skirt=.13+.26*next(),spread=.128+.095*next()-.018*exposure
   const taper=.15+.065*next()
   for(let j=0;j<4;j++){
    const low=skirt+j*(.78-skirt)/3,r=h*spread*(1-j*taper)
    const tip=lit([x+wind*(low+.25),y+h*min(1,low+.34),z],j===3?1.39:.63+.12*j)
    const rim=[]
    for(let k=0;k<7;k++){
     const a=phase+k*.898+j*2.4,b=r*(.51+.61*next())
     const drop=(b/r-.8)*.64
     rim.push(lit([x+low*wind+cos(a)*b,y+h*low+r*((next()-.53)*.42-drop),z+sin(a)*b],
       .26+.11*j+.76*sun(a)+drop))
    }
    for(let k=0;k<7;k++)foliage(rim[k],rim[(k+1)%7],tip,tone)
   }
  }
  // Advance past unused samples so the next stand stays in place.
  while(cursor++<budget)rand()
}
