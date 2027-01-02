// Offline developer harness. Only this esbuild invocation inserts the probes.
import {build} from './bundle.mjs'
import {chromium} from 'playwright'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {replaceOne as sub,summarize} from './profile-tools.mjs'
const mode=process.argv[2]||'fixed',stills=process.argv.includes('--stills')
assert.ok(['fixed','auto','no-trails','no-submit'].includes(mode))
import {execFileSync} from 'node:child_process'
const revision=process.env.BUILD_SHA||execFileSync('git',['rev-parse','--verify','HEAD'],{encoding:'utf8'}).trim()
const version=JSON.parse(read('package.json')).version
const out='reports/profile-'+version+'-'+mode

const src=path=>read(path,'utf8')
const id=createHash('sha256').update(src('replay.js')).digest('hex')
function instrument(path){
 let s=src(path)
 if(path.endsWith('resolution.js')&&mode!=='auto'){
  s=sub(s,'return {observe,idle,small,top,floor,capacity:', 'return {observe:()=>steps[2],idle,small,top,floor,capacity:')
 }
 if(path.endsWith('particles.js')){
  s=sub(s,'mesh.visible=used>0;',`if(window.frame)window.frame.quads=used/4;mesh.visible=${mode==='no-trails'?'false':'used>0'};`)
 }
 if(path.endsWith('view.js')){
  s="import {timer} from './profile-tools.mjs'\n"+s
  s=sub(s,'const world = new T.Scene(),',`const probe=window.probe=timer(renderer.getContext(),${!stills&&mode!=='no-submit'});const world = new T.Scene(),`)
  s=sub(s,'renderer.render(world, cam);',`
   const frame=window.frame
   if(frame){frame.prepare=performance.now()-frame.started;probe.begin(frame)}
   const mark=performance.now()
   ${mode==='no-submit'?'renderer.info.reset()':'renderer.render(world,cam)'}
   if(frame){
    frame.submit=performance.now()-mark;probe.end()
    Object.assign(frame,{width:canvas.width,height:canvas.height,level:budget.level,scale:budget.scale,detail:budget.detail,particles:budget.particles,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,...renderer.info.memory})
    let active=0
    for(const p of r.effects.pool)if(p.life)active++
    frame.active=active
   }`)
 }
 if(path.endsWith('benchmark.js')){
  s=sub(s,'draw(car, Math.floor(Math.min(59999, elapsed)',`
   const started=performance.now()
   window.frame={ms:dt||null,elapsed,tick,physics:started-start,started}
   draw(car, Math.floor(Math.min(59999, elapsed)`)
  s=sub(s,'finished = tick === end;',`
   const row=window.frame
   delete row.started
   if(rows.length%15===0)row.heap=performance.memory?.usedJSHeapSize??null
   if(${stills})window.profileTick=tick;rows.push(row)
   window.frame=null
   finished=tick===end
   if(finished){window.probe.close();window.result={rows,endpoint:[car.s,car.d,car.u],gpuAvailable:window.probe.supported}}`)
  s='const rows=[];\n'+s
  if(stills)s=s.replaceAll('requestAnimationFrame(loop);','window.next=loop;')
 }
 return s
}
const code=(await build({entryPoints:['boot.js'],bundle:true,minify:true,write:false,plugins:[{name:'profile',setup(b){
 b.onLoad({filter:/\/(benchmark|particles|resolution|view)\.js$/},a=>({contents:instrument(a.path)}))
}}]})).outputFiles[0].text
const html=sub(src('index.html'),src('index.html').match(/<script type=module.*?<\/script>/)[0],'<script>'+code+'</script>')
if(process.argv.includes('--check'))process.exit(0)
mkdirSync(out,{recursive:true})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 let reference
 for(let i=0;i<(stills?1:3);i++){
 const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true,deviceScaleFactor:2})
 p.on('pageerror',e=>console.error(e.message))
 await p.route('https://profile.test/**',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('https://profile.test/?stage=falke&benchmark=1&return=')
 if(stills){
  await p.waitForFunction(()=>!!window.next)
  for(let n=0;n<12;n++){
   const url=await p.evaluate(n=>{
    if(!n)for(let i=0;i<=40;i++)next(i*100)
    for(let i=n?50*n-24:0;i<=50*n+25;i++)next(4100+i*100)
    if(window.profileTick!==600*n+300)throw Error('Capture missed its tick')
    return document.querySelector('canvas').toDataURL()
   },n)
   write(out+'/tick-'+(600*n+300)+'.png',Buffer.from(url.split(',')[1],'base64'))
  }
 }else{
  await p.waitForFunction(()=>window.result||document.querySelector('#heading')?.innerText.includes('interrupted'),null,{timeout:125000})
  const data=await p.evaluate(()=>window.result)
  assert.ok(data,'invalidated replay')
  const {rows,endpoint}=data
  assert.equal(rows.at(-1).tick,7200)
  if(mode!=='auto')assert.ok(rows.every(r=>r.width===607&&r.height===280&&r.level===2&&r.detail===96&&r.particles===.55&&r.scale===.72))
  if(reference)assert.deepEqual(endpoint,reference)
  reference=endpoint
  const summary=summarize(rows)
  write(out+'/trial-'+i+'.json',JSON.stringify({mode,version,revision,id,viewport:[844,390],dpr:2,chromium:b.version(),summary,...data}))
  console.log(i,JSON.stringify(summary))
 }
 await p.close()
 }
}finally{await b.close()}
