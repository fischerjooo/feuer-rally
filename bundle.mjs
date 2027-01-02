// The simulation and scenery have immutable module-level survey tables.
// Instantiate those tables per selection, while keeping Three, WASM and
// the document shell singletons. Compile at build time, including offline.
import {build as bundle} from 'esbuild'
export async function build({plugins=[],...options}){
 const runtime=await bundle({
   stdin:{resolveDir:process.cwd(),contents:`
    export * from './catalogue.js'
    export {scene} from './view.js'
    export {ready,primeContacts,prepareWorld} from './rigid.js'
    export {createCar} from './car.js'
    export {DriverLook} from './camera.js'
    export {requestGear} from './sequential.js'
    export {rain,minutes} from './weather.js'
    export {falke,lake,sierra,point,finish} from './stage.js'
    export {rearPacks} from './diff.js'
    export {spec} from './motor.js'
    export * from './engine.js'
    export const benchmark=()=>import('./benchmark.js')
   `},
   plugins,bundle:true,write:false,format:'iife',globalName:'session',
   define:{'globalThis.location':'selectionURL'},
   external:['three','@dimforge/rapier3d-compat']
 })
 return bundle({...options,plugins:[...plugins,{name:'rally-session',setup(b){
   b.onResolve({filter:/^rally:session$/},()=>({path:'session',namespace:'factory'}))
   b.onLoad({filter:/.*/,namespace:'factory'},()=>({resolveDir:process.cwd(),contents:`
    import * as THREE from "three"
    import * as geometry from "three/addons/utils/BufferGeometryUtils.js"
    import rapier from "@dimforge/rapier3d-compat"
    const ready=rapier.init()
    const shared={'three':THREE,'three/addons/utils/BufferGeometryUtils.js':geometry,
      '@dimforge/rapier3d-compat':{...rapier,init:()=>ready}}
    export function open(selectionURL){
      const require=name=>shared[name]
      ${runtime.outputFiles[0].text}
      return session
    }
    export const initial=open(new URL(location.href))
   `}))
 }}]})
}
