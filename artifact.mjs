// Instrument the browser's native WASM facade before loading the unchanged build.
import {chromium} from 'playwright'
import {readFileSync as read} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
 const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(90000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
   const gaps=window.gaps=[]
   let last
   requestAnimationFrame(function frame(t){
     if(last && !document.querySelector('#hud')?.hidden)gaps.push(t-last)
     last=t;requestAnimationFrame(frame)
   })
   const original=WebAssembly.instantiate
   WebAssembly.instantiate=async function(...args){
     const result=await original.apply(this,args)
     const instance=result.instance||result
     window.wasmPhysics=Object.keys(instance.exports).filter(x=>/physicspipeline|rigidbodyset/i.test(x))
     return result
   }
 })
 await p.goto(process.env.GAME_URL||pathToFileURL(process.cwd()+'/Feuer-Rally.html').href)
 await p.waitForFunction(()=>document.querySelector('#info')?.textContent.includes('FALKENGRAT'))
 const version=JSON.parse(read('package.json')).version
 assert.equal(await p.locator('#display .version').innerText(),'v'+version)
 const exports=await p.evaluate(()=>window.wasmPhysics)
 console.log('Rapier exports',exports?.length)
 assert.ok(exports?.some(x=>/physicspipeline.*step/i.test(x)))
 assert.ok(exports.some(x=>/rigidbodyset/i.test(x)))
 await p.locator('#start').tap()
 const gas=await p.locator('#gas').boundingBox()
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:gas.x+gas.width/2,y:gas.y+gas.height/2}]})
 await p.waitForFunction(()=>parseInt(document.querySelector('#clock small').innerText)>10)
 assert.ok(parseInt(await p.locator('#speed').innerText())>0)
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 const metrics=await p.evaluate(()=>{
   const gl=document.querySelector('canvas').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   const a=gaps.slice(1).sort((a,b)=>a-b)
   return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
   width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,frames:a.length,
   rafMs:[.5,.95,.99].map(q=>a[Math.ceil(q*a.length)-1])}
 })
 metrics.standaloneBytes=read('Feuer-Rally.html').length
 metrics.browser=browser.version()
 console.log('Report-only Chromium frame gaps',metrics)
 const {writeFileSync}=await import('node:fs')
 writeFileSync('reports/performance.json',JSON.stringify(metrics,null,2))
 await p.screenshot({path:'reports/drive.jpg'})
 await p.locator('#pause').tap()
 await p.locator('#restart').tap()
 await p.waitForFunction(()=>parseInt(document.querySelector('#clock small').innerText)===0)
 assert.deepEqual(errors,[])
 console.log('Falkengrat touch, speed and restart passed',version)
}finally{await browser.close()}

// The standalone artifact is CI-generated. Reject any drift on a second build.
if(!process.env.GAME_URL){
 const before=['Feuer-Rally.html','site/index.html','site/sw.js'].map(f=>[f,read(f)])
 const {execFileSync}=await import('node:child_process')
 execFileSync(process.execPath,['build.js'])
 for(const [path,expected] of before)assert.ok(read(path).equals(expected),path+' build drift')
}
