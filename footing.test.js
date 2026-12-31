import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'

// Each stage is selected at module initialization.
for (const stage of ['kesselpass','saarijarvi']) {
  test(stage+' tree heights interpolate the actual collision strip on both banks',()=>{
    execFileSync(process.execPath,['--input-type=module','-e',`
      import assert from 'node:assert/strict'
      globalThis.location={search:'?stage=${stage}'}
      const {road,rut,lake}=await import('./stage.js')
      const {bankHeight,boundaries}=await import('./verge.js')
      const vertices=[]
      boundaries((p,d)=>({x:Math.abs(d),y:p.h+p.bank*d+rut(p,d),z:p.s}),vertices,[],[],[],true)
      let offset=0
      for(let i=0;i<road.length-2;i+=2)for(const side of [-1,1]){
        if(lake&&i>=764&&i<1042){offset+=18;continue}
        const p=road[i]
        for(const d of [8.6,9,10,11,12,13,14.1]){
          let j=offset
          while(vertices[j+3]<d)j+=3
          assert.ok(j<=offset+6 && vertices[j]<=d)
          const fraction=(d-vertices[j])/(vertices[j+3]-vertices[j])
          const y=vertices[j+1]*(1-fraction)+vertices[j+4]*fraction
          assert.ok(Math.abs(p.h+p.bank*d*side+bankHeight(i,side,d)-y)<1e-8)
        }
        offset+=24
      }
      assert.equal(offset,vertices.length)
    `])
  })
}
