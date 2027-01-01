// Reproducible rendering workload. Physics ticks per sample are fixed so that
// slow browsers still see the identical positions. RAF is not display latency.
import {graphics} from './resolution.js'
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {resolve} from 'node:path'
import {existsSync,readFileSync} from 'node:fs'
// Report recovery separately from measured frame rates.
for(const coarse of [true,false]){
 const {observe}=graphics({coarse,dpr:coarse?2:1})
 for(const hz of [30,60]){
   let state=observe(0)
   const transitions=[]
   for(let i=1;i<=30*hz;i++){
     const next=observe(1/hz)
     if(next!==state)transitions.push([i/hz,next.scale])
     state=next
   }
   console.log(JSON.stringify({synthetic:true,coarse,hz,transitions}))
 }
}
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const n=Number(process.env.FRAMES||90)
// Hold the same mobile budget on both builds. Timestamps and FPS still
// come from real RAF. Synthetic headroom is only a material cost probe.
const headroom=process.env.HEADROOM==='1'
try{
for(const root of process.argv.slice(2).length?process.argv.slice(2):['.']){
 const code=(await build({stdin:{resolveDir:resolve('.'),contents:`
 import {scene} from './view.js'
 import {createCar} from './car.js'
 import {ready} from './rigid.js'
 window.measure=async(n,view)=>{
   await ready
   const canvas=document.querySelector('canvas'), draw=scene(canvas), car=createCar()
   const gl=canvas.getContext('webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info')
   const renderer=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown'
   const gaps=[],changes=[]
   let calls=0,tris=0,previous='',time=0,mem
   car.audit14=(gpu,world,b)=>{
     calls+=gpu.info.render.calls
     tris+=gpu.info.render.triangles
     if(previous!==canvas.width+':'+b?.level){
       previous=canvas.width+':'+b?.level
       changes.push({frame:gaps.length,ms:Math.round(time),width:canvas.width,height:canvas.height,...b})
     }
     mem=gpu.info.memory
   }
   car.reset(1646,0,0,20)
   draw(car,view,0,0,true)
   const raf=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())))
   await raf()
   let last=await raf(),dt=1/60
   calls=tris=0
   for(let i=0;i<n;i++){
     for(let j=0;j<3;j++){
       car.step(1/120,{turn:.07,gas:.44,brake:0})
       draw.observe(car,1/120)
     }
     draw(car,view,dt,0)
     const now=await raf()
     gaps.push(now-last)
     time+=now-last
     dt=Math.min(.5,(now-last)/1000)
     last=now
   }
   const tail=gaps.slice(-Math.ceil(n/3)).sort((a,b)=>a-b)
   const lastThird={fps:1000*tail.length/tail.reduce((s,d)=>s+d,0),ms:[.5,.95,.99].map(q=>tail[Math.ceil(q*tail.length)-1])}
   gaps.sort((a,b)=>a-b)
   const result={renderer,lastThird,view,n,fps:n*1000/time,ms:[.5,.95,.99].map(q=>gaps[Math.ceil(q*n)-1]),
     calls:calls/n,triangles:tris/n,changes,geometry:mem.geometries,textures:mem.textures,
     heap:performance.memory?.usedJSHeapSize,station:car.s,speed:car.u,impacts:car.impacts}
   car.dispose()
   return result
 }`},bundle:true,write:false,plugins:[{name:'comparison',setup(b){
   b.onLoad({filter:/[.]js$/},a=>{
     const file=resolve(root,a.path.split('/').pop())
     if(headroom&&a.path===resolve('view.js')){
       const source=readFileSync(file,'utf8')
       let contents=source.replace('let budget=observe(0)',
         'for(let i=0;i<1600;i++)observe(1/60);let budget=observe(0)')
         .replace('const next=observe(countdown?0:dt,preview)','const next=budget')
         .replace('const next=observe(countdown?0:dt)','const next=budget')
       if(!contents.includes('const next=budget')||!contents.includes('i<1600'))throw Error('Unknown budget hook')
       if(source.includes('const relief=')){
         contents=contents.replace('const roadDetail=', 'for(let j=0;j<36;j++)relief?.(budget.level);const roadDetail=')
         if(!contents.includes('j<36'))throw Error('Unknown relief hook')
       }
       return {contents,resolveDir:resolve('.')}
     }
     if(root!=='.'&&a.path.startsWith(resolve('.')+'/')&&!a.path.includes('/node_modules/')&&existsSync(file))
       return {contents:readFileSync(file,'utf8'),resolveDir:resolve('.')}
   })
 }}]})).outputFiles[0].text
 const cases=headroom?[[844,390,'wet'],[844,390,'dry']]:[[844,390,'wet'],[1280,720,'dry']]
 for(const [width,height,weather] of cases){
   const page=await browser.newPage({viewport:{width,height},hasTouch:width===844,deviceScaleFactor:width===844?2:1})
   page.on('pageerror',e=>{throw e})
   page.on('console',m=>{if(m.type()==='error')throw Error(m.text())})
   await page.route('https://stage.test/**',r=>r.fulfill({contentType:'text/html',body:'<style>canvas{position:fixed;inset:0;width:100%;height:100%}</style><canvas></canvas>'}))
   await page.goto('https://stage.test/?stage=falke&weather='+weather)
   await page.addScriptTag({content:code})
   const metrics=await page.evaluate(([n,v])=>window.measure(n,v),[n,Number(process.env.CAMERA||0)])
   console.log(JSON.stringify({root,headroom,width,height,weather,...metrics}))
   if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'-'+(root==='.'?'auto':'baseline')+'-'+width+'-'+weather+'-'+metrics.view+'.png'})
   await page.close()
 }
}
}finally{await browser.close()}
