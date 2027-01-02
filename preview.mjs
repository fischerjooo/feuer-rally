// Deterministically hold the first and last completions. The middle request
// may be cancelled before construction. Test the actual bundled menu.
import assert from 'node:assert/strict'
import {build} from './bundle.mjs'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'
const result=await build({entryPoints:['boot.js'],bundle:true,write:false,minify:true,plugins:[{
 name:'late-completion',setup(b){
   b.onLoad({filter:/[/]app\.js$/},a=>({contents:readFileSync(a.path,'utf8')
     .replace('return {env,url,run,paint,dispose}',`
        if(window.fail){window.fail=false;throw Error('simulated failure')}
        if(window.hold)await new Promise(resolve=>window.release[choice.id]=resolve)
        return {env,url,run,paint,dispose(){dispose();window.disposed.push(choice.id)}}`)
     .replace('const shared={}', 'const shared=window.shared={}') }))
 }
}]})
const html=readFileSync('index.html','utf8').replace(/<script type=module.*?<\/script>/,()=>'<script>'+result.outputFiles[0].text+'</script>')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:832,height:384},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(60000)
 await p.route('**/*',route=>route.fulfill({contentType:'text/html',body:html}))
 await p.goto('https://stage.test/?stage=falke')
 await p.locator('#Play').tap()
 await p.evaluate(()=>{
   window.hold=true;window.release={};window.disposed=[]
   window.root=document.querySelector('#menu')
   window.grid=document.querySelector('#actions')
   window.budget=shared.auto
   window.invalid=0
   requestAnimationFrame(function check(){
     if(document.querySelector('#hud').hidden&&(!root.isConnected||!grid.isConnected||root.hidden||root.inert||!root.getClientRects().length))invalid++
     requestAnimationFrame(check)
   })
 })
 const shot=id=>p.screenshot({path:'reports/preview-'+id+'.jpg'})
 await shot('before')
 await p.locator('#car-compact').tap()
 await p.waitForFunction(()=>release.compact)
 await p.locator('#stage').tap()
 await p.locator('#car-cross').focus()
 await p.keyboard.press('Enter')
 await p.waitForFunction(()=>release.cross)
 assert.deepEqual(await p.evaluate(()=>[document.activeElement.id,root.dataset.screen,root===document.querySelector('#menu'),grid===document.querySelector('#actions'),invalid]),['car-cross','rally',true,true,0])
 await shot('pending')
 await p.evaluate(()=>{document.querySelector('#start').click()})
 assert.ok(await p.locator('#actions').isVisible())
 await p.evaluate(()=>release.cross())
 await p.waitForSelector('#hud')
 await p.evaluate(()=>release.compact())
 await p.waitForFunction(()=>disposed.includes('compact'))
 const state=await p.evaluate(()=>[document.querySelector('canvas').race.carId,location.search,localStorage.feuerCar,localStorage.feuerStage,invalid,shared.auto===budget,disposed])
 assert.deepEqual(state,['cross','?stage=kesselpass&car=cross','cross','kesselpass',0,true,['compact']])
 await shot('started')
 await p.reload()
 await p.locator('#Play').tap()
 await p.evaluate(()=>{window.fail=true})
 await p.locator('#car-sedan').tap()
 await p.waitForFunction(()=>document.querySelector('#start').textContent.includes('Retry'))
 assert.equal(await p.evaluate(()=>localStorage.feuerCar),'cross')
 await p.locator('#start').tap()
 await p.waitForSelector('#hud')
 assert.equal(await p.evaluate(()=>document.querySelector('canvas').race.carId),'sedan')
 await p.reload()
 await p.locator('#Play').tap()
 await p.evaluate(()=>{window.hold=true;window.release={};window.disposed=[]})
 await p.locator('#car-compact').tap()
 await p.waitForFunction(()=>release.compact)
 await p.locator('#start').tap()
 await p.keyboard.press('Escape')
 await p.evaluate(()=>release.compact())
 await p.waitForFunction(()=>localStorage.feuerCar==='compact')
 assert.equal(await p.locator('#menu').getAttribute('data-screen'),'home')
 await p.locator('#Play').tap()
 await p.evaluate(()=>{
   window.hold=false
   window.pad={index:0,id:'Razer Junglecat R (Vendor: 1532 Product: 070a)',connected:true,mapping:'',axes:[0,0,0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))}
   Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
 })
 const frames=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 await frames()
 const press=async i=>{
   for(const value of [1,0]){
     await p.evaluate(([i,value])=>pad.buttons[i]={pressed:!!value,value},[i,value])
     await frames()
   }
 }
 await press(14);await press(13);await press(0)
 await p.waitForFunction(()=>localStorage.feuerCar==='coupe')
 assert.equal(await p.evaluate(()=>document.activeElement.id),'car-coupe')
 await press(15);await press(0)
 await p.waitForFunction(()=>localStorage.feuerStage==='sierra')
 assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Sierra Roja')
 await p.evaluate(()=>window.pad=null)
 await frames()
 await p.setViewportSize({width:390,height:844})
 const usage=[]
 for(let i=0;i<3;i++){
   for(const title of ['Falkengrat','Sierra Roja']){
     await p.getByRole('button',{name:title,exact:true}).tap()
     await p.waitForFunction(title=>localStorage.feuerStage===title,title==='Falkengrat'?'falke':'sierra')
     await frames()
     usage.push(await p.evaluate(()=>({...shared.renderer.info.memory})))
   }
 }
 console.log('Live renderer resources',usage)
 for(const key of ['textures','geometries'])for(const i of [2,3])assert.ok(usage[i+2][key]<=usage[i][key])
 await shot('portrait')
 assert.deepEqual(errors,[])
 console.log('Persistent menu, pending Start, stale disposal, recovery and Auto continuity passed')
}finally{await browser.close()}
