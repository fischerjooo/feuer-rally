import test from 'node:test'
import assert from 'node:assert/strict'

test('wet Falkengrat split-grip launch and lift-off rotation',async()=>{
 globalThis.location={search:'?stage=falke&weather=wet'}
 const {ready,Rigid}=await import('./rigid.js')
 const {road}=await import('./stage.js')
 const {rearPacks}=await import('./diff.js')
 await ready
 for(const substeps of [1,2,4]){
  const c=new Rigid({substeps,finite:true,aligned:true,crush:true,rig:true,steering:true,power:true,lsd:true,discs:true,brushModel:true,micro:true,soil:true,relax:true,edges:true})
  function drive(pack,launch){
   c.rearPack=pack
   c.reset(25,0,launch?road[25].width:0,launch?4:14)
   let spread=0,yaw=0
   for(let i=0;i<108;i++){
    c.step(1/120,{gas:launch||i<40?1:0,turn:!launch&&i>18?.27:0,brake:0})
    if(i>=40){
     spread+=Math.abs(c.wheels[1].omega-c.wheels[3].omega)/68
     yaw+=c.sim.body.angvel().y/68
    }
   }
   assert.equal(c.impacts,0)
   return {spread,yaw,speed:c.u}
  }
  try{
   const {Loose,Stock,Tight}=rearPacks
   const a=drive(Loose,true), b=drive(Stock,true)
   assert.ok(a.spread>b.spread+2 && a.speed<b.speed)
   const [l,s,t]=[Loose,Stock,Tight].map(p=>drive(p,false))
   assert.ok(l.yaw<s.yaw && s.yaw<t.yaw && t.yaw<0)
   assert.ok(l.spread>s.spread && s.spread>t.spread)
  }finally{c.dispose()}
 }
})
