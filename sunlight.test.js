import test from 'node:test'
import assert from 'node:assert/strict'
import {skyline} from './sunlight.js'

test('ridge shadows follow the sun, leave sky-facing slopes lit and soften at grazing height',()=>{
 const sky=skyline({x:1,y:1,z:0})
 sky.edge([5,5,-4],[5,7,4],80)
 assert.equal(sky.shade([0,0,0],80),1)
 assert.equal(sky.shade([0,1,0],80),.5)
 assert.equal(sky.shade([0,2,0],80),0)
 assert.equal(sky.shade([6,0,0],80),0)
 assert.equal(sky.shade([0,0,5],80),0)
})

test('stream joins, reverse loading and overlapping ridges preserve the maximum occlusion',()=>{
 const sky=skyline({x:0,y:1,z:1})
 sky.edge([-4,7,6],[0,7,6],81)
 const value=sky.shade([0,0,0],80)
 assert.equal(value,1)
 sky.edge([4,7,6],[0,7,6],79)
 sky.edge([-4,3,6],[4,3,6],79)
 for(const x of [-.001,0,.001])assert.equal(sky.shade([x,0,0],80),value)
 assert.equal(sky.shade([0,0,0],160),0)
})
