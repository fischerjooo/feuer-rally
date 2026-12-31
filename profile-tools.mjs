// Developer bundle only. Fail closed when a production hook moves.
export function replaceOne(source,needle,change){
 if(source.split(needle).length!==2)throw Error('Expected one profiling anchor: '+needle)
 return source.replace(needle,()=>change)
}
export function timer(gl,enabled){
 const ext=enabled&&gl.getExtension('EXT_disjoint_timer_query_webgl2')
 if(!ext)return {supported:false,begin(){},end(){},close(){}}
 const pending=[]
 let current
 function discard(){
  while(pending.length)gl.deleteQuery(pending.pop().q)
 }
 return {supported:true,begin(frame){
  if(gl.getParameter(ext.GPU_DISJOINT_EXT))discard()
  while(pending.length&&gl.getQueryParameter(pending[0].q,gl.QUERY_RESULT_AVAILABLE)){
   const {q,row}=pending.shift()
   row.gpu=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
   gl.deleteQuery(q)
  }
  if(pending.length>=8)return
  const q=gl.createQuery()
  if(!q)return
  current={q,row:frame}
  gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
 },end(){
  if(!current)return
  gl.endQuery(ext.TIME_ELAPSED_EXT)
  pending.push(current)
  current=null
 },close:discard}
}
export function summarize(rows){
 const series=k=>{
  const a=rows.map(r=>r[k]).filter(Number.isFinite).sort((a,b)=>a-b)
  const p=q=>+a[Math.ceil(q*a.length)-1].toFixed(3)
  return a.length?{n:a.length,median:p(.5),p95:p(.95),p99:p(.99),peak:p(1)}:null
 }
 const intervals=rows.map(r=>r.ms).filter(x=>x>0)
 return {fps:1000*intervals.length/intervals.reduce((a,b)=>a+b,0),over60:intervals.filter(x=>x>1000/60).length,over17:intervals.filter(x=>x>17).length,over25:intervals.filter(x=>x>25).length,over50:intervals.filter(x=>x>50).length,
 ...Object.fromEntries(['ms','physics','prepare','submit','gpu','calls','triangles','active','quads','heap','textures','geometries'].map(k=>[k,series(k)]))}
}
