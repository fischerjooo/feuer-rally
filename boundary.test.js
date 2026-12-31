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
