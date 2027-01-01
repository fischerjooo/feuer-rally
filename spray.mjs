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
const js=await build({entryPoints:['engine.js'],bundle:true,format:'iife',globalName:'Sfx',write:false})
const browser=await chromium.launch()
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:js.outputFiles[0].text})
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
}finally{await browser.close()}
