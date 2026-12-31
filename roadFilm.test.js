import test from 'node:test'
import assert from 'node:assert/strict'
import {collectFilm} from './roadFilm.js'
import {radius} from './tyre.js'
import {vehicle} from './vehicle.js'

const wheel=(params={})=>({hit:true,contact:{},load:3200,gravel:true,roadSpeed:20,crossSpeed:0,omega:20/radius,...params})
function run(wheels,hz=120,film=new Float32Array(4)){
 for(let i=0;i<30*hz;i++)collectFilm(film,wheels,1/hz)
 return film
}
test('film follows individual contacts and never grows parked or airborne',()=>{
 const f=run([wheel({load:0}),wheel({hit:null}),wheel({roadSpeed:0,omega:0}),wheel({gravel:false})])
 assert.deepEqual([...f],[0,0,0,0])
 const split=run([wheel(),wheel({load:800}),wheel({film:.55}),wheel({omega:0})])
 assert.ok(split[1]<split[0]&&split[0]<split[3]&&split[3]<split[2]&&split[2]<1)
})
test('wet pavement washes panels gradually, dry pavement preserves them and reverse is symmetric',()=>{
 const f=run([wheel(),wheel({roadSpeed:-20,omega:-20/radius}),wheel(),wheel()])
 const old=f[0]
 assert.equal(f[1],old)
 run([wheel({gravel:false,film:.55}),wheel({gravel:false}),wheel({gravel:false,film:.2}),wheel({gravel:false,film:.55,hit:null})],120,f)
 assert.ok(f[0]>0&&f[0]<f[2]&&f[2]<old)
 assert.equal(f[1],old);assert.equal(f[3],old)
})
test('wheel exposure is stable across tick rates and bound to this car material',()=>{
 const wheels=Array.from({length:4},()=>wheel())
 for(const hz of [120,240,480])assert.ok(Math.abs(run(wheels,hz)[0]-(1-Math.exp(-.96)))<.00001)
 const {chassis,tyres}=vehicle()
 const f=chassis.userData.roadFilm
 assert.equal(f,tyres.material.userData.roadFilm)
 run(wheels,120,f)
 assert.ok(f[0]>.6)
 assert.equal(vehicle().chassis.userData.roadFilm[0],0)
})
