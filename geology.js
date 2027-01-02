import {road} from './stage.js'
// Surveyed hillside exposure (positive east, negative west), folded limestone and scree.
const cuts=[[0,0],[290,.22],[620,.65],[870,.96],[1030,.32],[1270,-.8],[1570,-.24],[1800,.88],[2140,.46],[2390,-.66],[2710,-1],[2940,-.15],[3210,.12],[3460,.85],[3870,1],[4290,.05],[4540,-.67],[4860,.5],[5260,.12],[5500,0]]
const {sin,cos,max,min}=Math
export function section(t,side){
 const p=road[t],a=p.width+3
 const i=cuts.findIndex(q=>q[0]>t)
 const [s,h]=cuts[i-1], [end,b]=cuts[i]
 const u=(t-s)/(end-s),slope=side*(h+(b-h)*u*u*(3-2*u))
 const grade=Math.abs(road[min(road.length-1,t+1)].h-p.h)
 const cleft=.5+.5*cos(t*.18+sin(t*.039))
 const relief=max(0,slope)*(4+p.h*.033+1.8*cleft+sin(t*.49))
 const talus=.16+.21*sin(t*.29)+.12*cos(t*.71)
 const seam=.39+.07*sin(t*.064+side)
 const out=a+1.9+.24*cos(t*.33)
 const ditch=.065+min(.045,grade*.45)+.025*cleft
 // Beyond the shared 15 m floor, weathering cuts back the outer bench.
 // A dipping bed crosses the valley side. Runoff deepens the existing clefts
 // on steep exposures. Keep the apron descending away from the guardrail.
 const exposure=max(0,-slope)
 const bed=.5+.5*cos(.32*p.h-.087*t+side)
 const fall=Math.abs(road[min(t+8,road.length-1)].h-road[max(t-8,0)].h)
 const channel=cleft*(.4+.6*min(1,fall*.8))
 const erosion=exposure*(1.6+3.4*channel+2.8*bed)
 // Flare the scree foot on open faces, contracting it inside bends so
 // the projected strips cannot fold into the road on the return leg.
 const bend=side*(road[min(t+1,road.length-1)].a-road[max(0,t-1)].a)*.5
 const room=max(0,min(1,(.022-bend)*70))
 const spur=room*(.25+.75*exposure)*(1-channel)
 const stone=relief>1
 return [[a,0,0x72604c],[a+.54,-ditch,0x40362f],[a+1.15,talus*.4,0x938168],
 [out,talus+.13*relief,stone?0x937763:0x79804a],
 [out+.61,talus+seam*relief,stone?0xbaa185:0x68713e],
 [out+.84,talus+(seam+.05)*relief,stone?0x514333:0x738245],
 [out+1.27,talus+.78*relief,stone?0xa28f80:0x818c4f],
 [out+2.08,talus+relief,stone?0xc0ad8c:0x969756],
 [15,relief*.84+min(0,slope)*5+talus,0x647449],
 [21+exposure*(2*bed-2.6*channel)+spur*(9+14*bed),relief*.42-5+talus-erosion*1.6-5*channel,
  erosion>3?0x685648:0x525239],
 [32+room*(38+16*bed)+spur*32,-107+exposure*(3*bed-4*channel-14),0x40372e]]
}
export function footing(t,side,d){
 const row=section(t,side)
 const i=row.findIndex(q=>q[0]>=d)
 if(i<=0)return 0
 const [x,y]=row[i-1],[a,b]=row[i]
 return y+(b-y)*(d-x)/(a-x)
}
