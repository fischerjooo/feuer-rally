import {BufferGeometry,BufferAttribute,DynamicDrawUsage,Mesh} from 'three'
import {road,falke,sierra,lake} from './stage.js'
const {sin,cos,min,max,abs}=Math
const rows=48,blades=5,stride=2*3*(blades+1)*3
// Match the outer shoulder triangles, including bank and ruts. All roots
// are at least 1.4 m outside the racing surface on Falkengrat.
export function bankPoint(at,i,side,u,v){
 const end=(j,outer)=>{
  const p=road[j],d=outer?3:1.4+(falke?0:.52*sin(j*.73))
  return at(p,side*(p.width+d))
 }
 if(falke&&side<0)u=1-u
 const reverse=u+v>1
 const a=end(reverse?i+2:i,reverse!==(falke&&side<0)),b=end(i,!(falke&&side<0)),c=end(i+2,falke&&side<0)
 if(reverse)[u,v]=[1-v,1-u]
 return a.map((x,k)=>x+(b[k]-x)*u+(c[k]-x)*v)
}
// A bank falling away from the crown catches runoff. Steeper grades
// drain sooner. This describes established plants, independent of race weather.
export function cover(p,q,side){
 const grade=abs(q.h-p.h)*.5
 const moisture=max(0,min(1,(lake?.83:sierra?.24:.61)-side*p.bank*3-grade*2.5-p.h*.001))
 const phase=p.s*.12+side*2+sin(p.s*.071)
 const bed=sin(phase)+.6*cos(p.s*.49+side)+.38*sin(p.s*.035-side)
 return {moisture,vigor:min(1.25,max(0,.54+.54*bed+.42*moisture))}
}
// A single circular buffer covers 48 metres each way, including reverse.
// Refill only the entering two-metre row on ordinary travel.
export function meadow(world,material,at,wet){
 let mesh,pos,tint,full,amount=0
 const keys=new Int32Array(rows).fill(-1),weight=new Float64Array(rows)
 function init(){
  const g=new BufferGeometry(),size=rows*stride
  full=new Float32Array(size*3)
  pos=new BufferAttribute(new Float32Array(size*3),3).setUsage(DynamicDrawUsage)
  tint=new BufferAttribute(new Uint8Array(size*3),3,true).setUsage(DynamicDrawUsage)
  const uv=new BufferAttribute(new Float32Array(size*2),2)
  for(let i=0;i<size;i++)uv.setXY(i,i%3*.07,i%3===2?.18:0)
  g.setAttribute('position',pos);g.setAttribute('color',tint);g.setAttribute('uv',uv)
  mesh=new Mesh(g,material);mesh.frustumCulled=false;world.add(mesh)
 }
 function fill(slot,i){
  let seed=3103+i*97,n=slot*stride
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  function vertex(x,y,z,c,l){
   full[3*n]=x;full[3*n+1]=y;full[3*n+2]=z
   tint.setXYZ(n++,c[0]*l,c[1]*l,c[2]*l)
  }
  for(const side of [-1,1]){
   const {moisture,vigor}=cover(road[i],road[i+2],side)
   // Disperse the first correlated samples of the row seed.
   rand();rand()
   const center=.19+.62*rand(),along=.22+.56*rand()
   const broad=rand()<.26+.39*moisture
   const count=vigor<.16?0:vigor<.48?1:3
   for(let j=0;j<3;j++){
    if(j>=count){
     // Collapse unused triangles when a ring slot returns to a bare patch.
     const end=n+3*(blades+1)*(3-j)
     full.fill(0,3*n,3*end);n=end
     break
    }
    const u=j===2?.05+.9*rand():center+.34*(rand()-.5)
    const v=j===2?rand():along+.42*(rand()-.5)
    const [x,y,z]=bankPoint(at,i,side,u,v)
    const size=(.64+.52*rand())*vigor*(j===2?.68:1)*(sierra?.78:1)
    const h=size*(broad?.32+.19*rand():.41+.29*rand()),r=(broad?.39:.24)*size
    const c=moisture+.27*rand()>.6?[.29,.47,.093]:moisture>.3?[.53,.5,.143]:[.72,.45,.14]
    const light=(wet?.64:1)*(.78+.37*rand())
    // Broad basal leaves under a fan of finer stems.
    for(let k=0;k<=blades;k++){
     const a=rand()*6.28,dx=cos(a)*r,dz=sin(a)*r
     const w=k===0?.83:broad?.29+.27*rand():.1+.17*rand(),b=k===0?.34:.86
     const l=light*(.62+.37*rand())
     vertex(x+dx*.33-dz*w,y-.045,z+dz*.33+dx*w,c,l*.15)
     vertex(x+dx*.33+dz*w,y-.045,z+dz*.33-dx*w,c,l*.26)
     vertex(x+dx*b+.05*size,y+h*b*(.55+.57*rand()),z+dz*b,!broad&&k===blades?[.87,.75,.36]:c,l)
    }
   }
  }
 }
 return (s,dt,enabled)=>{
  if(!enabled&&!amount)return
  if(!mesh)init()
  const old=amount
  amount=max(0,min(1,amount+min(.1,dt||0)*(enabled?1.5:-4)))
  mesh.visible=amount>0
  if(!mesh.visible)return
  let moved=false,recolored=false
  pos.clearUpdateRanges();tint.clearUpdateRanges()
  const center=Math.floor(s/2)
  for(let j=center-24;j<center+24;j++){
   const i=j*2,slot=(j+rows)%rows,start=slot*stride
   const valid=i>=0&&i+2<road.length
   const w=valid?amount*min(1,max(0,(46-abs(i+1-s))/15)):0
   if(!w&&!weight[slot])continue
   if(w&&keys[slot]!==i){
    fill(slot,i);keys[slot]=i;recolored=true;tint.addUpdateRange(start*3,stride*3)
   }else if(old===amount&&weight[slot]===w)continue
   weight[slot]=w;moved=true
   pos.addUpdateRange(start*3,stride*3)
   for(let k=start*3;k<(start+stride)*3;k+=9){
    for(let a=0;a<3;a++){
     const x=full[k+a]
     pos.array[k+a]=x
     pos.array[k+a+3]=x+w*(full[k+a+3]-x)
     pos.array[k+a+6]=x+w*(full[k+a+6]-x)
    }
   }
  }
  if(moved)pos.needsUpdate=true
  if(recolored)tint.needsUpdate=true
 }
}
