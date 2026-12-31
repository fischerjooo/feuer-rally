import test from 'node:test'
import assert from 'node:assert/strict'
import {escapeHint} from './escape66.js'
test('reverse hint requires sustained unproductive throttle and clears on escape',()=>{
 const hint=escapeHint(),r={motor:{},wheels:[{load:2600}],u:0,v:0}
 const tick=(input={gas:1})=>hint(r,input,1/120)
 for(let i=0;i<90;i++)assert.ok(!tick())
 for(let i=0;i<12;i++)tick()
 for(let i=0;i<300;i++)assert.ok(tick({gas:1,brake:1}))
 assert.ok(tick({brake:1}))
 r.motor.reverse=true
 assert.ok(!tick())
 r.motor.reverse=false
 for(const input of [{gas:1,slide:1},{gas:1,brake:1},{}])
  for(let i=0;i<150;i++)assert.ok(!tick(input))
 r.wheels[0].load=0
 for(let i=0;i<150;i++)assert.ok(!tick())
 r.wheels[0].load=2600
 r.v=1
 for(let i=0;i<150;i++)assert.ok(!tick())
 r.v=0
 for(let i=0;i<150;i++)tick()
 assert.ok(tick())
 assert.ok(!hint(null))
 assert.ok(!tick())
})
