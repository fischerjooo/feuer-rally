import test from 'node:test'
import assert from 'node:assert/strict'
import {finishTime} from './records.js'
test('stale finish never replaces a quicker saved lap',async()=>{
 let queue=Promise.resolve()
 const env={navigator:{locks:{request:(key,fn)=>queue=queue.then(fn)}},localStorage:{wet:150,dry:185}}
 const results=await Promise.all([120,140,120].map(t=>finishTime('wet',t,env)))
 assert.deepEqual(results.map(x=>x.best),[120,120,120])
 assert.deepEqual(results.map(x=>x.previous),[150,120,120])
 assert.equal(env.localStorage.dry,185)
})
test('fallback ignores invalid data and surfaces write failures',async()=>{
 const env={localStorage:{lap:'-5'}}
 assert.equal((await finishTime('lap',120,env)).best,120)
 Object.freeze(env.localStorage)
 await assert.rejects(finishTime('lap',110,env))
 assert.equal(env.localStorage.lap,120)
})
