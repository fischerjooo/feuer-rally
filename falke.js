// Falkengrat. Approach metres, signed sweep in degrees, mean radius (m).
export const bends=[
 [148,35,135],[68,-51,95],[102,47,73],[45,-31,76],
 [121,157,30],[90,-34,113],[64,42,85],[116,-152,29],
 [76,-39,95],[63,51,87],[125,-29,100],[77,47,72],
 [93,135,39],[42,-35,77],[96,42,64],[82,-146,31],
 [149,-48,120],[63,63,72],[45,-24,91],[75,39,101],
 [167,117,52],[117,-67,88],[83,31,110],[99,-82,62],
 [98,52,79],[69,-71,84],[125,26,120],[86,-58,104],
 [80,76,83],[140,-55,75],[108,30,126],[70,-34,92]
]
// Station, grade, half-width. Interpolate between survey control points.
const profile=[[0,.012,4],[200,.044,3.8],[620,.074,3.45],[924,.021,3.22],
[1210,.067,3.5],[1660,.096,3.21],[1940,.048,3.42],[2200,-.036,3.68],
[2360,.022,3.52],[2610,.086,3.25],[2880,.053,3.18],[3040,-.044,3.75],
[3200,.019,4],[3370,-.069,3.55],[3720,-.095,3.3],[4080,-.025,3.68],
[4250,.034,3.85],[4490,-.061,3.43],[4880,-.04,3.66],[5500,.006,4],[8000,0,4]]
export function survey(road){
 let h=0,j=1
 for(const p of road){
 const s=p.s
 while(s>profile[j][0])j++
 const a=profile[j-1],b=profile[j],u=(s-a[0])/(b[0]-a[0]),mix=k=>a[k]+(b[k]-a[k])*u*u*(3-2*u)
 p.h=h;h+=mix(1)
 p.width=mix(2)+Math.abs(p.bank)*7
 p.gravel=s>=640&&s<2880||s>=3300&&s<4580
 p.loose=p.gravel?.12+.45*Math.max(0,1-Math.abs(s-1810)/310)+.36*Math.max(0,1-Math.abs(s-3870)/290):0
 p.crown=p.gravel?.042:.063
 }
}
export function strip(p){
 const w=p.width
 return [-w-3,-w-1.4,-w-.45,-w,-1.42,-.92,-.42,0,.42,.92,1.42,w,w+.45,w+1.4,w+3]
}

// Derive pace targets from the tightest sampled metre rather than the mean arc.
export function surveyNotes(road,notes){
 for(const n of notes){
   n.mean=n.r
   let peak=0
   for(let i=n.start;i<n.end;i++)peak=Math.max(peak,Math.abs(road[i+1].a-road[i].a))
   n.r=1/peak
   n.grade=n.r<32?'HP':n.r<45?'2':n.r<65?'3':n.r<90?'4':'5'
 }
}
