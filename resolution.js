// Scale relative to the capped viewport. Only decorative geometry and effects
// follow this ladder. Road, hazards, contact shadows and physics stay intact.
const steps=[
  [.48,82,.40],[.60,88,.48],[.72,96,.55],[.82,116,.76],
  [.92,138,1],[1,158,1.18],[1.2,175,1.35]
].map(([scale,detail,particles],level)=>Object.freeze({scale,detail,particles,level}))

export function graphics({preset,coarse=false,cores=8,memory=8,dpr=1}={}){
  const low=preset==='low'||preset==='mobile'
  const manual=low||preset==='balanced'||preset==='detail'
  const small=low||(!manual&&(coarse||cores<=4||memory<=4))
  const top=low?2:preset==='balanced'||dpr<1.2?5:6
  const floor=small?0:1
  let level=low?2:manual?5:small?2:4
  let seconds=0,n=0,misses=0,slow=0,steady=0,hold=0,retry=0,probe=0
  function reset(){
    n=seconds=misses=slow=steady=0
  }
  function observe(dt){
    if(!Number.isFinite(dt)||dt<=0){reset();return steps[level]}
    // Limit a single hitch's influence, including repeated half-second frames.
    const t=Math.min(.1,dt)
    probe=Math.max(0,probe-t)
    if(hold>0){hold-=t;return steps[level]}
    seconds+=t
    n++
    if(dt>1/54)misses++
    if(seconds<.499)return steps[level]
    const mean=seconds/n
    slow=mean>1/54&&misses>=2?slow+1:0
    seconds=n=misses=0
    steady=mean<=1/58?steady+1:0
    if(slow>=2&&level>floor){
      // A failed upward probe increases the next observation period, bounded.
      retry=probe>0?Math.min(24,retry*2+6):0
      level--;reset();hold=mean>.045?.4:.75;probe=0
    }else if(steady>=6+retry&&level<top){
      level++;reset();hold=.75;probe=3
    }else if(steady>=12&&level===top)retry=0
    return steps[level]
  }
  return {observe,small,top,floor,capacity:Math.ceil(56*steps[top].particles)}
}
export function ratio(width,height,scale){
  return Math.min(scale,Math.sqrt(950000/Math.max(1,width*height))*Math.min(scale,1))
}
