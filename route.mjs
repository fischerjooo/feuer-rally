import assert from 'node:assert/strict'
globalThis.location={search:'?stage='+process.argv[2]}
const {ready}=await import('./rigid.js')
const {createCar}=await import('./car.js')
const {point,finish}=await import('./stage.js')
const {policy}=await import('./driver.js')
await ready
const c=createCar()
if(process.argv[3]){
 const {rearPacks}=await import("./diff.js")
 assert.ok(Object.hasOwn(rearPacks,process.argv[3]))
 c.rearPack=rearPacks[process.argv[3]]
 console.log("Rear differential",process.argv[3])
}

 let stopped=0,back=0,attempts=0,minU=0,first=null,turn=0
 for(let i=0;i<120*600&&c.s<finish;i++){
 let input
 {
 input=policy(c,2.8,6)
 const p=point(c.s)
 const cap=Math.max(5,21-5*Math.abs(c.d)-8*Math.abs(Math.sin(c.a-p.a)))
 if(c.u>cap){input.gas=0;input.brake=Math.max(input.brake,Math.min(.85,(c.u-cap)*.3))}
 if(!back&&i>480&&Math.abs(c.u)<.45&&input.gas)stopped++;else stopped=0
 if(stopped>=96){if(attempts>=3)break;attempts++;back=228;turn=Math.sign(c.d)}
 if(back){input={brake:1,turn:back<145?turn*.32:0};back--}
 }
 c.step(1/120,input)
 minU=Math.min(c.u,minU)
 if(!first&&c.impacts)first=[c.s,c.d,c.u].map(x=>x.toFixed(2))
 }

console.log(process.argv[2],c.s,finish,c.times,c.impacts,attempts)
assert.equal(c.times.length,3)
assert.equal(c.impacts,0);assert.equal(attempts,0);assert.ok(c.times.every((t,i)=>t>0&&(!i||t>c.times[i-1])))
assert.ok(c.s>=finish)
c.dispose()
