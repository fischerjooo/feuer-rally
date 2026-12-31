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
 function tri(a,b,c,rgb,shade){
  verts.push(...a,...b,...c);uv.push(0,0,.14,0,.07,.12)
  for(const k of [.76,.94,1.18])for(const channel of rgb)colors.push(channel*k*shade)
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
  if(deciduous){
   const leaf=next()<.23?[.38,.29,.057]:[.105+.17*grove,.245+.14*wet,.052]
   for(let j=0;j<5;j++){
    const a=phase+j*2.4,b=j===4?0:(.12+.098*next())*h
    const cy=.49+.067*j+.07*next(),r=h*(.174+.085*next())
    const branch=[x+b*cos(a)+wind*cy,y+h*cy,z+b*sin(a)]
    tri(neck[j],root[j].map((v,k)=>v*.34+neck[j][k]*.66),branch,stem,.74)
    const rim=[]
    for(let k=0;k<5;k++){
     const f=a+k*1.257,s=r*(.68+.51*next())
     rim.push([branch[0]+s*cos(f),branch[1]+r*(next()-.5)*.55,branch[2]+s*sin(f)])
    }
    const tip=[branch[0]+wind*.23,branch[1]+r*(.77+next()*.56),branch[2]]
    const bottom=[branch[0],branch[1]-r*.74,branch[2]]
    for(let k=0;k<5;k++){
     tri(rim[k],rim[(k+1)%5],tip,leaf,.74+.35*next())
     tri(rim[(k+1)%5],rim[k],bottom,leaf,.43+.21*next())
    }
   }
  }else{
   const tone=[.033+.04*wet,.127+.09*grove,.067+.045*exposure]
   const skirt=.15+.22*next(),spread=.14+.085*next()-.024*exposure
   for(let j=0;j<4;j++){
    const low=skirt+j*(.79-skirt)/3,r=h*spread*(1-j*.18)
    const tip=[x+wind*(low+.25),y+h*min(1,low+.34),z]
    const rim=[]
    for(let k=0;k<7;k++){
     const a=phase+k*.898+j*2.4,b=r*(.54+.62*next())
     rim.push([x+low*wind+cos(a)*b,y+h*low+b*(next()-.6)*.56,z+sin(a)*b])
    }
    for(let k=0;k<7;k++)tri(rim[k],rim[(k+1)%7],tip,tone,.53+.57*next())
   }
  }
  // Advance past unused samples so the next stand stays in place.
  while(cursor++<budget)rand()
}
