import test from 'node:test'
import assert from 'node:assert/strict'
import {Rigid,ready} from './rigid.js'
import {account,fresh} from './damage.js'

test('unlocated work never invents a central dent',()=>{
 const c={crash:fresh(),impacts:0,penalty:0,damage:0}
 account(c,new Map([[1,{energy:20000,located:false}]]))
 assert.equal(c.penalty,2)
 assert.equal(c.crash.panels.length,0)
 assert.ok(c.damage>0)
})

for(const substeps of [1,2,4])test('free oblique Kesselpass strikes at '+120*substeps,async()=>{
 await ready
 const c=new Rigid({substeps,finite:true,aligned:true,crush:true,rig:true,steering:true,power:true,lsd:true,discs:true,brushModel:true,micro:true,soil:true,relax:true,edges:true})
 try{
  // Reversing the body and signed speed keeps the incoming world velocity.
  for(const [s,yaw,d,speed,corner,kind] of [
   [30,.75,1,10,2,'rail'],[30,.75+Math.PI,1,-10,1,'rail'],
   [456,-.36,-3.686058925962366,10,2,'rock'],
   [456,-.36,-3.686058925962366,20,2,'rock']
  ]){
   c.reset(s,yaw,d,speed)
   const penalty=c.penalty,impacts=c.impacts
   let peak=0,spin=0,hit
   for(let i=0;i<120;i++){
    c.step(1/120,{gas:0,turn:0,brake:0})
    if(c.peakImpulse>peak){peak=c.peakImpulse;hit=c.contactKind}
    spin=Math.max(spin,Math.abs(c.sim.body.angvel().y))
   }
   assert.equal(hit,kind)
   assert.ok(peak>5000 && spin>.5)
   assert.ok(c.crash.work>15000 && c.crash.work<560*speed**2)
   assert.equal(c.impacts-impacts,speed===20?2:1)
   assert.equal(c.penalty-penalty,2*(c.impacts-impacts))
   assert.ok(c.crash.corners[corner]>.2)
   const panel=c.crash.panels.find(Boolean)
   assert.ok(panel && (speed<0?panel.z>1.7:panel.z<-1.7))
   if(kind==='rail')assert.ok(speed<0?panel.x<-.7:panel.x>.7)
  }
 }finally{c.dispose()}
})
