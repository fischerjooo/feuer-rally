// Only the low preset may trade extra scene pixels for responsiveness.
// Ignore pauses and isolated stalls. HUD and simulation keep their own rates.
export function renderScale(low){
 const initial=low?.72:1
 let scale=initial,slow=0,fast=0,capped=false
 return dt=>{
   const firstCap=dt>=.5&&!capped
   capped=dt>=.5
   if(!(dt>0)||firstCap){slow=fast=0;return scale}
   const emergency=scale<=.60
   slow=dt>(emergency?.085:.055)?slow+1:Math.max(0,slow-2)
   fast=dt<(scale<.6?.045:.035)?fast+1:Math.max(0,fast-4)
   if(slow>=(emergency?16:9)){
     scale=emergency?(low?.48:.60):Math.max(.60,scale-.1)
     slow=fast=0
   }else if(low&&fast>=120){
     scale=scale<.6?.6:initial
     slow=fast=0
   }
   return scale
 }
}
