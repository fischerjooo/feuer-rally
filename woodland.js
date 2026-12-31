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
 if(stand){
  const {d,base,h}=stand
  const [x,y,z]=at(p,d,base)
  const deciduous=wet>.46&&exposure<.69
  const stem=[.14,.073,.035]
  tuft([x,y-.45,z],.24,h*.89,stem,4)
  if(deciduous){
   const leaf=rand()<.25?[.38,.32,.062]:[.19,.34,.066]
   for(let j=0;j<6;j++){
    const a=j*2.4,b=j===5?0:.17*h
    const branch=[x+b*cos(a),y+h*(.5+.049*j),z+b*sin(a)]
    tri([x-.085,y+h*.3,z],[x+.085,y+h*.31,z],branch,stem,.75)
    tuft(branch,h*(.19+.07*rand()),h*(.22+.11*rand()),leaf,6)
    tuft(branch,h*.17,-h*.15,leaf,5)
   }
  }else{
   const tone=exposure>.68?[.055,.137,.107]:[.044,.16,.078]
   for(let j=0;j<6;j++){
    const r=h*(.21-j*.022)*(.76+.4*rand())
    tuft([x+j*.04,y+h*(.22+j*.116),z],r,h*.29,tone,7)
   }
  }
 }
 ;[verts,colors,uv]=detail
 const grasses=1+Math.floor(4*wet+grove*3)
 for(let j=0;j<grasses;j++){
  const d=side*(p.width+1.18+rand()*1.57)
  const v=at(p,d,-.03)
  const h=.09+.26*wet+.14*rand()
  // Keep the same eleven tuft samples so later stands stay in place.
  // Three splayed blades instead of a closed pyramid. Bases intersect
  // the shoulder, with dark roots grading into sunlit tips.
  const width=.09+rand()*.17,phase=rand()*6.28,lean=(rand()-.5)*.18
  const field=verge(p.s,side,p.h,abs(d)-p.width,env.damp)
  const green=field.green
  const [x,y,z]=v,tone=[.48-.32*green,.32+.048*green,.104-.044*green]
  for(let k=0;k<3;k++){
   const a=phase+k*2.094,r=width*(.55+rand()*.45)
   const dx=r*cos(a),dz=r*sin(a)
   const tip=[x+dx*1.19+lean,y+h*(.6+.8*field.cover)*(.62+rand()*.59),z+dz*1.19]
   verts.push(x,y-.055,z,x+dx,y-.045,z+dz,...tip)
   uv.push(0,0,.14,0,.07,.12)
   const sun=.84+rand()*.42
   for(const shade of [.22,.37,sun])for(const channel of tone)colors.push(channel*shade*field.light)
  }
 }
 if(grove>.47&&rand()<.58){
  const d=p.width+4.13
  tuft(at(p,side*d,footing(p.s,side,d)),.87,.44+wet*.86,[.21,.29,.078],6)
 }
}

// Relative soil moisture and plant cover for the surveyed verge. The
// broad drainage pattern follows the grove habitat. Smaller patches run
// across survey rows, so exposed soil does not form a parallel stripe.
export function verge(t,side,height,d,damp=0){
 const high=unit(height/163)
 const patch=sin(.18*t+side*2+d*.83+.8*cos(.36*t-d))
 const water=unit(.57+.22*cos(t*.032+side)+.18*sin(t*.095)-high*.4+.17*patch)
 const cover=unit(.39+.5*water-.21*high+.27*patch+.16*cos(.54*t+d))
 const green=unit(.12+water*.89+.11*patch)
 return {cover,green,light:1+.14*patch-damp*(.17+.16*water)}
}

export function exposed(row,k,cover){
 const a=row[k-1],b=row[k],c=row[k+1]
 const slope=(max(0,b[1]-a[1])+max(0,c[1]-b[1]))/(c[0]-a[0])
 const x=unit((slope-.09-.34*cover)/1.12)
 return x*x*(3-2*x)
}
