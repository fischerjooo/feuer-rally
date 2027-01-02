import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {build} from './bundle.mjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
 const js=(await build({entryPoints:['boot.js'],bundle:true,write:false,plugins:[{name:'last-metres',setup(b){
   b.onLoad({filter:/app[.]js$/},a=>({contents:readFileSync(a.path,'utf8').replace('   r=run','   r=run;r.reset(finish-6,0,0,12);r.times=[100,180];r.time=257;').replace('r = makeStage();','r = makeStage();r.reset(finish-6,0,0,12);r.times=[100,180];r.time=257;').replace('mode = "finish";','window.device.buttons[9]=1;mode = "finish";')}))
 }}]})).outputFiles[0].text
 const page=readFileSync('index.html','utf8').replace(/<script type=module.*?<\/script>/,()=>'<script>'+js+'</script>')
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:r.request().url().includes('?stage')?page:'seed'}))
 await p.goto('https://lab.test/')
 await p.evaluate(()=>{localStorage.feuerBest='321';localStorage['fr-rigid-v1-falke14_wet_0']='285'})
 await p.addInitScript(()=>{
   window.device={id:'Generic',index:2,connected:true,mapping:'standard',axes:[0,0],buttons:Array(17).fill(0)}
   Object.defineProperty(navigator,'getGamepads',{value:()=>[null,null,device]})
 })
 await p.goto('https://lab.test/?stage=falke')
 await p.waitForFunction(()=>document.querySelector("#info")?.textContent.includes("FALKENGRAT"))
 await p.locator('#Play').tap();await p.locator('#weather').tap();await p.waitForURL('**/*weather=wet');await p.waitForFunction(()=>document.querySelector('#info').innerText.includes('4:45'))
 await p.locator('#start').tap()
 await p.keyboard.down('w')
 await p.waitForFunction(()=>Number(localStorage['fr-rigid-v1-falke14_wet_0'])<285,null,{timeout:60000})
 await p.waitForTimeout(500)
 assert.match(await p.locator('#info').innerText(),/FINISH/)
 assert.match(await p.locator('#info').innerText(),/Personal best/i);await p.screenshot({path:'reports/finish.jpg'})
 assert.equal(await p.locator('#start').innerText(),'Race again →')
 const records=()=>p.evaluate(()=>[localStorage.feuerBest,localStorage['fr-rigid-v1-falke14_wet_0']])
 const result=await records()
 assert.equal(result[0],'321')
 assert.ok(Number(result[1])>=257)
 await p.reload()
 await p.waitForFunction(()=>document.querySelector('#info').innerText.includes('4:17'))
 assert.deepEqual(await records(),result)
 console.log('six metre seeded finish, before 321/285, after reload',result)
}finally{await b.close()}
