import test from 'node:test'
import assert from 'node:assert/strict'

globalThis.location = {search:'?stage=falke'}
const {boundaries} = await import('./verge.js')
const {road, rut} = await import('./stage.js')

test('Falkengrat reuses hillside rows without changing any triangle, rail or post', () => {
  function data(weld) {
    const vertices = [], faces = [], rails = [], posts = []
    function pos(p,d) {
      return {x:p.x+d*Math.cos(p.a),y:p.h+d*p.bank+rut(p,d),z:-p.y+d*Math.sin(p.a)}
    }
    boundaries(pos,vertices,faces,rails,posts,weld)
    return {vertices, faces, rails, posts}
  }
  const a=data(false), b=data(true)
  const segments=Math.ceil((road.length-2)/2)
  assert.equal(a.vertices.length-b.vertices.length, (segments-1)*2*9*3)
  assert.deepEqual(a.rails,b.rails)
  assert.deepEqual(a.posts,b.posts)
  assert.equal(a.faces.length,b.faces.length)
  for(let i=0;i<a.faces.length;i++){
    for(let k=0;k<3;k++){
      const expected=a.vertices[3*a.faces[i]+k]
      assert.ok(Number.isFinite(expected))
      assert.equal(b.vertices[3*b.faces[i]+k],expected)
    }
  }
})

test('Both rails keep metre scale through bends, cap folds and streamed joins',async()=>{
 const {railDistances,railUV,beam}=await import('./verge.js')
 const at=(p,d,h)=>[p.x+d*Math.cos(p.a),p.h+d*p.bank+rut(p,d)+h,-p.y+d*Math.sin(p.a)]
 const distances=railDistances(at)
 for(const side of [-1,1]){
  let last
  for(let i=0;i<road.length;i+=2){
   const [d,h]=beam(i,side)[1], point=at(road[i],side*d,h)
   const uv=[]
   for(let k=0;k<3;k++)railUV(uv,distances,side,i,k)
   assert.deepEqual(uv,[uv[0],0,uv[0],.175,uv[0],.255])
   if(last){
    const length=Math.hypot(...point.map((x,j)=>x-last.point[j]))
    assert.ok(Math.abs(2*(uv[0]-last.u)-length)<.0005)
   }
   last={point,u:uv[0]}
  }
 }
 assert.notEqual(distances[1][100],distances[-1][100])
})

test('All guard posts retain positions and equal UV scale on every face',async()=>{
 const {postUV}=await import('./verge.js')
 const {BoxGeometry}=await import('three')
 const g=new BoxGeometry(.18,.96,.18),{position:p,uv}=g.attributes
 const saved=p.array.slice()
 postUV(g.attributes)
 assert.deepEqual(p.array,saved)
 for(let i=0;i<p.count;i+=4)for(let j=i+1;j<i+4;j++){
  const span=Math.hypot(p.getX(j)-p.getX(i),p.getY(j)-p.getY(i),p.getZ(j)-p.getZ(i))
  assert.equal(2*Math.hypot(uv.getX(j)-uv.getX(i),uv.getY(j)-uv.getY(i)),span)
 }
 g.dispose()
})
