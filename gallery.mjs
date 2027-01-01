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
 const screen=async name=>{
   assert.equal(await p.locator('#menu').getAttribute('data-screen'),name)
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('#actions button')].every(b=>{
    const r=b.getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.top>=0&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===b
   })),width+' '+name)
   await p.screenshot({path:'reports/'+width+'-'+name+'.jpg'})
 }
 await screen('home')
 await act('#settings');await screen('settings')
 assert.equal(await p.locator('#motion').count(),0)
 assert.deepEqual(await p.locator('#actions button').evaluateAll(list=>list.map(n=>n.id)),['mute','garageBack'])
 await act('#garageBack')
 await act('#Play');await screen('rally')
 assert.equal(await p.locator('#actions [aria-pressed=true]').count(),2)
 await act('#setupCar');await screen('setup')
 await act('#start')
 await p.keyboard.down('w')
 await p.waitForFunction(()=>document.querySelector('canvas').race.metres>8)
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
 console.log(width,wet,view,await p.evaluate(()=>document.querySelector('canvas').race))
 }
 await p.keyboard.up('w');await act('#pause')
 await p.locator('#recover').waitFor()
 assert.deepEqual(errors,[])
 await p.close()
 }
 // Start a real vertical swipe on a menu button in short landscape.
 const phone=await browser.newPage({viewport:{width:568,height:320},hasTouch:true,isMobile:true})
 await phone.goto(pathToFileURL(process.cwd()+'/Feuer-Rally.html')+'?stage=falke&weather=wet')
 for(const id of ['Play'])await phone.locator('#'+id).tap()
 const client=await phone.context().newCDPSession(phone)
 const box=await phone.locator('#alternate').boundingBox()
 const swipe=(type,dy)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:box.x+30,y:box.y+10-dy}]})
 await swipe('touchStart',0)
 for(let i=1;i<=6;i++)await swipe('touchMove',i*20)
 await swipe('touchEnd',120)
 await phone.waitForFunction(()=>{const menu=document.querySelector('#menu');return menu.scrollHeight<=menu.clientHeight||menu.scrollTop>0})
 assert.equal(await phone.locator('#menu').getAttribute('data-screen'),'rally')
 await phone.locator('#garageBack').tap()
 assert.equal(await phone.locator('#menu').getAttribute('data-screen'),'home')
 await phone.close()
}finally{await browser.close()}
