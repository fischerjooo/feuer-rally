import {spec} from './motor.js'
import {models,carId,model,mass} from './catalogue.js'

// Reuse the controls and bindings shared with pause and results.
export function garage(root,focus,detail){
 const get=id=>document.getElementById(id)
 const deck=get('deck'),actions=get('actions'),eyebrow=get('eyebrow')
 const cars=Object.keys(models).map(id=>{
   const button=document.createElement('button')
   button.id='car-'+id
   button.textContent=models[id]
   button.setAttribute('aria-pressed',String(id===carId))
   button.onclick=()=>id===carId?focus(get('start')):detail.selectCar(id)
   get('Play').after(button)
   return button.id
 })
 const courses=['currentStage','stage','alternate','fourth']
 const stages=detail.stages.map((_,i)=>courses[(i-detail.index+4)%4])
 const rows=cars.map((id,i)=>[id,stages[i]||'weather'].filter(get))
 rows.push(['garageBack','setupCar'])
 const pages={
  home:['Play','start','settings','benchmark'],
  rally:['start',...rows.flat()],
  setup:['start','gear','abs','balance','rearDiff','garageBack'],
  settings:['mute','garageBack']
 }
 let page='home'
 const parents=new Map()
 for(const id of new Set(Object.values(pages).flat())){
   const node=get(id)
   const anchor=document.createComment(id)
   node.before(anchor);parents.set(node,anchor)
 }
 function restore(){
   for(const [node,a] of parents)a.after(node)
   delete root.dataset.screen
   deck.hidden=true
 }
 function show(next){
   restore()
   page=next
   root.dataset.screen=page
   deck.hidden=false
   eyebrow.textContent=({home:'Time trial',rally:detail.distance+'   /   '+(detail.index===1?'Gravel · Paved':'Tarmac · Gravel'),setup:'Vehicle',settings:'Preferences'})[page]
   get('headline').textContent=({home:'Feuer Rally',rally:detail.title,setup:'Setup',settings:'Settings'})[page]
   get('summary').textContent=({
     home:model+' · '+detail.title+'   /   '+detail.distance+detail.best,
     rally:model+' · '+mass+' kg · '+Math.max(...spec.curve.map(x=>x[1]))+' Nm',
     setup:model+" · "+detail.title+'   ·   '+detail.distance,
     settings:'Auto graphics   ·   60 FPS target'
   })[page]
   if(page==='home')get('headline').innerHTML='FEUER <em>RALLY</em>'
   get('manualKeys').hidden=page!=='settings'
   get('start').textContent=page==='home'?'Quick start':'Start stage   →'
   get('currentStage').onclick=()=>focus(get('start'))
   const buttons=pages[page].map(get)
   actions.replaceChildren(...buttons)
   if(page==='rally'){
     for(const [i,id] of stages.entries())get(id).textContent=detail.stages[i][1]
     for(const label of ['Car','Stage']){
       const node=document.createElement('span')
       node.textContent=label
       actions.insertBefore(node,get(cars[0]))
     }
   }
   root.scrollTop=0
   focus(buttons[0])
 }
 function back(){show(page==='setup'?'rally':'home')}
 function arrow(code){
   if(page!=='rally')return false
   const id=document.activeElement.id
   const i=rows.findIndex(row=>row.includes(id))
   const col=i<0?0:rows[i].indexOf(id)
   if(i<0&&id!=='start')return false
   const horizontal=code===14||code===15
   if(i<0&&code===12||i===rows.length-1&&code===13)return false
   let target
   if(horizontal){
     target=i<0?(code===14?'car-'+carId:'currentStage'):rows[i][code===14?0:1]||id
   }else{
     const step=code===12?-1:1
     let j=i+step
     while(rows[j]&&!rows[j][col])j+=step
     target=rows[j]?.[col]||'start'
   }
   focus(get(target))
   return true
 }
 for(const [id,target] of Object.entries({Play:'rally',setupCar:'setup',settings:'settings'}))
   get(id).onclick=()=>show(target)
 get('garageBack').onclick=back
 return {restore,show,back,arrow,buttons:()=>[...actions.querySelectorAll('button')],get page(){return page}}
}
