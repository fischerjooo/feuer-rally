import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 for (const [width,height,touch,wet] of [[320,568,true,true],[844,390,true,true],[1280,720,false,false],[390,844,true,false]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(90000)
 await p.goto(pathToFileURL(process.cwd()+'/Feuer-Rally.html')+'?stage=falke'+(wet?'&weather=wet':''))
 const act=sel=>touch?p.locator(sel).tap():p.locator(sel).click()
 await p.locator('#start').waitFor()
 if(wet){await p.evaluate(()=>localStorage['fr-rigid-v1-falke14_wet_0']='290');await p.reload();await p.waitForFunction(()=>document.querySelector('#info').innerText.includes('4:50'))}
 else assert.doesNotMatch(await p.locator('#info').innerText(),/Best/)
 await act('#start')
 await p.keyboard.down('w')
 await p.waitForFunction(()=>parseInt(document.querySelector('#clock small').innerText)>8)
 for(const view of ['CAM','Driver','Hood']){
 if(view!=='CAM')touch?await act('#view'):await p.keyboard.press('c')
 if(view==='Driver'){
  await p.keyboard.down('d');await p.waitForTimeout(340)
  await p.screenshot({path:'reports/'+width+'right.jpg'})
  await p.keyboard.up('d');await p.keyboard.down('a');await p.waitForTimeout(430)
  await p.keyboard.up('a')
 }
 assert.equal(await p.locator('#view').innerText(),view)
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 await p.screenshot({path:'reports/'+width+view+'.jpg'})
 console.log(width,wet,view,await p.locator('#clock small').innerText(),await p.locator('#speed').innerText())
 }
 await p.keyboard.up('w');await act('#pause')
 await p.locator('#recover').waitFor()
 assert.deepEqual(errors,[])
 await p.close()
 }
}finally{await browser.close()}
