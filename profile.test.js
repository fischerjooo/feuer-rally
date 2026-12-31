import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replaceOne,timer,summarize} from './profile-tools.mjs'

test('Profile hooks reject missing and duplicate render anchors',()=>{
 assert.equal(replaceOne('a*b','*','@'),'a@b')
 for(const x of ['ab','a**b'])assert.throws(()=>replaceOne(x,'*','@'))
})
test('Frame statistics exclude initial zero and missing GPU results, count late callbacks',()=>{
 const s=summarize([{ms:null},{ms:16.7,gpu:1},{ms:25},{ms:52}])
 assert.equal(s.ms.n,3)
 assert.equal(s.ms.median,25)
 assert.equal(s.ms.p95,52)
 assert.equal(s.over60,3)
 assert.equal(s.over17,2)
 assert.equal(s.over25,1)
 assert.equal(s.over50,1)
 assert.equal(s.gpu.n,1)
 assert.equal(summarize([{ms:30}]).gpu,null)
})
test('GPU timing is optional, bounded and never reads pending or disjoint results',()=>{
 const none=timer({getExtension:()=>null},true)
 assert.equal(none.supported,false)
 none.begin({});none.end();none.close()
 let available=false,invalid=false,created=0,deleted=0
 const gl={getExtension:()=>({}),getParameter:()=>invalid,createQuery:()=>({id:++created}),
  beginQuery(){},endQuery(){},deleteQuery(){deleted++},QUERY_RESULT_AVAILABLE:1,
  getQueryParameter(q,kind){
   if(kind===1)return available
   assert.ok(available&&!invalid)
   return 2500000
  }}
 const t=timer(gl,true),run=row=>{t.begin(row);t.end()}
 const first={}
 run(first)
 for(let i=0;i<10;i++)run({})
 assert.equal(created,8)
 assert.equal(first.gpu,undefined)
 available=true
 const late={}
 run(late)
 assert.equal(first.gpu,2.5)
 invalid=true
 run({})
 assert.equal(late.gpu,undefined)
 t.close()
 assert.equal(created,deleted)
})

import {execFileSync} from 'node:child_process'
test('Developer probes still bundle against the current game without launching a browser',()=>{
 for(const mode of ['fixed','auto','no-submit','no-trails']){
  execFileSync(process.execPath,['profile.mjs',mode,'--check'],{env:{...process.env,BUILD_SHA:'check'}})
 }
})
