import assert from 'node:assert/strict'
globalThis.location={search:'?stage=falke'}
const {Rigid,ready,primeContacts}=await import('./rigid.js')
await ready
const make=substeps=>new Rigid({substeps,finite:true,aligned:true,crush:true,rig:true,steering:true,power:true,lsd:true,discs:true,brushModel:true,micro:true,soil:true,relax:true,edges:true})
const run=(c,n)=>{
 const log=[]
 for(let i=0;i<n;i++){
 c.step(1/120,{gas:+(i<195),turn:i<80?.95:-.4,brake:+(i>=195)})
 const b=c.sim.body
 log.push(JSON.stringify([b.translation(),b.rotation(),b.linvel(),b.angvel(),c.impacts,c.penalty,c.time,c.times,c.motor,c.wheels.map(w=>[w.spin,w.load,w.omega,w.delta,w.travel,w.k,w.a]),c.crash]))
 }
 return log
}
import {createHash} from 'node:crypto'
const hash=x=>createHash('sha256').update(x).digest('hex')
for(const n of [1,2,4]){
 let c=make(n)
 const seed=c.initialWorld=c.sim.world.takeSnapshot(),digest=hash(seed)
 primeContacts()
 let expected
 for(let i=0;i<=24;i++){
 const t=performance.now()
 if(i){
 const next=c.restart()
 c.dispose();c=next
 }
 const ms=performance.now()-t
 assert.equal(c.initialWorld,seed)
 assert.equal(c.absEnabled,!!(i%2))
 assert.deepEqual([c.time,c.impacts,c.penalty,c.autoRecoveries,c.times],[0,0,0,0,[]])
 c.absEnabled=false
 const log=run(c,120)
 c.reset(20,1,0,20)
 log.push(...run(c,260))
 assert.ok(c.impacts)
 const penalty=c.penalty
 c.reset()
 assert.equal(c.penalty,penalty+5)
 log.push(...run(c,60))
 const checksum=hash(log.join('\n'))
 expected??=checksum
 assert.equal(checksum,expected)
 c.times.push(42,51);c.autoRecoveries=2;c.absEnabled=!(i%2)
 global.gc()
 const {rss,arrayBuffers,external,heapUsed}=process.memoryUsage()
 console.log(JSON.stringify({n,i,ms,checksum,rss,arrayBuffers,external,heapUsed}))
 }
 assert.equal(hash(seed),digest)
 assert.throws(()=>new Rigid({...c.config,edges:false},c),/Incompatible/)
 c.dispose()
}
