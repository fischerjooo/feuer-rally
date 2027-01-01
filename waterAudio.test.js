import {test} from 'node:test'
import assert from 'node:assert/strict'
import {signals} from './engine.js'
import {flooded} from './weather.js'
function patch(speed=20,load=3200,age=0,d=.79){
 const {drag}=flooded({bank:0},0,d,false,speed,load,age)
 return {waterDrag:drag,patchSpeed:speed,load,hit:true}
}
const sound=(w,...others)=>signals({gear:1,u:20,wheels:others.length?[w,...others]:Array(4).fill(w)}).water
test('spray requires loaded moving contact even at high wheel rpm',()=>{
 const w=patch()
 for(const empty of [{...w,hit:false},{...w,load:0},{...w,waterDrag:0},{...patch(0),omega:160}])assert.equal(sound(empty),0)
 assert.equal(sound({...w,omega:0}),sound(patch(-20)))
 assert.equal(sound(w,{}, {},{}),sound(w)/2)
})
test('spray follows drainage, speed and support-limited water work',()=>{
 const wet=sound(patch())
 for(const lower of [patch(10),patch(20,100),patch(20,3200,30),patch(20,3200,0,0)])assert.ok(sound(lower)>0&&sound(lower)<wet)
 assert.equal(sound(patch(70)),1)
})
test('wet scrub responds to lateral dissipation, even under matching lock',()=>{
 const w={...patch(),k:-1,a:.15,film:1,fy:-2000,sideSpeed:3}
 const cue=o=>signals({gear:1,u:20,wheels:[{...w,...o}]})
 const base=cue({})
 assert.ok(base.side>0)
 assert.equal(base.side,cue({sideSpeed:-3,fy:2000}).side)
 for(const o of [{film:0},{load:0},{hit:false},{sideSpeed:0},{fy:100}])assert.equal(cue(o).side,0)
 for(const o of [{fy:-500},{film:.15},{sideSpeed:.75}]){
  assert.equal(cue(o).slip,base.slip)
  assert.equal(cue(o).side,base.side/2)
 }
 assert.equal(cue({sideSpeed:40}).side,1)
})

test('gravel shear follows dissipated longitudinal and lateral work at individual contacts',()=>{
 const w={gravel:true,hit:true,load:3000,loose:1,omega:0,patchSpeed:12,sideSpeed:0,fx:-1500,fy:0}
 const cue=(o={},count=1)=>signals({gear:1,u:12,wheels:Array(count).fill({...w,...o})}).scatter
 const locked=cue()
 assert.ok(locked>.6&&locked<1)
 assert.equal(cue({patchSpeed:-12,fx:1500}),locked)
 assert.equal(cue({patchSpeed:0,omega:32,fx:1500}),locked)
 assert.equal(cue({patchSpeed:0,sideSpeed:12,fy:-1500}),locked)
 for(const o of [{hit:false},{load:0},{gravel:false},{omega:32},{fx:1500}])assert.equal(cue(o),0)
 assert.ok(cue({film:1})<locked&&cue({loose:0})<locked)
 assert.equal(cue({},4),1)
})
