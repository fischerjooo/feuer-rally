// Exercise menu/countdown wiring in the browser with controlled callback
// timestamps. Only the test bundle exposes the observer and frame loop.
import {chromium} from 'playwright'
import {build} from './bundle.mjs'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const bundle=await build({entryPoints:['boot.js'],bundle:true,write:false,minify:true,
  plugins:[{name:'cadence',setup(b){
    b.onLoad({filter:/[/]app\.js$/},a=>({contents:read(a.path,'utf8')
      .replaceAll('requestAnimationFrame(loop)','window.frame=loop')}))
    b.onLoad({filter:/[/]resolution\.js$/},a=>({contents:read(a.path,'utf8')
      .replace('return {observe,idle','window.sample=observe;return {observe,idle')}))
  }}]})
const html=read('index.html','utf8').replace(/<script type=module.*?<\/script>/,
  ()=>'<script>'+bundle.outputFiles[0].text+'</script>')
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const p=await b.newPage({viewport:{width:412,height:915},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  p.setDefaultTimeout(90000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
  await p.goto('https://stage.test/')
  for(const hz of [50,30,60]){
    await p.waitForFunction(()=>window.frame&&!document.querySelector('#menu').inert)
    const result=await p.evaluate(hz=>{
      const play=()=>document.querySelector('#start').click()
      const ticks=(n,rate)=>{
        let state=sample(0)
        for(let i=0;i<n;i++)state=sample(1/rate(state.scale))
        return state.scale
      }
      const idle=()=>{for(let i=0;i<32;i++)frame(i*1000/hz)}
      const initial=sample(0).scale
      if(hz===30)play() // Immediate start samples only stationary countdown.
      idle()
      const loaded=ticks(1500,s=>hz===60&&s>.6?30:hz)
      if(hz!==30)play()
      for(const hidden of [true,false]){
        Object.defineProperty(document,'hidden',{configurable:true,value:hidden})
        document.dispatchEvent(new Event('visibilitychange'))
        if(hidden)idle()
      }
      play()
      const fallback=ticks(600,()=>30)
      document.querySelector('#pause').click()
      idle()
      play()
      const resumed=ticks(1800,()=>hz)
      return {initial,loaded,fallback,resumed}
    },hz)
    console.log('Synthetic foreground Hz',hz,result)
    assert.deepEqual(result,{initial:.72,loaded:hz===60?.6:1.3,fallback:.48,resumed:1.3})
    if(hz!==60){
      await p.locator('#pause').tap()
      await p.locator('#stage').tap()
      await Promise.all([p.waitForNavigation(),p.locator('#stage').tap()])
    }
  }
  // Same live renderer as the menu. Drive RAF timestamps, never the physics clock.
  await p.setViewportSize({width:320,height:568})
  await p.reload()
  const ready=()=>p.waitForFunction(()=>window.frame&&!document.querySelector('#menu').inert)
  await ready()
  const result=await p.evaluate(()=>{
    const c=document.querySelector('canvas')
    const initial=c.width
    for(let i=0;i<95;i++)frame(i*1000/60)
    const calibrated=c.width, saved=JSON.parse(localStorage.feuerAutoV1)
    const metres=c.race.metres
    document.querySelector('#start').click()
    return {initial,calibrated,drive:c.width,metres,level:saved.level}
  })
  assert.deepEqual(result,{initial:230,calibrated:262,drive:262,metres:0,level:2})
  await p.evaluate(()=>{
    const remembered=JSON.parse(localStorage.feuerAutoV1)
    localStorage.feuerAutoV1=JSON.stringify({...remembered,level:5})
  })
  await p.reload()
  await ready()
  assert.equal(await p.evaluate(()=>sample(0).level),5)
  await p.setViewportSize({width:390,height:844})
  await p.reload()
  await ready()
  assert.equal(await p.evaluate(()=>sample(0).level),2)
  assert.deepEqual(errors,[])
}finally{await b.close()}
