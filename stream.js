// 80 m strips centered at start + 39. A known upcoming destination may
// consume one spare preparation slice, never the current view's budget.
export function terrainQueue(length,radius){
  const offsets=[0,1,-1,2,-2,3,-3,4,-4]
  let target
  const pending=k=>Number.isFinite(target)&&Math.abs(k*80+39-target)<radius
  function advance(s,chunks,jobs,dispose,build){
    const block=Math.floor(s/80)
    for(let i=chunks.length-1;i>=0;i--){
      const c=chunks[i]
      if(Math.abs(c.atS-s)>408&&!pending((c.atS-39)/80)){
        dispose(c)
        chunks.splice(i,1)
      }
    }
    for(const k of jobs.keys())if(Math.abs(k-block)>4&&!pending(k))jobs.delete(k)
    let spare=true
    for(const offset of offsets){
      const k=block+offset,center=k*80+39
      if(k<0||k*80>=length-2||chunks.some(c=>c.atS===center))continue
      const urgent=Math.abs(center-s)<radius
      if(!urgent&&!spare)continue
      build(k,urgent)
      if(!urgent)spare=false
    }
    if(!spare||!Number.isFinite(target))return
    for(const offset of offsets){
      const k=Math.floor(target/80)+offset
      if(k<0||k*80>=length-2||!pending(k)||chunks.some(c=>c.atS===k*80+39))continue
      build(k,false)
      break
    }
  }
  return {advance,prepare:s=>{target=s}}
}
