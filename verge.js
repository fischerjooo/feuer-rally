import {section} from "./geology.js"
import {falke} from "./stage.js"
import {road,sin,cos,lake,sierra} from './stage.js'
import {railFace} from './obstacle.js'
export function cutting(t,side){const cut = Math.max(0, side * sin(t / 122 + 0.45));
          const ledge = cut * (6 + 3 * sin(t / 16) + 1.32 * sin(t * 1.17));
          const seam = 0.4 + 0.09 * cos(t * 0.22);
          const toe = 8.8 + 0.46 * sin(t * 0.97);
          return [
            [road[t].width + 3, 0, 0x887539],
            [toe, 0.13 + ledge * 0.17, 0x613d32],
            [toe + 0.67, ledge * seam + 0.14, cut > 0.15 ? 0xa1694c : 0xb89c46],
            [
              toe + 1.09,
              ledge * (seam + 0.08) + 0.14,
              cut > 0.15 ? 0xe2b376 : 0xa99346,
            ],
            [toe + 1.32, ledge * 0.72 + 0.14, cut > 0.15 ? 0x904730 : 0xa59a49],
            [
              toe + 2.6 + 0.44 * cos(t),
              ledge + 0.18,
              cut > 0.15 ? 0xd48854 : 0xc2ad50,
            ],
            [16, ledge * 0.86 + 1.8 * sin(t * 0.058), 0xaf9948],
            [25, -32, 0x956540],
          ];
        }
// Outside wheel support only. Blend the fill into the valley grid.
// Keep the inside toe short of the local radius on tight return bends.
function toeLimits(side){
 const limit=road.map((p,t)=>{
   const k=Math.max(0,side*(p.a-(road[t-2]??p).a),side*((road[t+2]??p).a-p.a))
   return k>0?Math.min(48,1.88/k):48
 })
 for(let i=1;i<limit.length;i++)limit[i]=Math.min(limit[i],limit[i-1]+.72)
 for(let i=limit.length-2;i>=0;i--)limit[i]=Math.min(limit[i],limit[i+1]+.72)
 return limit
}
const toes=!lake&&!falke&&!sierra?[toeLimits(-1),toeLimits(1)]:null
function fill(t,side,rise,swell){
 const reach=toes[(side+1)/2][t]
 const channel=sin(.061*t+side)+.45*cos(.17*t)
 return [
   [Math.min(23+1.7*channel,15+.52*(reach-15)),rise-2.3+1.3*swell+.72*channel,
    channel<-.65?0x696449:swell>.1?0x6d794b:0x5c693d],
   [reach,-19-3*swell,0x454737]
 ]
}
export function bank(t,side){const start = road[t].width + 3,
            rise = side === 1 ? 3 : -1;
          const swell = sin(t * 0.044 + side) + 0.45 * cos(t * 0.13);
          return [
            [start, 0, 0x505732],
            [start + 0.64, -0.39, 0x483e36],
            [start + 1.42, 0.2 * swell, lake ? 0x827343 : 0x838355],
            [15, rise + 0.45 * swell, lake ? 0x696639 : 0x62743e],
            ...(toes?fill(t,side,rise,swell):[[21, -8 + 1.4 * swell, 0x544a36],
            [32, -30, 0x413831]]),
          ];
        }
// Drop each terminal into the bank over the last four metres.
export function terminal(t,side){
 if(t<4||t>=road.length-4)return 0
 if(guarded(t-2,side)!==guarded(t,side))return .76
 return guarded(t,side)&&(!guarded(t-4,side)||!guarded(t+2,side))?.37:0
}
export function beam(t,side,paint){
        const drop=terminal(t,side),x = road[t].width + railFace;
        return [
          [x, 0.36-drop, paint],
          [x, 0.71-drop, paint],
          [x + 0.16, 0.71-drop, paint],
        ];
      }
// Decide once per 12 m rail span. Keep bridge approaches, steep drops
// and exposed outer bends protected. Leave level verges open.
export function guarded(t,side){
 const i=Math.floor(t/12)*12
 if(i<60||i>=road.length-70||lake&&i>=732&&i<1080)return true
 // Extend protection one span past each outer bend. A sliding car
 // still travels along the outside shoulder after the apex.
 for(const s of [i-12,i,i+12])
   if(side*(road[s+12].a-road[s].a)/12<-.017)return true
 const p=road[i]
 const drop=side*15*p.bank+(falke?section(i,side)[8][1]:sierra?cutting(i,side)[6][1]:bank(i,side)[3][1])
 return drop < -2.1
}

export function boundaries(pos,vs,fs,rail,faces,weld=false){
 // Rapier merges duplicate floor vertices when correcting internal edges.
 // Reuse the outgoing nine-point hillside row, preserving face and vertex order.
 const previous = new Map()
 for(let i=0;i<road.length-2;i+=2)for(const side of [-1,1]){
 function strip(v,f,section,closed=false){
 const reuse = weld && falke && v===vs
 const shared = reuse ? previous.get(side) : undefined
 const start = shared ?? v.length/3
 const first = shared===undefined ? section(i) : null
 const last = section(i+2)
 const n=last.length
 function append(t,row){
 for(const [d,h] of row){
 const p=pos(road[t],side*d);v.push(p.x,p.y+h,p.z)
 }
 }
 if(first)append(i,first)
 const end=v.length/3
 if(reuse)previous.set(side,end)
 append(i+2,last)
 for(let j=0;j<n-1+Number(closed);j++){
 const a=start+j,b=start+(j+1)%n
 const c=end+j
 f.push(a,b,c,c,b,end+(j+1)%n)
 }
 }
 if(guarded(i,side)){
 strip(rail,faces,t=>[...beam(t,side),[road[t].width+railFace+.16,.36-terminal(t,side)]],true)
 if(i%6===0&&!terminal(i,side)){
 const p=pos(road[i],side*(road[i].width+2.96)),k=rail.length/3
 for(const x of [-.09,.09])for(const y of [-.03,.93])for(const z of [-.09,.09])rail.push(p.x+x,p.y+y,p.z+z)
 for(const [a,b,c] of [[1,2,4],[2,4,1],[4,1,2]])for(const d of [k,k+c])faces.push(d,d+a,d+b,d+b,d+a,d+a+b)
 }
 }
 strip(vs,fs,t=>falke?section(t,side).slice(0,9):sierra?cutting(t,side).slice(0,7):lake&&i>=764&&i<1042?[[road[t].width+3,0],[8,-1.55],[14,-1.55]]:bank(t,side).slice(0,4))
 }
}

// Trees sit on station rows. Interpolate the same cross-section used by the terrain mesh.
export function bankHeight(i,side,d){
    const points=bank(i,side)
    const k=points.findIndex(([x])=>x>=d)
    const [u,a]=points[k-1],[v,b]=points[k]
    return a+(d-u)*(b-a)/(v-u)
  }

// One tile per two metres. Follow each beam independently around bends,
// with a continuous fold up the face and over its 16 cm cap.
export function railDistances(at){
 const sides={}
 for(const side of [-1,1]){
  const lengths=sides[side]=new Float32Array(Math.ceil(road.length/2))
  let previous,total=0
  for(let t=0;t<road.length;t+=2){
   const p=road[t],point=at(p,side*(p.width+railFace),.71-terminal(t,side))
   if(previous)total+=Math.hypot(point[0]-previous[0],point[1]-previous[1],point[2]-previous[2])
   lengths[t/2]=total
   previous=point
  }
 }
 return sides
}
export function railUV(uv,distances,side,t,k){
 uv.push(distances[side][t/2]*.5,k===0?0:k===1?.175:.255)
}
export function postUV({position:p,normal:n,uv}){
 for(let i=0;i<p.count;i++)
  uv.setXY(i,(n.getX(i)?p.getZ(i):p.getX(i))*.5,(n.getY(i)?p.getZ(i):p.getY(i))*.5)
}
