// Stable station-space clearings. Keep trunks outside the 13 m driving
// envelope and on the surveyed outer bench, before its steepest drop.
export function treeline(i,side,seed){
  const hollow=.5+.5*Math.sin(i*.063+side*2+Math.sin(i*.17))
  return 14.52+1.6*hollow+2.12*seed
}

// Low granite skerries. One cluster per 30 m replaces five closed cones.
// Use the existing per-station sample to keep subsequent scenery unchanged.
export function skerry(i,side,seed){
  if(i<780||i>1020||i%30)return
  const depth=74+17*Math.sin(i*.048+side*2.1)
  const half=6+9*seed
  const count=3+Math.floor(seed*4)
  const along=5*Math.sin(i*.092+side)
  const trees=[]
  for(let k=0;k<count;k++){
    const phase=i*.78+side*3.2+k*4.73
    const z=((k/(count-1)-.5)*1.23+.09*Math.sin(phase))*half
    const x=1.9*Math.sin(phase+seed)
    const height=4.5+2.1*Math.cos(phase)+4*seed+3*(1-Math.abs(z)/half)
    trees.push({x,z,height,radius:1.3+.11*height,angle:phase})
  }
  return {depth,half,along,trees}
}
