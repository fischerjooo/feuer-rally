import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
globalThis.location={search:'?stage=falke'}
const {section}=await import('./geology.js'),{finish}=await import('./stage.js')
test('every physical cross section matches the iteration 72 collision floor',()=>{
 const h=createHash('sha256')
 for(let i=0;i<=finish;i+=2)for(const s of [-1,1])h.update(JSON.stringify(section(i,s).slice(0,9)))
 assert.equal(h.digest('hex'),'35be86c7a49e6e01e98ee45cf0163b9506c0286cf07db1acdacf63a0797ae63e')
})
test('streaming joins and apron profile remain continuous through backtracking',()=>{
 for(const s of [-1,1]){
  let prev,edge;const joins=[]
  const rim=[]
  for(let block=0;block<finish;block+=80){
   for(let i=block;i<=Math.min(block+80,finish);i+=2){
    const row=section(i,s)
    if(i===block&&edge)assert.deepEqual(row,edge)
    assert.equal(row.length,11)
    assert.ok(row[9][0]>18 && row[9][0]<=54 && row[10][0]>row[9][0] && row[9][1]<row[8][1] && row[10][1]<row[9][1])
    if(prev)assert.ok(Math.abs(prev[9][1]-row[9][1])<3)
    if(s===1&&i>=2830&&i<=2920)rim.push(row[9][1])
    edge=prev=row
   }
   joins.push([block,section(block,s)])
  }
  for(const [t,row] of joins.reverse())assert.deepEqual(section(t,s),row)
  if(s===1)assert.ok(Math.max(...rim)-Math.min(...rim)>2)
 }
})
