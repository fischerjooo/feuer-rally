import {spec} from './motor.js'
import {models,carId,model} from './catalogue.js'
// Move the existing controls so their state and input handlers survive navigation.
export function garage(root,focus,detail){
 const get=id=>document.getElementById(id)
 const deck=get('deck'),actions=get('actions'),eyebrow=get('eyebrow')
 const alternatives=Object.keys(models).filter(id=>id!==carId)
 for(const id of alternatives){
   const button=document.createElement('button')
   button.id='car-'+id;button.textContent=models[id]
   button.onclick=()=>detail.selectCar(id)
   get('choose').after(button)
 }
 const pages={
  home:['Play','start','settings','benchmark'],
  car:['choose',...alternatives.map(id=>'car-'+id),'garageBack'],
  stage:['continue','stage','alternate','fourth','weather','garageBack'],
  setup:['start','gear','abs','balance','rearDiff','garageBack'],
  settings:['mute','garageBack']
 }
 let page='home'
 const parents=new Map()
 for(const id of new Set(Object.values(pages).flat())){
   const node=get(id)
   if(!node)continue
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
   eyebrow.textContent=({home:'Time trial',car:'01   /   Car',stage:'02   /   Stage',setup:'03   /   Setup',settings:'Preferences'})[page]
   get('headline').textContent=({home:'Feuer Rally',car:model,stage:detail.title,setup:'Setup',settings:'Settings'})[page]
   get('summary').textContent=({
     home:model+' · '+detail.title+'   /   '+detail.distance+detail.best,
     car:({awd:'Hatch',compact:'Mid-engine compact',sedan:'Sport sedan',coupe:'Fastback',cross:'Competition sedan'})[carId]+' · '+({awd:1120,compact:1020,coupe:1220,sedan:1250,cross:1270})[carId]+' kg · '+Math.max(...spec.curve.map(x=>x[1]))+' Nm',
     stage:detail.country+'   ·   '+detail.distance+'   ·   '+detail.surface,
     setup:model+" · "+detail.title+'   ·   '+detail.distance,
     settings:'Auto graphics   ·   60 FPS target'
   })[page]
   if(page==='home')get('headline').innerHTML='FEUER <em>RALLY</em>'
   get('choose').textContent='Use '+model+'  →'
   get('manualKeys').hidden=page!=='settings'
   get('start').textContent=page==='home'?'Quick start':'Start stage   →'
   const buttons=pages[page].map(get).filter(Boolean)
   actions.replaceChildren(...buttons)
   root.scrollTop=0
   focus(buttons[0])
 }
 function back(){
   show(({car:'home',stage:'car',setup:'stage',settings:'home'})[page]||'home')
 }
 for(const [id,target] of Object.entries({Play:'car',choose:'stage',continue:'setup',settings:'settings'}))
   get(id).onclick=()=>show(target)
 get('garageBack').onclick=back
 return {restore,show,back,buttons:()=>[...actions.children],get page(){return page}}
}
