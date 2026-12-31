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
  tuft(v,.09+rand()*.17,h,wet>.38?[.28,.33,.089]:[.58,.39,.15],3)
 }
 if(grove>.47&&rand()<.58){
  const d=p.width+4.13
  tuft(at(p,side*d,footing(p.s,side,d)),.87,.44+wet*.86,[.21,.29,.078],6)
 }
}
