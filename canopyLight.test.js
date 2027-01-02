import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {sunlightField,penumbra} from './canopyLight.js'
const field=sunlightField({x:-1,y:1,z:0})
const trees=[{X:0,Y:0,Z:0,h:10,broad:true}]
test('crown casts downsun, falls off at shoulder and clears roof above it',()=>{
 assert.equal(field(trees,-5,0,0),0)
 assert.equal(field(trees,5,0,0),1)
 assert.equal(field(trees,5,0,6),0)
 assert.equal(field(trees,5,6,0),0)
 const edge=field(trees,5,0,3)
 assert.ok(edge>0&&edge<1)
})
test('partial and full shade restore exact colour bytes on demotion without accumulated tint',()=>{
 const g=new T.BufferGeometry()
 g.setAttribute("position",new T.Float32BufferAttribute(Array(6).fill([5,0,0]).flat(),3))
 const color=new T.Uint8BufferAttribute(Array(18).fill(172),3,true)
 g.setAttribute("color",color)
 const apply=penumbra(g,[[0,6,0]],[trees,[],trees],field,false)
 for(let k=0;k<10;k++){
   apply(.5);const mid=color.array[0];apply(1)
   assert.ok(color.array[0]<mid&&mid<172&&color.array[0]<color.array[2])
   const v=color.version;apply(1);assert.equal(color.version,v)
   apply(0);assert.ok(color.array.every(x=>x===172))
 }
})

test('stacked spruce skirts use stage sun direction, crown height and receiver elevation',()=>{
 for(const [tiers,y] of [[3,48],[4,70]]){
   const shade=sunlightField({x:-80,y,z:-45},tiers)
   const stand=[{X:23,Y:4,Z:9,h:10}]
   const sample=(rise,height=0,side=0)=>shade(stand,23+80*rise/y,4+height,9+45*rise/y+side)
   assert.equal(sample(-3),0)
   assert.equal(sample(5),1)
   assert.equal(sample(5,0,6),0)
   assert.ok(sample(10.7)>.5&&sample(10.7)<sample(5)) // third and fourth skirts extend above trunk length
   assert.equal(sample(11.3,1.38),0)
   assert.ok(sample(11.3)>0)
   assert.ok(sample(4,0,2)>sample(4,0,3))
 }
})

test('disjoint ground bands share crown light and exclude props between verges',()=>{
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(Array(18).fill([5,0,0]).flat(),3))
 const color=new T.Uint8BufferAttribute(Array(54).fill(180),3,true)
 g.setAttribute('color',color)
 const apply=penumbra(g,[[0,6,0],[12,18,0]],[trees,[],[]],sunlightField({x:-1,y:1,z:0},4),false)
 apply(1)
 assert.deepEqual(color.array.slice(0,18),color.array.slice(36))
 assert.ok(color.array.slice(18,36).every(x=>x===180))
 for(let i=0;i<6;i++)assert.equal(color.array[i*3]<180,[0,1,4].includes(i))
 apply(0)
 assert.ok(color.array.every(x=>x===180))
})
