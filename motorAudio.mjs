// Render a measured launch, lift and braked downshift through the production mixer.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
globalThis.location={search:'?stage=falke'+(process.env.DRY?'':'&weather=wet')}
const {ready}=await import('./rigid.js')
await ready
const {createCar}=await import('./car.js')
const {signals}=await import('./engine.js')
const car=createCar(),frames=[]
for(let i=0;i<720;i++){
 const gas=i<480?1:0
 car.step(1/120,{gas,brake:i>=540?.7:0})
 if(i%2){
  const x=signals(car,gas)
  x.shift=frames.length>0&&frames.at(-1).gear!==x.gear
  frames.push(x)
 }
}
assert.ok(frames.some(x=>x.shift&&x.gear===2)&&frames.some(x=>x.shift&&x.gear===1)&&frames.some(x=>x.drag>0))
const js=await build({entryPoints:['engine.js'],bundle:true,format:'iife',globalName:'Sfx',write:false})
const browser=await chromium.launch()
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:js.outputFiles[0].text})
 // Hold pitch constant and isolate ducking by subtracting identical speech.
 const pair=await page.evaluate(async()=>{
  async function render(drive,call=false,off=false){
   const c=new OfflineAudioContext(1,48000,48000),m=Sfx.mixer(c)
   const x=Sfx.signals({motor:{gear:3,rpm:4000,drive,stalled:off},u:18,wheels:[]},drive>0?1:0)
   for(let i=0;i<60;i++)m.play(i/60,x,0,call&&i===24?Sfx.survey[0].name:null)
   return (await c.startRendering()).getChannelData(0)
  }
  const power=await render(360),lift=await render(-360)
  const voice=await render(360,true),silent=await render(360,true,true)
  function harmonic(a,start=24000,n=18000){
   let re=0,im=0
   for(let i=start;i<start+n;i++){
    const phase=2*Math.PI*i*4000/(30*48000)
    re+=a[i]*Math.cos(phase);im+=a[i]*Math.sin(phase)
   }
   return 2*Math.hypot(re,im)/n
  }
  const delta=voice.map((x,i)=>x-silent[i])
  return {power:harmonic(power),lift:harmonic(lift),
    duck:harmonic(delta,23040,3600)/harmonic(power,23040,3600),
    peak:voice.reduce((p,x)=>Math.max(p,Math.abs(x)),0)}
 })
 console.log('4000 RPM firing component',pair)
 assert.ok(pair.power>1.25*pair.lift&&pair.lift>.005)
 assert.ok(pair.duck>.3&&pair.duck<.5&&pair.peak<1)
 const results=await page.evaluate(async frames=>{
  async function render(cabin,probe){
   const hz=48000,ctx=new OfflineAudioContext(1,7*hz,hz),mix=Sfx.mixer(ctx)
   frames.forEach((x,i)=>{
    if(probe)x={rpm:4500,load:1,throttle:1,grit:0,slip:0,speed:0,bump:0,hit:0,
      cut:i>=120&&i<126,shift:i===120,stalled:i>=300}
    mix.play(i/60,x,cabin)
   })
   mix.quiet(6)
   const start=performance.now()
   const pcm=(await ctx.startRendering()).getChannelData(0)
   const ms=performance.now()-start
   let peak=0
   for(const x of pcm)peak=Math.max(peak,Math.abs(x))
   function rms(a,b,diff=false){
    let sum=0
    for(let i=Math.round(a*hz);i<Math.round(b*hz);i++)sum+=(pcm[i]-(diff?pcm[i-1]:0))**2
    return Math.sqrt(sum/((b-a)*hz))
   }
   return {ms,peak,power:rms(1,2),cut:rms(2.075,2.1),lift:rms(4.2,4.5),
    brightness:rms(1,2,true)/rms(1,2),stall:rms(5.8,6),mute:rms(6.5,7)}
  }
  return [await render(0,false),await render(1,false),await render(0,true)]
 },frames)
 console.log(results)
 for(const x of results)assert.ok(x.peak<1&&x.power>.01&&x.mute<1e-6)
 const [outside,inside,probe]=results
 assert.ok(inside.power<outside.power&&inside.power>.25*outside.power)
 assert.ok(Math.abs(inside.brightness-outside.brightness)>.001)
 assert.ok(probe.cut<probe.power*.7&&probe.stall<.0001)
}finally{await browser.close()}
