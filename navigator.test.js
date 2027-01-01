import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {boards,stations,routeScreen} from './navigator.js'
import {notes,point,finish} from './stage.js'
import {readFileSync} from 'node:fs'

test('All four stage surveys have one unambiguous advance board per bend',async()=>{
 for(const stage of ['falke','sierra','kesselpass','saarijarvi']){
  globalThis.location={search:'?stage='+stage}
  try{
   const {notes}=await import('./stage.js?boards='+stage)
   const m=stations(notes)
   assert.equal(m.length,notes.length)
   assert.ok(m.length>0)
   for(const [i,n] of notes.entries()){
    const b=m[i]
    assert.ok(b.start===n.start&&b.s>=8&&b.start-b.s>=24&&b.start-b.s<=59)
    assert.ok(!i||b.s-m[i-1].s>=12)
    assert.equal(b.side,n.dir==='R'?-1:1)
    assert.equal(b.grade,n.grade)
    assert.ok(['HP','2','3','4','5'].includes(n.grade))
   }
  }finally{delete globalThis.location}
 }
})

test('One atlas batch tracks forward, rewind and recovery. Only Driver refreshes navigation',()=>{
 const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>{})})
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
  const world=new Group(),car=new Group()
  const update=boards(world,(p,d)=>[p.x+d*Math.cos(p.a),p.h,-p.y+d*Math.sin(p.a)])
  assert.equal(world.children.length,1)
  const {geometry:g}=world.children[0],m=stations(notes)
  assert.equal(g.index.count,m.length*12)
  for(const s of [0,finish,30,790,400,0]){
   update(s)
   assert.equal(g.drawRange.count,m.filter(b=>b.s>=s-40&&b.s<=s+160).length*12)
  }
  for(const [i,b] of m.entries()){
   const p=point(b.s)
   for(let j=0;j<8;j++){
    const a=g.attributes.position,k=8*i+j
    const d=(a.getX(k)-p.x)*Math.cos(p.a)+(a.getZ(k)+p.y)*Math.sin(p.a)
    assert.ok(d*b.side>p.width+.45)
   }
  }
  const nav=routeScreen(car),lcd=car.children[0],tex=lcd.material.map
  nav(0,true)
  const v=tex.version
  nav(1,true);nav(20,false)
  assert.equal(tex.version,v)
  assert.equal(lcd.visible,false)
  nav(20,true)
  assert.equal(tex.version,v+1)
  assert.equal(lcd.visible,true)
 }finally{delete globalThis.document}
})

test('No screen-space speed, map, notes or race timer',()=>{
 const html=readFileSync(new URL('index.html',import.meta.url),'utf8')
 assert.doesNotMatch(html,/id="(speed|map|clock|note)"/)
})

test('The shared LCD still updates in Chase and Hood with the cockpit hidden',async()=>{
 const {vehicle}=await import('./vehicle.js'),{crew}=await import('./crew.js')
 const {chassis,wheel}=vehicle(),digits=[]
 globalThis.document={createElement:()=>({getContext:()=>({fillText(t){digits.push(t)},fillRect(){}})})}
 try{
  const paint=crew(chassis,wheel)
  const screen=chassis.userData.instrument
  paint({u:25,gear:3},false)
  assert.equal(screen.visible,false)
  assert.deepEqual(digits.slice(0,2),[3,' 90'])
  const v=screen.material.map.version
  paint({u:25,gear:3},false)
  assert.equal(screen.material.map.version,v)
  digits.length=0
  paint({u:-5,motor:{reverse:true,rpm:1200}},false)
  assert.deepEqual(digits.slice(0,2),['R',' 18'])
  paint({u:25,gear:3},true)
  assert.ok(screen.visible)
 }finally{delete globalThis.document}
})

test('Falkengrat approach boards leave time to read before the pillar crossing',async()=>{
 globalThis.location={search:'?stage=falke'}
 try{
  const m=stations((await import('./stage.js?approach')).notes)
  assert.deepEqual(m.filter(b=>[485,590,752].includes(b.start)).map(b=>[b.s,b.side,b.grade]),[[426,-1,'3'],[531,1,'3'],[693,-1,'HP']])
 }finally{delete globalThis.location}
})
