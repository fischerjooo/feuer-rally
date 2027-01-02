import {chromium,webkit} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const engine=process.env.WEBKIT?webkit:chromium
const b=await engine.launch(engine===webkit?{executablePath:process.env.WK_PATH}:{args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:832,height:384}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(60000)
 await p.goto(pathToFileURL(process.cwd()+'/'+(process.env.BEFORE?'reports/touch/before.html':'Feuer-Rally.html')).href)
 await p.locator('#Play').tap()
 await p.locator('#start').tap()
 await p.locator('#gas').waitFor()
 const held=()=>p.evaluate(()=>[...document.querySelectorAll('[data-key].down')].map(b=>b.dataset.key).sort())
 const point=async(key,id)=>{
  const {x,y,width,height}=await p.locator('[data-key='+key+']').boundingBox()
  return {id,x:x+width/2,y:y+height/2}
 }
 const left=await point('ArrowLeft',1),gas=await point('ArrowUp',2)
 if(engine===chromium){
  const c=await p.context().newCDPSession(p)
  const send=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
  await send('touchStart',left)
  await send('touchStart',left,gas)
  assert.deepEqual(await held(),['ArrowLeft','ArrowUp'])
  await send('touchMove',{...left,x:410,y:115},gas)
  await send('touchEnd',left)
  assert.deepEqual(await held(),['ArrowUp'])
  await send('touchCancel')
  assert.deepEqual(await held(),[])
 }
 // Reproduce a release retargeted off the control with capture unavailable.
 await p.evaluate(()=>{
  const button=key=>document.querySelector('[data-key='+key+']')
  const fire=(target,type,id)=>target.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',bubbles:true,button:0}))
  window.press=(key,id)=>{
   const el=button(key)
   el.setPointerCapture=()=>{}
   fire(el,'pointerdown',id)
  }
  window.end=(type,id)=>fire(document.body,type,id)
  window.contacts=(type,...keys)=>{
   const event=new Event(type,{bubbles:true})
   Object.defineProperty(event,'touches',{value:keys.map((k,i)=>({target:button(k),identifier:i+80}))})
   document.body.dispatchEvent(event)
  }
  press('ArrowLeft',7);press('ArrowUp',8);end('pointerup',7)
 })
 assert.deepEqual(await held(),['ArrowUp'],'off-button release must leave only throttle')
 await p.evaluate(()=>{press('ArrowRight',9);contacts('touchcancel','ArrowUp')})
 assert.deepEqual(await held(),['ArrowUp'])
 await p.evaluate(()=>{press('ArrowDown',10);contacts('touchend','ArrowDown')})
 assert.deepEqual(await held(),['ArrowDown'])
 await p.evaluate(()=>{end('pointercancel',10);press('ArrowLeft',11);press('ArrowLeft',12);end('lostpointercapture',11)})
 assert.deepEqual(await held(),['ArrowLeft'])
 await p.evaluate(()=>end('pointerup',12))
 assert.deepEqual(await held(),[])
 await p.evaluate(()=>{press('ArrowLeft',14);press('ArrowRight',15);contacts('touchstart','ArrowRight')})
 assert.deepEqual(await held(),['ArrowRight'])
 await p.waitForFunction(()=>document.querySelector('canvas').race.steer>.25)
 await p.evaluate(()=>contacts('touchend'))
 await p.waitForFunction(()=>Math.abs(document.querySelector('canvas').race.steer)<.05)
 await p.keyboard.down('ArrowLeft')
 await p.waitForFunction(()=>document.querySelector('canvas').race.steer<-.25)
 await p.keyboard.up('ArrowLeft')
 await p.waitForFunction(()=>Math.abs(document.querySelector('canvas').race.steer)<.05)
 for(const type of ['orientationchange' ,'fullscreenchange','pagehide']){
  await p.evaluate(type=>{press('ArrowLeft',13);(type==='fullscreenchange'?document:window).dispatchEvent(new Event(type))},type)
  assert.deepEqual(await held(),[])
 }
 await p.locator('#start').waitFor()
 assert.deepEqual(errors,[])
 console.log(engine.name(),'drive touch lifecycle passed')
}finally{await b.close()}
