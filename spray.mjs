// Replay wet physics telemetry through the actual mixer, varying only spray.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
globalThis.location={search:'?stage=falke&weather=wet'}
const {ready}=await import('./rigid.js')
await ready
const {createCar}=await import('./car.js')
const {signals}=await import('./engine.js')
const car=createCar(),trace=[]
for(let i=0;i<480;i++){
 car.step(1/120,{gas:1,turn:0})
 if(i%2)trace.push(signals(car,1))
}
assert.ok(trace.at(-1).water>.1)
const slide=[]
for(let i=0;i<204;i++){
 car.step(1/120,{turn:i<40?.7:0,slide:i>=10&&i<35?1:0})
 if(i%2)slide.push(signals(car))
}
assert.equal(car.impacts,0)
assert.ok(slide[48].side>.5&&slide.at(-1).side<.2)
const js=await build({entryPoints:['engine.js'],bundle:true,format:'iife',globalName:'Sfx',write:false})
const browser=await chromium.launch()
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:js.outputFiles[0].text})
 const slip=await page.evaluate(async frames=>{
  const rate=48000
  async function play(enabled,interrupt=false){
   const c=new OfflineAudioContext(1,rate*2,rate),m=Sfx.mixer(c)
   frames.forEach((x,i)=>{
    if(interrupt&&i>=48)return
    m.play(i/60,enabled?x:{...x,side:0},1)
   })
   if(interrupt){
    m.quiet(.8)
    m.play(1,{...frames[0],water:0,side:0,slip:0},1,Sfx.survey[0].name)
    return (await c.startRendering()).getChannelData(0)
   }
   m.quiet(frames.length/60)
   return (await c.startRendering()).getChannelData(0)
  }
  const a=await play(false),b=await play(true)
  function measure(lo,hi){
   let delta=0,total=0,peak=0
   for(let i=lo;i<hi;i++){
    delta+=(b[i]-a[i])**2
    total+=a[i]**2
    peak=Math.max(peak,Math.abs(b[i]))
   }
   return {rms:Math.sqrt(delta/(hi-lo)),relative:total?Math.sqrt(delta/total):null,peak}
  }
  const dry=await play(false,true),resume=await play(true,true)
  let error=0,peak=0
  for(let i=rate;i<resume.length;i++){
   error=Math.max(error,Math.abs(resume[i]-dry[i]))
   peak=Math.max(peak,Math.abs(resume[i]))
  }
  return [measure(24000,48000),measure(76800,81600),measure(91200,96000),{error,peak}]
 },slide)
 console.log('Wet slide, recovery, pause',slip)
 assert.ok(slip[0].relative>.05&&slip[0].peak<1)
 assert.ok(slip[1].rms<slip[0].rms&&slip[2].peak<1e-6&&slip[3].error<1e-5&&slip[3].peak<1)
 const result=await page.evaluate(async frames=>{
  const rate=48000
  async function render(cabin,wet){
   const context=new OfflineAudioContext(1,rate*5,rate),mix=Sfx.mixer(context)
   frames.forEach((x,i)=>mix.play(i/60,wet?x:{...x,water:0},cabin))
   mix.quiet(4)
   mix.play(4.125,{...frames.at(-1),water:0},cabin)
   mix.quiet(4.5)
   return (await context.startRendering()).getChannelData(0)
  }
  const results=[]
  for(const cabin of [0,1]){
   const dry=await render(cabin,false),wet=await render(cabin,true)
   let peak=0
   for(const v of wet)peak=Math.max(peak,Math.abs(v))
   function delta(start,end,ref=dry){
    let sum=0
    for(let i=start*rate;i<end*rate;i++)sum+=(wet[i]-ref[i])**2
    return Math.sqrt(sum/((end-start)*rate))
   }
   results.push({peak,spray:delta(3,4),cleared:delta(4.125,4.5),mute:delta(4.75,5,new Float32Array(wet.length))})
  }
  return results
 },trace)
 console.log('Wet mix',result)
 for(const x of result)assert.ok(x.peak<1&&x.spray>.001&&x.cleared<1e-6&&x.mute<1e-6)
 assert.ok(Math.abs(result[1].spray/result[0].spray-.62)<.01)
 // Same steering and entry state. Compare held braking to progressive
 // release on gravel, toggling rain only after a common settling period.
 for(const rain of [false,true]){
  const runs=[]
  for(const release of [false,true]){
   car.rain=false
   car.reset(710,0,0,16)
   for(let i=0;i<72;i++)car.step(1/120,{})
   car.rain=rain
   const frames=[]
   for(let i=0;i<144;i++){
    const brake=i<54?.55*(release?Math.min(1,(54-i)/36):1):0
    car.step(1/120,{turn:i<54?.72:0,brake})
    assert.ok(car.wheels.every(w=>w.gravel&&!w.off))
    frames.push(signals(car))
   }
   assert.ok(Math.abs(car.w)<.02&&!car.impacts)
   const stats=await page.evaluate(async frames=>{
    async function render(enabled){
     const ctx=new OfflineAudioContext(1,72000,48000),m=Sfx.mixer(ctx)
     frames.forEach((x,i)=>m.play(i/120,enabled?x:{...x,scatter:0},0))
     m.quiet(1.2)
     return (await ctx.startRendering()).getChannelData(0)
    }
    const a=await render(true),b=await render(false)
    function delta(start){
     let sum=0
     for(let i=start;i<start+4800;i++)sum+=(a[i]-b[i])**2
     return Math.sqrt(sum/4800)
    }
    return {slide:delta(16800),exit:delta(48000),mute:delta(67200),
     peak:a.reduce((p,x)=>Math.max(p,Math.abs(x)),0)}
   },frames)
   assert.ok(stats.slide>.003&&stats.exit<stats.slide&&stats.mute<1e-6&&stats.peak<1)
   runs.push(stats)
  }
  console.log('Gravel scrape, rain',rain,runs)
  assert.ok(runs[0].slide>runs[1].slide)
 }
}finally{await browser.close()}
