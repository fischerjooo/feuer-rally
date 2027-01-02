// Fail closed. Never navigate away from the player's current game automatically.
async function boot(){
  if(typeof WebAssembly==='undefined')throw Error('WebAssembly unavailable')
  // Normalize before importing stage, weather or renderer configuration.
  const query=new URLSearchParams(location.search)
  if(!location.search){
    try{
      const stage=localStorage.feuerStage
      if(['falke','sierra','kesselpass','saarijarvi'].includes(stage))history.replaceState(null,'','?stage='+stage+location.hash)
    }catch{}
  }
  if(query.has('benchmark')){
    const canonical=new URLSearchParams({stage:'falke',benchmark:'1',return:query.get('return')||''})
    if(location.search!=='?'+canonical)return location.replace('?'+canonical)
  }
  const {initial}=await import('rally:session')
  await initial.ready
  if(new URLSearchParams(location.search).has('benchmark'))await initial.benchmark()
  else await import('./app.js')
}
boot().catch(()=>{
 const panel=document.createElement('main')
 panel.style.cssText='position:fixed;inset:0;background:#10252c;color:white;display:grid;place-content:center;text-align:center;padding:20px;font:18px system-ui'
 const msg=document.createElement('p')
 msg.textContent='Could not start Feuer Rally. Check WebAssembly and WebGL 2 support.'
 const link=document.createElement('button')
 link.onclick=()=>location.reload()
 link.textContent='Retry'
 link.style.cssText='color:#10252c;padding:16px'
 panel.append(msg,link)
 document.body.replaceChildren(panel)
 link.focus()
})
