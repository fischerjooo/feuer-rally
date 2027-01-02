import test from 'node:test'
import assert from 'node:assert/strict'
import {previews} from './preview.js'
import {setTimeout as pause} from 'node:timers/promises'

test('newer requests supersede a debounce and obsolete completions only dispose',async()=>{
 const releases={},events=[]
 const chooser=previews({delay:0,
   prepare:(id,signal)=>new Promise(resolve=>{
     releases[id]=()=>resolve({dispose:()=>events.push(['free',id,signal.aborted])})
   }),
   commit:(_,id)=>events.push(['commit',id]),
   signalState:()=>{}
 })
 chooser.select('skipped')
 chooser.select('car')
 await pause(5)
 chooser.select('stage')
 await pause(5)
 chooser.select('final')
 await pause(5)
 assert.equal(releases.skipped,undefined)
 releases.stage()
 await pause(0)
 assert.ok(chooser.busy)
 releases.final()
 await pause(0)
 assert.ok(!chooser.busy)
 releases.car()
 await pause(0)
 assert.deepEqual(events,[['free','stage',true],['commit','final'],['free','car',true]])
})

test('a failed transfer disposes only unowned resources',async()=>{
 let freed=0,errors=0
 const chooser=previews({delay:0,
   prepare:()=>({dispose:()=>freed++}),
   commit:(_,owned,adopt)=>{if(owned)adopt();throw Error('injected')},
   signalState:s=>{if(s==='error')errors++}
 })
 chooser.select(false)
 await pause(5)
 chooser.select(true)
 await pause(5)
 assert.deepEqual([freed,errors,chooser.busy],[1,2,false])
})
