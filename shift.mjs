// Drive real DOM controls and the production simulation with a deterministic
// tick clock so two requests can reliably land inside the 100 ms clutch cut.
import {chromium} from 'playwright'
import {build} from './bundle.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const js=(await build({entryPoints:['boot.js'],bundle:true,write:false,plugins:[{name:'clock',setup(b){
 b.onLoad({filter:/app[.]js$/},a=>({contents:readFileSync(a.path,'utf8')
 .replace('function pump(){','function pump(){return;')
 .replace('function loop(timestamp){','function loop(timestamp){return;')
 .replace('function advance(now){','function advance(now){if(!window.tickActive)return;')+`
 window.tick=(n=1)=>{
  controller()
  window.tickActive=true
  last=performance.now()-n*1000/120
  advance(last+n*1000/120)
  window.tickActive=false
  render(.016)
  return [r.motor.gear,shiftStatus.textContent]
 }
 window.seed=(speed,g)=>{
  r.reset(3110,0,0,speed);r.motor.gear=r.gear=g;count=0;acc=0
 }`}))
 }}]})).outputFiles[0].text
 const page=readFileSync('index.html','utf8').replace(/<script type=module.*?<\/script>/,()=>'<script>'+js+'</script>')
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:page}))
 await p.addInitScript(()=>{
  localStorage.feuerRigidSequential='1'
  Object.defineProperty(navigator,'getGamepads',{value:()=>[null,null,window.sim]})
  window.clicks=0
  const target=AudioParam.prototype.setTargetAtTime
  AudioParam.prototype.setTargetAtTime=function(v,...args){
   if(v===1340)window.clicks++
   return target.call(this,v,...args)
  }
 })
 await p.goto('https://lab.test/?stage=falke&weather=wet')
 await p.locator('#start').tap()
 const tick=()=>p.evaluate(()=>tick())
 await p.evaluate(()=>seed(0,1))
 await p.locator('[aria-label="Shift down"]').tap()
 assert.deepEqual(await tick(),[1,'Gear limit'])
 assert.equal(await p.evaluate(()=>clicks),1)
 await p.keyboard.press('m')
 await p.keyboard.press('e')
 assert.deepEqual(await tick(),[2,''])
 await p.keyboard.press('q')
 assert.deepEqual(await tick(),[2,'Shifting'])
 await p.evaluate(()=>seed(39,3))
 await p.keyboard.down('s')
 await p.keyboard.press('q')
 assert.deepEqual(await tick(),[3,'Overrev risk'])
 await p.keyboard.up('s')
 for(const id of ['Razer Junglecat R (Vendor: 1532 Product: 070a)','XInput']){
  await p.evaluate(id=>{window.sim={id,index:2,mapping:'',connected:true,axes:Array(6).fill(0),buttons:Array.from({length:17},()=>({value:0,pressed:false}))};seed(39,3)},id)
  await tick()
  await p.evaluate(()=>{for(const i of [4,6])sim.buttons[i]={value:1,pressed:true}})
  assert.deepEqual(await tick(),[3,'Overrev risk'])
  await p.evaluate(()=>{window.sim=null})
  await tick()
 }
 await p.evaluate(()=>seed(0,1))
 await p.keyboard.down('s')
 await p.evaluate(()=>{for(let i=0;i<8;i++)window.tick(10)})
 await p.keyboard.press('e')
 assert.deepEqual(await tick(),[0,'Reverse'])
 assert.equal(await p.evaluate(()=>clicks),1)
 await p.waitForFunction(()=>!document.querySelector('#shiftStatus').textContent)
 console.log('Manual rejection, touch, keyboard, raw gamepads and mute passed')
}finally{await b.close()}
