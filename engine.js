import clips from './calls.js'
import {notes,hazards,limits} from './stage.js'
const unit=x=>Math.max(0,Math.min(1,x))
const names={HP:'hairpin',2:'two',3:'three',4:'four',5:'five'}
export const survey=[...notes.map(n=>({s:n.start,name:(n.dir==='L'?'left ':'right ')+names[n.grade],turn:true})),...hazards.map(h=>({s:h.s,name:h.label.toLowerCase()}))].sort((a,b)=>a.s-b.s)
export function caller(list=survey){
 const spoken=new Set(),retried=new Set()
 let index=0,last=-1
 const poll=(s,u,now,free)=>{
   while(index<list.length&&list[index].s<=s)index++
   if(u<2||now<free)return
   while(index<list.length){
    const c=list[index],eta=(c.s-s)/u
    // Reserve a short speech slot before an otherwise suppressed crest.
    // If that slot has passed, the normal bend priority below still wins.
    const bend=list[index+1]
    const paired=c.name==='crest'&&bend?.turn&&bend.s-c.s<1.8*u
    if(eta>(c.turn?3.5:paired?4.1:2.7))return
    index++
    if(spoken.has(c)||eta<1.15)continue
    if(!c.turn&&list.slice(index,index+3).some(n=>n.turn&&(n.s-s)/u<3.8))continue
    spoken.add(c)
    last=index-1
    return c
   }
 }
 poll.interrupt=()=>{if(last>=0){spoken.delete(list[last]);index=last;last=-1}}
 poll.rejoin=(interrupted=false)=>{
   if(interrupted&&last>=0&&!retried.has(list[last])){
    retried.add(list[last])
    spoken.delete(list[last])
   }
   index=0;last=-1
 }
 return poll
}
export function signals(r,gas=0){
 const e=r.motor,v=Math.abs(r.u)
 let scrubPower=0,waterPower=0,grit=0,slip=0,bump=0,traction=0
 for(const w of r.wheels)if(w.hit&&w.load>0){
  const support=unit(w.load/3200)
  // Displaced water still makes noise with locked wheels. Use patch
  // translation and the solver's load-limited drag, independent of rpm.
  if(w.waterDrag>0)waterPower+=w.waterDrag*Math.abs(w.patchSpeed??r.u)
  if(w.gravel)grit+=support*.25
  traction+=Math.max(0,(w.fx||0)*Math.sign(r.u||1))
  const scrub=w.k==null?Math.max(Math.abs(r.v||0)/6,w.saturated?.65:0)*unit(v/5):Math.hypot(w.k,w.a||0)*3
  slip+=support*.25*unit(scrub)
  // Dissipative lateral work only. Combined-slip forces already account
  // for the longitudinal demand on each tyre. Fade on drained surfaces.
  if(w.film>0&&w.sideSpeed) scrubPower+=Math.max(0,-w.fy*w.sideSpeed)*unit(w.film/.6)
  bump=Math.max(bump,unit(((w.rate||0)-.7)/2.8))
 }
 const rpm=e?e.rpm:950+6000*unit(v/limits[r.gear])
 return {rpm,gear:e?.gear??r.gear,load:unit(e?Math.abs(e.drive||0)/720:gas*traction/6800),
   // Amplitude proxy, normalized near four tyres at 25 m/s in 2 mm.
   side:Math.sqrt(unit(scrubPower/30000)),water:Math.sqrt(unit(waterPower/13000)),speed:unit(v/32),slip,grit,bump,hit:unit((r.peakImpulse||0)/5500)}
}
function speech(c,name){
 const raw=atob(clips[name]),b=c.createBuffer(1,raw.length,16000),d=b.getChannelData(0)
 let peak=.01
 for(let i=0;i<raw.length;i++){
   const m=255-raw.charCodeAt(i)
   d[i]=(((132+8*(m&15))<<((m>>4)&7))-132)*(m&128?-1:1)/32768
   peak=Math.max(peak,Math.abs(d[i]))
 }
 for(let i=0;i<d.length;i++)d[i]*=.48/peak
 return b
}
// Persistent sources run on the audio clock. Only telemetry targets change.
export function mixer(c,destination=c.destination){
 const master=c.createGain(),bus=c.createGain(),cache=new Map()
 master.gain.value=0;master.connect(destination);bus.connect(master)
 const noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate),samples=noise.getChannelData(0)
 let seed=731
 for(let i=0;i<samples.length;i++)samples[i]=(seed=seed*16807%2147483647)/1073741824-1
 function layer(type,hz,q=.7){
  const n=type?c.createOscillator():c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain()
  if(type)n.type=type
  else {n.buffer=noise;n.loop=true}
  f.type=type?'lowpass':'bandpass';f.frequency.value=hz;f.Q.value=q
  n.connect(f).connect(g).connect(bus);g.gain.value=0;n.start()
  return (t,volume,pitch,pulse=false,fade=.024)=>{
   if(pulse&&!volume)return
   g.gain.setTargetAtTime(volume,t,pulse?.005:fade)
   if(pulse)g.gain.setTargetAtTime(0,t+.021,.038)
   if(pitch)(type?n.frequency:f.frequency).setTargetAtTime(pitch,t,.018)
  }
 }
 const exhaust=layer('sawtooth',480),intake=layer('triangle',1250),turbo=layer('sine',3600)
 const grit=layer(null,1700),rubber=layer(null,710,3),wash=layer(null,330)
 const knock=layer(null,110),clack=layer(null,830)
 let spray,spraying=false
 let voice,until=0,lastDetent=-1
 return {
  detent(t){
   if(t-lastDetent<.25)return
   lastDetent=t
   clack(t,.075,1340,true)
  },
  quiet(t){master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(0,t,.008)
   rubber(t,0,800,false,.004)
   if(spraying){spray(t,0,null,false,.004);spraying=false}
   if(voice)voice.stop(t+.03)
   voice=null;until=0},
  cancelCall(t){voice?.stop(t);voice=null;until=0},
  get free(){return until},
  play(t,x,inside,call){
   if(call){
    if(!cache.has(call))cache.set(call,speech(c,call))
    voice=c.createBufferSource();voice.buffer=cache.get(call);voice.connect(master);voice.start(t)
    until=t+voice.buffer.duration+.09
   }
   master.gain.setTargetAtTime(.82,t,.012)
   bus.gain.setTargetAtTime((inside===1?.62:1)*(t<until?.39:1),t,.02)
   const f=Math.max(24,x.rpm/30),on=x.rpm>440?1:0
   exhaust(t,on*(.082+.11*x.load),f)
   intake(t,on*(.023+.052*x.load),f*1.5)
   turbo(t,.014*x.load*unit((x.rpm-2300)/3100),650+8*f)
   grit(t,.12*x.grit*x.speed,950+1800*x.speed)
   const side=x.side||0
   rubber(t,(.15*x.slip+.045*side)*(1-.65*x.grit),580+420*x.speed+700*side)
   wash(t,.055*x.speed*x.speed)
   if(x.water>0){
    spray??=layer(null,3100,.85)
    spray(t,.14*x.water,2200+1550*x.speed)
    spraying=true
   }else if(spraying){spray(t,0);spraying=false}
   knock(t,.72*x.hit+.23*x.bump,95+60*x.bump,true)
   clack(t,x.shift?.23:0,830,true)
  }
 }
}
let ctx,mix,car,next,lastGear,muted=false,active=false,peaks
try{muted=localStorage.feuerRigidMute==='1'}catch{}
export function detent(){
 if(active&&!muted&&mix&&ctx.state==='running')mix.detent(ctx.currentTime)
}
export function isMuted(){return muted}
export function ignition(){
 active=true
 if(muted||!globalThis.AudioContext)return
 if(!ctx){ctx=new AudioContext();mix=mixer(ctx)}
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
function quiet(){
 if(!mix)return
 if(ctx.currentTime<mix.free-.09)next?.interrupt()
 mix.quiet(ctx.currentTime)
}
export function recover(){quiet();car=null;peaks=null}
export function wake(){if(active&&!muted&&ctx?.state==='suspended')ctx.resume().catch(()=>{})}
export function toggle(){
 muted=!muted
 try{localStorage.feuerRigidMute=muted?'1':'0'}catch{}
 if(muted)quiet()
 if(!muted&&active)ignition()
}
export function silence(){active=false;peaks=null;quiet()}
let backing=false
export function sample(r,gas,reverse=false){
 if(car!==r){car=r;next=caller();lastGear=null;peaks=null;backing=false}
 // Reconsider skipped notes after backing up, retaining calls already made.
 if(reverse&&!backing){
  next.rejoin(mix&&ctx.currentTime<mix.free-.09)
  mix?.cancelCall(ctx.currentTime)
 }
 backing=reverse
 if(!active||muted||!mix)return
 const x=signals(r,gas)
 x.shift=peaks?.shift||(lastGear!=null&&lastGear!==x.gear)
 lastGear=x.gear
 x.hit=Math.max(peaks?.hit||0,x.hit);x.bump=Math.max(peaks?.bump||0,x.bump)
 peaks=x
}
export function flush(inside){
 if(!peaks)return
 const x=peaks;peaks=null
 if(muted||!active||ctx.state!=='running')return
 const t=ctx.currentTime
 mix.play(t,x,inside,backing?undefined:next(car.s,car.u,t,mix.free)?.name)
}
