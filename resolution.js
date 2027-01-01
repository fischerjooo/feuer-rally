// Scale relative to the capped viewport. Only decorative geometry and effects
// follow this ladder. Road, hazards, contact shadows and physics stay intact.
const steps=[
  [.48,82,.40],[.60,88,.48],[.72,96,.55],[.82,116,.76],
  [.92,138,1],[1,158,1.18],[1.2,175,1.35],[1.3,198,1.35],[1.3,198,1.35]
].map(([scale,detail,particles],level)=>Object.freeze({scale,detail,particles,level}))

export function graphics({preset,coarse=false,seed,cores=8,memory=8,dpr=1}={}){
  const low=preset==='low'||preset==='mobile'
  const manual=low||preset==='balanced'||preset==='detail'
  const small=low||(!manual&&(coarse||cores<=4||memory<=4))
  const top=low?2:preset==='balanced'||dpr<1.2?5:manual||dpr<1.3?6:8
  const floor=small?0:1
  let level=low?2:manual?5:small?2:4
  if(!manual&&Number.isInteger(seed))level=Math.min(top,Math.max(floor,seed))
  let seconds=0,n=0,misses=0,slow=0,steady=0,hold=0,retry=0,probe=0
  // Measure unloaded foreground RAF separately. Loaded cadence can only
  // disprove a ceiling, never establish one.
  let period=1/60,lastIdle,fast=0
  const samples=[]
  function idle(now){
    const delta=(now-lastIdle)/1000
    lastIdle=now
    if(!Number.isFinite(delta)||delta<=0||delta>.05){
      samples.length=0
      if(now===undefined)period=1/60
      return
    }
    samples.push(delta)
    if(samples.length<24)return
    samples.sort((a,b)=>a-b)
    const candidate=samples[11]
    period=samples[22]-samples[1]<.0015&&candidate>1/54?
      Math.min(candidate,1/30):1/60
    samples.length=0
    fast=0
    reset()
  }
  function reset(){
    n=seconds=misses=slow=steady=0
  }
  function observe(dt,preview=false){
    if(!Number.isFinite(dt)||dt<=0){reset();return steps[level]}
    if(lastIdle!==undefined){lastIdle=undefined;samples.length=0}
    if(period>1/60){
      fast=dt<period*.92?fast+1:0
      if(fast>=5){period=1/60;reset()}
    }
    // Limit a single hitch's influence, including repeated half-second frames.
    const t=Math.min(.1,dt)
    if(probe>0){
      probe=Math.max(0,probe-t)
      if(!probe)retry=0
    }
    if(hold>0){hold-=t;return steps[level]}
    seconds+=t
    n++
    if(dt>period*(60/54))misses++
    if(seconds<(preview?.299:.499))return steps[level]
    const mean=seconds/n
    slow=mean>period*(60/54)&&misses>=2?slow+1:0
    seconds=n=misses=0
    steady=mean<=period*(60/58)?steady+1:0
    if(slow>=2&&level>floor){
      // A failed upward probe increases the next observation period, bounded.
      retry=probe>0?Math.min(24,retry*2+6):0
      // Severe overload at the Auto ceiling should take no longer to shed than level 6.
      level=level>=7&&mean>period*1.5?5:level-1;reset();hold=preview?.2:mean>.045?.4:.75;probe=0
    }else if(steady>=(preview?(level>=6?5:3):level===7?16:level===6?10:6)+retry&&level<top){
      level++;reset();hold=preview?.2:level===8?.12:.75;probe=level===8?6:3
    }else if(steady>=12&&level===top)retry=0
    return steps[level]
  }
  return {observe,idle,small,top,floor,capacity:Math.ceil(56*steps[top].particles),verified:()=>!manual&&steady>=2&&!slow}
}
export function ratio(width,height,scale){
  return Math.min(scale,Math.sqrt(950000/Math.max(1,width*height))*Math.min(scale,1))
}
