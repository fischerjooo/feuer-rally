import {DodecahedronGeometry} from 'three'
export const stone=()=>new DodecahedronGeometry(.53)
export const lift=.21
export const railFace=2.88
export function hull(D,angle){
 const geometry=stone().rotateY(angle)
 const shape=D.convexHull(geometry.attributes.position.array)
 geometry.dispose()
 if(!shape)throw Error('Missing stone hull')
 return shape
}
