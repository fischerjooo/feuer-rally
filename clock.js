// Never replay more than half a second of stale controls. Charge the
// remaining foreground time only if still racing after the simulated ticks.
export function budget(seconds){
 const step=Math.min(.5,Math.max(0,seconds))
 return {step,excess:Math.max(0,seconds-step)}
}

// Slice timer-driven work to let queued input events claim their own times.
// Explicit edges still drain to their timestamp, within the same 500 ms cap.
export function sliceEnd(last,now){
 return now-last>500?now:Math.min(now,last+1000/15)
}
