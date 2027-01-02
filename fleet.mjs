import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {models} from './catalogue.js'
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:832,height:384},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(60000)
 const url=pathToFileURL(process.cwd()+'/Feuer-Rally.html').href
 const tap=id=>p.locator('#'+id).tap()
 const shot=id=>p.screenshot({path:'reports/fleet-'+id+'.jpg',quality:94})
 await p.goto(url)
 await tap('Play')
 for(const id of ['compact','coupe','sedan','cross','awd']){
   await tap('car-'+id)
   await p.waitForFunction(car=>localStorage.feuerCar===car,id)
   await p.waitForFunction(model=>document.querySelector('#summary')?.textContent.includes(model),models[id])
   assert.equal(await p.evaluate(()=>localStorage.feuerCar),id)
   assert.equal(await p.locator('#actions [id^=car-]').count(),5)
   assert.equal(await p.locator('#car-'+id).getAttribute('aria-pressed'),'true')
   await p.waitForTimeout(1000)
   await shot(id)
   assert.ok((await p.locator('#summary').textContent()).includes(models[id]))
   await tap('start')
   await p.keyboard.down('w')
   await p.waitForFunction(()=>document.querySelector('canvas').race.metres>10)
   const telemetry=await p.evaluate(()=>document.querySelector('canvas').race)
   assert.equal(telemetry.carId,id)
   const [mass,span]=({awd:[1120,2.55],compact:[1020,2.445],coupe:[1220,2.225],sedan:[1250,2.635],cross:[1270,2.595]})[id]
   assert.ok(Math.abs(telemetry.mass-mass)<.001&&Math.abs(telemetry.span-span)<1e-6)
   for(const view of ['CAM','Driver','Hood']){
     if(view!=='CAM')await tap('view')
     await p.waitForTimeout(180)
     assert.equal(await p.locator('#view').innerText(),view)
     await shot(id+view)
   }
   await p.keyboard.up('w')
   await tap('pause')
   await tap('home');await tap('home')
   await p.waitForSelector('#Play')
   assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('fr-rigid-v1-'))),[])
   await p.goto(url)
   await tap('Play')
   assert.equal(await p.locator('#car-'+id).getAttribute('aria-pressed'),'true')
   console.log(id,'offline selection, setup, driving, cameras, abort and reload passed')
 }
 assert.deepEqual(errors,[])
} finally {await b.close()}
