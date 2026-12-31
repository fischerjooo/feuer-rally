import test from 'node:test'
import assert from 'node:assert/strict'
import {aggregate} from './finishes.js'
import {graphics} from './resolution.js'
import {adaptiveRelief,facets as rows} from './relief.js'

function fixture(){
  const data=new Uint8Array(128*128*4)
  for(let i=0;i<data.length;i+=4){
    data.fill(165+((i/4*37)%81),i,i+3)
    data[i+3]=255
  }
  return aggregate({getImageData:()=>({data})},'low')
}

test('wet and dry facet response preserves packed strata, sampler and source',()=>{
  const {map}=fixture(),p=map.image.data.slice()
  const dry=facets(map,false),wet=facets(map,true)
  assert.notDeepEqual(dry.image.data,wet.image.data)
  for(const tile of [dry,wet]){
    assert.equal(tile.image.data.byteLength,65536)
    assert.deepEqual(tile.image.data.filter((_,i)=>i%4===3),p.filter((_,i)=>i%4===3))
    for(const key of ['wrapS','wrapT','flipY','generateMipmaps','minFilter','magFilter','colorSpace'])assert.equal(tile[key],map[key])
  }
  assert.deepEqual(map.image.data,p)
})

test('mobile Auto swaps one cached relief map only after sustained headroom',()=>{
  const m=fixture(),base=m.map,version=m.version
  const update=adaptiveRelief(m,true),g=graphics({coarse:true,dpr:2})
  function run(count,hz){
    for(let i=0;i<count;i++)update(g.observe(1/hz).level)
    return m.map
  }
  assert.equal(run(360,60),base)
  const high=run(1200,60)
  assert.notEqual(high,base)
  assert.equal(run(1,5),high)
  update(4)
  assert.equal(m.map,high)
  assert.equal(run(600,30),base)
  update(4)
  assert.equal(m.map,base)
  assert.equal(run(2400,60),high)
  assert.equal(m.version,version)
})

function facets(map,wet){
  const job=rows(map,wet)
  for(let i=0;i<31;i++)assert.equal(job.next().done,false)
  return job.next().value
}

test('interrupted preparation never exposes a partial surface',()=>{
  const m=fixture(),base=m.map,update=adaptiveRelief(m,false)
  for(let i=0;i<16;i++)update(5)
  for(let i=0;i<100;i++)update(2)
  for(let i=0;i<15;i++)update(5)
  assert.equal(m.map,base)
  update(5)
  assert.notEqual(m.map,base)
  const half=m.map
  for(let i=0;i<2;i++){update(5);assert.equal(m.map,half)}
  update(5)
  assert.notEqual(m.map,half)
  assert.deepEqual(m.map.image.data,facets(base,false).image.data)
})

test('half relief bounds promotion and demotion, reversals reuse both textures',()=>{
  for(const wet of [true,false]){
    const m=fixture(),base=m.map,update=adaptiveRelief(m,wet)
    const at=n=>{update(n);return m.map}
    for(let i=0;i<32;i++)assert.equal(at(4),base)
    const mid=at(5)
    assert.equal(at(5),mid)
    assert.equal(at(6),mid)
    const full=at(6)
    const a=base.image.data,b=mid.image.data,c=full.image.data
    assert.ok(b.every((v,i)=>v===((a[i]+c[i]+1)>>1)))
    assert.equal(at(4),full)
    assert.equal(at(3),mid)
    assert.equal(at(3),mid)
    assert.equal(at(2),mid)
    assert.equal(at(2),base)
    assert.equal(at(5),mid)
    assert.equal(at(3),mid)
    assert.equal(at(3),mid)
    assert.equal(at(2),base)
    for(let i=0;i<3;i++)assert.equal(at(5),mid)
    assert.equal(at(5),full)
  }
})
