import {garage} from './garage.js'
import {previews} from './preview.js'
import {initial,open} from 'rally:session'
let {carId,model,requestGear,falke,lake,sierra,point,finish,rearPacks,createCar,primeContacts,
  rain,minutes,detent,wake,recover,silence,ignition,sample,flush,toggle,isMuted}=initial
const {DriverLook}=initial
const shared={}
const $=s=>document.querySelector(s)
let draw=initial.scene($("canvas"),true,shared)
import {escapeHint} from './escape66.js'
import {share} from './brake.js'
import {budget} from './clock.js'
import {bestTime,finishTime} from './records.js'
import { version } from "./package.json";
import { updates } from "./update.js";
import { poll, resetPad, forgetPad } from "./pad.js";
let absOption=location.hash==="#return-abs", graphicsLost=false;
if(absOption)history.replaceState(null,"",location.href.split("#")[0]);
// Each committed selection owns a single immutable course and collision world.
let menuRun, r;
function prepareReset(run) {
  if (run.power) run.initialWorld ??= run.sim.world.takeSnapshot();
}
function makeStage() {
  if (menuRun) {
    const fresh = menuRun;
    menuRun = null;
    return fresh;
  }
  if (r?.initialWorld) {
    try { return r.restart(); }
    catch (error) { console.warn("Snapshot unavailable, rebuilding course", error); }
  }
  return createCar(absOption)
}
r=makeStage();
let keys = {},
  mode = "ready",
  inside = 0,
  manual = false,
  count = 360,
  last = 0, rendered = 0,
  acc = 0,
  stalled = 0,
  message = "",
  ttl = 0,
  best = 0;
let updating = false, pendingStart=false, failed=false;
const refreshUpdate = updates(() => graphicsLost, (busy) => {
  updating = busy;
  // Stop immediately without advancing a partial run over the finish line.
  if (busy && mode === "play") {
    mode = "paused";
    menu();
  }
  $("#menu").inert = busy;
});
for (const label of document.querySelectorAll(".version"))
  label.textContent = "v" + version;
const full = $("#fullscreen");
function syncFull() {
  full.hidden = !document.fullscreenEnabled;
  const on = !!document.fullscreenElement;
  full.title = on ? "Exit fullscreen" : "Enter fullscreen";
  full.setAttribute("aria-label", full.title);
  full.setAttribute("aria-pressed", String(on));
  full.textContent = on ? "↙" : "⛶";
}
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    full.title = "Fullscreen unavailable";
  }
};
document.addEventListener("fullscreenchange", syncFull);
syncFull();
const stages = [
  ["kesselpass", "Kesselpass", "AUSTRIA", "kesselpass", "Tarmac → Gravel → Tarmac"],
  [
    "saarijarvi",
    "Saarijärvi",
    "FINLAND",
    "saarijarvi",
    "Gravel → Paved causeway → Gravel",
  ],
  [
    "sierra",
    "Sierra Roja",
    "SPAIN",
    "sierra",
    "Tarmac → Red gravel → Tarmac",
  ],
];
stages.push(["falke","Falkengrat","AUSTRIA","falke14","Valley asphalt → Quarry gravel → Summit → Descent"])
let index = falke ? 3 : sierra ? 2 : lake ? 1 : 0;
let [, title, country, keyName, surface] = stages[index];
let record = "fr-rigid-v1-" + (carId==="awd"?"":carId+"-") + keyName + (falke&&rain?'_wet_'+minutes:'');
let name = title.toUpperCase();
document.title = "Feuer Rally • " + title;
$("#brand").textContent = "SS 0" + (index + 1) + " / 04 · EXPERIMENTAL · " + country + (falke&&rain?' · WET':'');
const stage = $("#stage");
const choices = [stage, $("#alternate"), $("#fourth")];
let armed, previousBest, saved;
function showStages() {
  choices.forEach((button, i) => {
    const [route, other] = stages[(index + i + 1) % stages.length];
    button.removeAttribute("aria-pressed")
    button.textContent = (armed === button ? "Quit → " : "→ ") + other;
    button.onclick = () => {
      if (mode === "play") return;
      if(mode==="ready")return selectStage((index+i+1)%4)
      if (mode === "paused" && armed !== button) {
        armed = button;
        showStages();
        return;
      }
      const url = new URL(location.href);
      url.searchParams.set("stage", route);
      url.searchParams.delete("weather");
      url.searchParams.delete("drying");
      if(mode==="ready"&&screens.page==="rally")url.hash=absOption?"stages-abs":"stages"
      try{localStorage.feuerStage=route}catch{}
      location.replace(url);
    };
  });
}
try {
  best = bestTime(localStorage,record);
} catch {}
const time = (t) =>
  Math.floor(Math.round(t * 100) / 6000) +
  ":" +
  ((Math.round(t * 100) % 6000) / 100).toFixed(2).padStart(5, "0");
const look=new DriverLook(), reducedLook=matchMedia("(prefers-reduced-motion: reduce)")
let pad = {},
  padChoice;
// A replacement can occupy the same browser slot between animation frames.
for (const event of ["gamepadconnected", "gamepaddisconnected", "focus"]) {
  window.addEventListener(event, () => {
    forgetPad();
    pad = {};
    controller();
  });
}
let shift=0
try { manual=localStorage.feuerRigidSequential==='1' } catch {}
function gearMode(){
  const button=$("#gear")
  button.setAttribute("aria-pressed",String(manual))
  button.textContent=manual?(pad?.connected?"Manual · LB / RB":matchMedia("(pointer:coarse)").matches?"Manual ±":"Manual · Q / E"):"Auto gears"
  $("#paddles").hidden=!manual
}
const shiftStatus=$("#shiftStatus")
let shiftTimer
function feedback(reason=""){
  clearTimeout(shiftTimer)
  shiftStatus.textContent=reason
  if(!reason)return
  if(reason!=="Shifting")detent()
  shiftTimer=setTimeout(()=>feedback(),reason==="Shifting"?350:900)
}
function selectGear(delta){
  if(mode!=="play"||!manual)return
  if(count)return
  if(r.motor.reverse)return feedback("Reverse")
  if(shift||r.motor.cut)return feedback("Shifting")
  shift=delta
}
const touches=new Map(), fingers=new Set()
function clear() {
  look.clear()
  feedback()
  shift=0
  touches.clear()
  fingers.clear()
  padChoice = undefined;
  resetPad();
  keys = {};
  document.querySelectorAll(".down").forEach((b) => b.classList.remove("down"));
}
function moveMenu(delta){
 const options=[...screens.buttons(),full,$("#update")].filter(b=>!b.hidden&&!b.disabled)
 const from=options.indexOf(document.activeElement)
 padChoice=options[(Math.max(0,from)+delta+options.length)%options.length]
 padChoice.focus()
}
function controller() {
  if (updating) return;
  pad = poll(false, mode === "play");
  if (
    pad.changed ||
    document.body.hasAttribute("data-controller") !== pad.connected
  ) {
    clear();
    if(pad.connected)pad=poll(false, mode === "play");
    document.body.toggleAttribute("data-controller", pad.connected);
    gearMode()
  }
  if (document.hidden || !document.hasFocus()) return;
  const a = pad.action;
  if(mode==="ready"&&pad.connected){
    if(a===undefined||a===null)return
    if(!padChoice||padChoice.hidden){
      padChoice=screens.buttons()[0];padChoice.focus()
    }
    if(a>=12&&a<=15){if(!screens.arrow(a))moveMenu(a===12||a===14?-1:1)}
    else if(a===1)screens.back()
    else if(a===9)$("#start").click()
    else if(a===3)selectStage((detail.index+1)%4)
    else if(a===2&&screens.page==="setup")$("#gear").click()
    else if(a===0&&document.activeElement===padChoice)padChoice.click()
    return
  }
  if (mode !== "play" && pad.connected && (!padChoice || padChoice.hidden)) {
    padChoice = $("#start");
    padChoice.focus();
  }
  if (mode === "play" && !pad.stick && a === 12 && !$("#update").hidden)
    return $("#update").click();
  if (mode !== "play") {
    if (a >= 12 && a <= 15) {
      const options = [
        $("#start"),
        ...choices, $("#recover"),
        $("#gear"),
        ...document.querySelectorAll("#abs,#balance,#rearDiff,#weather,#mute,#benchmark"),
        $("#restart"),$("#home"),
        full,
        $("#update"),
      ].filter((b) => !b.hidden && !b.disabled);
      const from = Math.max(0, options.indexOf(padChoice));
      padChoice =
        options[
          (from + (a === 12 || a === 14 ? -1 : 1) + options.length) %
            options.length
        ];
      padChoice.focus();
    } else if (a === 1) {
      if (armed) {
        armed = false;
        showStages();
      } else if (mode === "paused") start(false);
      else {
        if (mode === "finish") {
          location.reload();return
        }
        padChoice = $("#start");
        padChoice.focus();
      }
    } else if (a === 0 && padChoice) {
      if (document.activeElement === padChoice && !padChoice.hidden)
        padChoice.click();
      else padChoice = undefined;
    } else if (a === 0 || a === 9) $("#start").click();
    else if (a === 8 && mode === "paused") $("#restart").click();
    else if (a === 3) stage.click();
    else if (a === 2) $("#gear").click();
  } else if (a === 9) pause();
  else if (a === 3) $("#view").click();
  else if (a === 2) requestRecovery();
  else if (manual && (a === 4 || a === 5))
    selectGear(a===4?-1:1);
}
function menuInfo(){
  if(graphicsLost){
    $("#info").textContent="Graphics interrupted · Waiting for display"
    return
  }
  $("#info").innerHTML =
    (mode === "finish"
      ? name +
        " · "+model+" · FINISH　" +
        time(r.times[2]) + (r.penalty ? " · includes +" + r.penalty + " s" : "") +
        "<br>Splits　" + r.times.slice(0,2).map(time).join("　") +
        (saved===null ? "" : !saved ? "<br>Record unavailable" : best===r.times[2] && best!==previousBest ? "<br><strong>Personal best" + (previousBest ? " · −"+time(previousBest-best) : "") + "</strong>" : "<br>Best　"+time(best))
      : name +
        "　 /　" +
        (finish / 1000).toFixed(2) +
        " KM<br>" +
        surface +
        '<br><span id="recoveryStatus" role="status">HP = hairpin · 2 tight → 5 fast</span>') +
    (mode!=="finish" && best ? "<br>Best　" + time(best) : "");
}
let confirmExit=false
$("#home").onclick=()=>{
 if(mode==="paused"&&!confirmExit){confirmExit=true;$("#home").textContent="Quit stage?";return}
 location.reload()
}
function menu() {
  screens.restore()
  confirmExit=false
  $("#home").textContent="Main menu"
  $("#home").hidden=mode==="ready"
  $("#benchmark").hidden=mode!=="ready"
  $("#rearDiff").hidden=$("#balance").hidden=mode==="paused"
  $("#weather").hidden=!falke||mode==="paused"
  refreshUpdate();
  armed = false;
  showStages();
  clear();
  silence();
  menuInfo();
  $("#start").textContent =
    mode === "paused"
      ? "Resume →"
      : mode === "finish"
        ? "Race again →"
        : "Start stage →";
  $("#recover").hidden=mode!=="paused"||count>0
  $("#restart").hidden = mode !== "paused";
  $("#menu").hidden = false;
  $("#hud").hidden = true;
  document.body.className = "";
  $("#menu").inert=false;
  if(mode==="ready"){
    const selecting=["#stages","#stages-abs"].includes(location.hash)
    if(location.hash==="#stages-abs"&&!absOption)$("#abs").click()
    const choosing=["#cars","#cars-abs"].includes(location.hash)
    if(location.hash==="#cars-abs"&&!absOption)$("#abs").click()
    screens.show(choosing||selecting?"rally":"home")
    if(selecting||choosing)history.replaceState(null,"",location.href.split("#")[0])
  }else $("#start").focus()
}
function start(fresh) {
  if (graphicsLost || updating || $("#start").disabled) return;
  if(mode==="ready"&&(swaps.busy||failed)){
    if(failed)swaps.select(desired)
    pendingStart=true
    detail.status='Starting…'
    screens.refresh()
    return
  }
  try {
    ignition();
  } catch {}
  // Neutral latch prevents menu input leaking into the first physics tick.
  clear();
  pad = {};
  if (fresh) {
    const previousRun = menuRun ? null : r;
    r = makeStage();
    r.rearPack = rearPacks[rearSetting];
    r.brakeShare = brakeSplits[balance];
    previousRun?.dispose();
    draw.cleanBody()
    prepareReset(r); // Immediate Start can beat the deferred menu task.
    blocked=escapeCue(null); backing=false;
    count = 360;
    ttl = 0;
  }
  endFade()
  mode = "play";
  refreshUpdate();
  last = rendered = performance.now();
  if(fresh){acc=0;stalled=0}
  $("#menu").hidden = true;
  $("#hud").hidden = false;
  document.body.className = "play";
  render(0);
}
function pause(event) {
  advance(event?.timeStamp??performance.now())
  if (mode === "play") {
    mode = "paused";
    menu();
  }
}
function say(t) {
  message = t;
  ttl = 2;
}
$("#start").onclick = () => start(mode !== "paused");
$("#restart").onclick = () => start(true);
$("#pause").onclick = pause;
$("#view").onclick = () => {
  look.clear()
  inside = (inside + 1) % 3;
  $("#view").textContent = ["CAM", "Driver", "Hood"][inside];
  $("#view").setAttribute(
    "aria-label",
    "Switch camera · " + (inside ? $("#view").textContent : "Chase"),
  );
};
function requestRecovery(){
  if(mode!=="play"||count>0)return
  pause()
  if(mode!=="paused")return
  padChoice=$("#recover")
  padChoice.focus()
}
$("#recover").onclick = () => {
  if (!graphicsLost && mode === "paused" && count <= 0) {
    clear();
    pad = {};
    if (!r.recover()) {
      $("#recoveryStatus").textContent = "No clear spot · No penalty"
      $("#recover").focus()
      return
    }
    draw.resetCamera()
    recover()
    blocked=escapeCue(null); backing=false;
    say("Recovered +5 s");
    start(false)
  }
};
$("#gear").onclick = () => {
  manual = !manual;
  try { localStorage.feuerRigidSequential=manual?'1':'0' } catch {}
  gearMode()
};
gearMode()
for(const button of document.querySelectorAll("#paddles button")){
  function engage(e){
    if(mode!=="play"||pad.connected)return
    advance(e.timeStamp)
    selectGear(Number(button.value))
  }
  // A secondary touch often produces no click. Keep keyboard and AT activation.
  button.onpointerdown=e=>{if(e.button===0)engage(e)}
  button.onclick=e=>{if(e.detail===0)engage(e)}
}
window.onblur = pause;
window.addEventListener('pointerdown',()=>wake())
window.addEventListener('keydown',()=>wake())
document.onvisibilitychange = (event) => {
  draw.idle()
  if (document.hidden){cancelStart();pause(event)}
  else {if(mode==="ready")screens.refresh();controller()}
};
const mute=$("#mute")
function audioLabel(){
 mute.textContent=isMuted()?"Sound off":"Sound on"
 mute.setAttribute("aria-pressed",String(!isMuted()))
}
mute.onclick=()=>{toggle();audioLabel()}
audioLabel()
window.onkeydown = (e) => {
  if (updating) return;
  if(e.code==="KeyM"&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey)mute.click()
  if (
    e.code === "KeyF" &&
    !full.hidden &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey
  )
    full.click();
  if (
    e.code === "KeyU" &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    !e.repeat &&
    !$("#update").hidden
  )
    $("#update").click();
  if(mode==="ready"&&!e.repeat){
    if(e.code==="Escape"){e.preventDefault();screens.back();return}
    if(["ArrowDown","ArrowUp","ArrowLeft","ArrowRight"].includes(e.code)){
      e.preventDefault();if(!screens.arrow(12+["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].indexOf(e.code)))moveMenu(["ArrowUp","ArrowLeft"].includes(e.code)?-1:1);return
    }
  }
  if (mode !== "play" && e.code === "KeyT" && !e.repeat)
    mode==="ready"?selectStage((detail.index+1+Number(e.shiftKey))%4):choices[+e.shiftKey].click();
  if(mode==="paused"&&e.code==="Escape"&&!e.repeat)return start(false)
  if (mode !== "play") return;
  if (e.code === "Tab" || e.code === "Enter") return;
  e.preventDefault();
  advance(e.timeStamp)
  if(mode!=="play")return
  if (e.repeat && !keys[e.code]) return;
  keys[e.code] = true;
  if (e.repeat) return;
  if (e.code === "Escape") pause();
  if (e.code === "KeyC") $("#view").click();
  if (e.code === "KeyR") requestRecovery();
  if(e.code==="KeyE"||e.code==="KeyQ")selectGear(e.code==="KeyE"?1:-1)
};
window.onkeyup = e=>{
  if(keys[e.code])advance(e.timeStamp)
  delete keys[e.code]
}
function held(code){
  if(keys[code])return true
  for(const button of touches.values())if(button.dataset.key===code)return true
  return false
}
function dropPointer(id){
  const button=touches.get(id)
  if(!button)return
  touches.delete(id)
  fingers.delete(id)
  for(const heldButton of touches.values())if(heldButton===button)return
  button.classList.remove("down")
}
for(const button of document.querySelectorAll("[data-key]")){
  button.onpointerdown=e=>{
    if(mode!=="play"||pad.connected||e.button!==0)return
    advance(e.timeStamp)
    if(mode!=="play")return
    dropPointer(e.pointerId)
    try{button.setPointerCapture(e.pointerId)}catch{} // Capture is optional.
    touches.set(e.pointerId,button)
    if(e.pointerType==="touch")fingers.add(e.pointerId)
    button.classList.add("down")
  }
}
// A release can be retargeted off the button when capture is unavailable.
function endPointer(e){
  if(!touches.has(e.pointerId))return
  advance(e.timeStamp)
  dropPointer(e.pointerId)
}
for(const type of ["pointerup","pointercancel","lostpointercapture"])
  window.addEventListener(type,endPointer,true)

// WebKit may end a touch without delivering the matching pointer release.
// Touch identifiers and pointer IDs are unrelated. Touch targets stay fixed
// during a drag, so release only controls with no remaining finger on them.
function reconcileFingers(e){
  if(!fingers.size)return
  for(const id of fingers){
    const button=touches.get(id)
    let active=false
    for(let i=0;i<e.touches.length;i++){
      if(button.contains(e.touches[i].target)){active=true;break}
    }
    if(!active){
      advance(e.timeStamp)
      dropPointer(id)
    }
  }
}
for(const type of ["touchstart","touchend","touchcancel"])
  window.addEventListener(type,reconcileFingers,{capture:true,passive:true})
function interruptPointers(e){
  if(!touches.size)return
  advance(e.timeStamp)
  for(const id of touches.keys())dropPointer(id)
}
window.addEventListener("pagehide",pause)
window.addEventListener("orientationchange",interruptPointers)
screen.orientation?.addEventListener?.("change",interruptPointers)
document.addEventListener("fullscreenchange",interruptPointers)
document.addEventListener("webkitfullscreenchange",interruptPointers)
const msg=$("#msg")
let backing=false,blocked=false
// Read-only race instrumentation for qualification without a second display.
Object.defineProperty($("canvas"),"race",{get:()=>({
  carId,steer:r.steer,mass:r.sim.body.mass(),span:r.wheels[0].forward-r.wheels[1].forward,
  elapsed:r.time+r.penalty+stalled,metres:Math.floor(r.s),
  gear:r.motor?.reverse?"R":String(r.gear),speed:Math.round(Math.abs(r.u)*3.6),inside
})})
const escapeCue=escapeHint()
function label(node, value) {
  if (node.textContent !== value) node.textContent = value;
}
function render(dt,timestamp) {
  const brake = +!!(held("ArrowDown") || held("KeyS")) || pad.brake || 0;
  const p = point(r.s)
  r.manual=manual
  if(inside===1 && mode==="play") look.update(pad,dt,reducedLook.matches)
  draw(r, inside, dt, brake, count > 0,timestamp,look);
  label(
    msg,
    String(
      count > 0
        ? Math.ceil(count / 120)
        : r.returned>0 ? "Back on road +5 s"
        : r.retry>0 ? "No clear recovery spot"
        : r.stuck>.75 ? "Recovery in "+Math.max(1,Math.ceil(3-r.stuck))+" s · +5 s"
        : r.hit
          ? r.damage
            ? "Impact +2 s · Power −" + Math.round(25 * r.damage) + "%"
            : "Impact +2 s"
          : ttl > 0
            ? message
            : blocked ? "Gas off · Hold brake to reverse"
            : Math.abs(r.d) > p.width
              ? "Loose shoulder"
              : (r.s < 24 ? p.gravel : p.gravel !== point(r.s - 24).gravel)
                ? p.gravel
                  ? "Gravel"
                  : "Tarmac"
                : "",
    ),
  );
}
// Integrate the previous input up to its change, even between paints.
function advance(now){
  if(mode!=="play"||now<=last)return
  now=Math.min(now,performance.now())
  if(now<=last)return
  const {step:dt,excess}=budget((now-last)/1000)

  last=now
  acc += dt;
  const input = {
    gas: +!!(held("ArrowUp") || held("KeyW")) || pad.gas || 0,
    brake: +!!(held("ArrowDown") || held("KeyS")) || pad.brake || 0,
    turn:
      !!(held("ArrowRight") || held("KeyD")) - !!(held("ArrowLeft") || held("KeyA")) ||
      pad.turn ||
      0,
    slide: +!!(held("Space") || pad.slide),
    manual,
  };
  while (acc + 1e-12 >= 1 / 120) {
    acc -= 1 / 120;
    ttl -= 1 / 120;
    if (count > 0) {
      count--;
      continue;
    }
    const asked=manual&&shift&&requestGear(r,shift)
    const requested=r.gear
    const len = r.times.length;
    r.step(1 / 120, input);
    if(shift){
      // Only the transmission can confirm that the requested ratio engaged.
      feedback(r.motor.reverse?"Reverse":!asked?"Gear limit":r.motor.gear!==requested?"Overrev risk":"")
      shift=0
    }
    blocked=escapeCue(r,input,1/120)
    draw.observe(r,1/120,blocked)
    backing=draw.backing()
    sample(r,input.gas,backing)
    for(let i=len;i<r.times.length;i++)r.times[i]+=stalled
    if (r.times.length === 3) {
      mode = "finish";
      forgetPad() // Relatch the finish-frame input before any menu dispatch.
      const completed=r
      saved=null
      menu()
      finishTime(record,completed.times[2]).then(result=>{
        best=result.best
        if(r===completed){previousBest=result.previous;saved=true}
      },()=>{if(r===completed)saved=false}).then(()=>{
        if(r===completed&&mode!=="play")menuInfo()
      })
      break;
    }
  }
  if(mode==="play"){
    if(count<=0)stalled+=excess
    flush(inside)
  }
}
function pump(){
  if(document.hidden)return
  advance(performance.now())
  controller()
}
// Keep physics and pad edges responsive when the browser throttles WebGL.
setInterval(()=>{if(mode==="play"||pad.connected)pump()},8)
// One foreground loop and the same car, renderer and budget as driving.
// First present the parked car, then sample unloaded callbacks separately.
let orbit=0,previewLast,idles=0,leaving=false
function restartPreview(){previewLast=undefined;idles=0;draw.idle()}
addEventListener("resize",restartPreview)
document.addEventListener("visibilitychange",restartPreview)
function loop(timestamp){
  requestAnimationFrame(loop)
  pump()
  if(mode==="ready"&&!leaving&&!updating&&!graphicsLost&&!document.hidden){
    if(swaps.busy){previewLast=undefined;return}
    if(idles++<32){draw.idle(timestamp);return}
    const dt=previewLast===undefined?0:(timestamp-previewLast)/1000
    previewLast=timestamp
    if(!reducedLook.matches)orbit+=Math.min(.08,dt)
    draw(r,0,dt,false,false,timestamp,look,orbit)
    return
  }
  if(mode!=="play"){if(!document.hidden)draw.idle(timestamp);return}
  const now=performance.now()
  render(Math.min(.5,(now-rendered)/1000),timestamp)
  rendered=now
}
{
 const weather=document.createElement('button')
 weather.hidden=!falke
 weather.id="weather"
 weather.textContent=rain?"Wet ⇄":"Dry ⇄"
 $('#gear').after(weather)
 weather.onclick=()=>{
   if(mode==='ready')return choose({...desired,wet:!desired.wet,drying:0})
   if(mode!=='play'&&mode!=='paused'){
     const url=new URL(location.href)
     url.searchParams.delete('drying')
     if(rain)url.searchParams.delete('weather')
     else url.searchParams.set('weather','wet')
     if(mode==="ready")url.hash=absOption?"stages-abs":"stages"
     location.replace(url)
   }
 }
}
const rearSettings=Object.keys(rearPacks)
let rearSetting="Stock"
try{
  const saved=localStorage.feuerRearDiff
  if(rearSettings.includes(saved))rearSetting=saved
}catch{}
const rearButton=$("#rearDiff")
function showDiff(){
  rearButton.textContent="Rear diff · "+rearSetting
}
rearButton.onclick=()=>{
  if(mode!=="ready"&&mode!=="finish")return
  rearSetting=rearSettings[(rearSettings.indexOf(rearSetting)+1)%rearSettings.length]
  try{localStorage.feuerRearDiff=rearSetting}catch{}
  showDiff()
}
showDiff()
// Only change the split at the start of a fresh timed run.
const brakeSplits=[share,.70,.78]
let balance=0
try {
  const saved=Number(localStorage.feuerFrontShare)
  if(brakeSplits.includes(saved))balance=brakeSplits.indexOf(saved)
} catch {}
function showBalance(){
  const front=Math.round(brakeSplits[balance]*1000)/10
  const rear=Math.round((1-brakeSplits[balance])*1000)/10
  $("#balance").textContent="Brakes · "+front+"% front / "+rear+"% rear"
}
$("#balance").onclick=()=>{
  if(mode!=="ready"&&mode!=="finish")return
  balance=(balance+1)%brakeSplits.length
  try {localStorage.feuerFrontShare=String(brakeSplits[balance])} catch {}
  showBalance()
}
showBalance()
if(r.discs){const button=document.createElement("button");button.id="abs";$("#gear").after(button);button.after($("#balance"),$("#rearDiff"));const refresh=()=>{button.textContent=absOption?"ABS on":"ABS off";button.setAttribute("aria-pressed",String(absOption))};button.onclick=()=>{r.absEnabled=absOption=!absOption;refresh()};refresh()}
// Context loss can leave timers and the gamepad pump running behind a blank canvas.
// Freeze the run and require an explicit start after Three has rebuilt the scene.
$("canvas").addEventListener("webglcontextlost", event=>{
  event.preventDefault()
  graphicsLost=true
  if(swaps.busy)rollback()
  pause(event)
  clear()
  pad={}
  for(const id of ["#start","#restart","#recover"])$(id).disabled=true
  if(mode==="ready")$("#summary").textContent="Graphics interrupted · Waiting for display"
  $("#info").setAttribute("role","status")
  menuInfo()
})
$("canvas").addEventListener("webglcontextrestored", ()=>{
  if(!graphicsLost)return
  restartPreview()
  refreshBackdrop()
  graphicsLost=false
  clear()
  for(const id of ["#start","#restart","#recover"])$(id).disabled=false
  refreshUpdate()
  menuInfo()
  if(mode==="ready")screens.show(screens.page)
  else if(!$("#start").disabled)$("#start").focus()
})
// A canvas resize clears the presented frame even while the driving loop is paused.
function refreshBackdrop(){
  if(mode==="ready")draw(r,0,0,false,false,undefined,look,orbit)
  else render(0)
}
addEventListener("resize",()=>{if(!graphicsLost&&mode!=="play")refreshBackdrop()});
let active={id:carId,index,wet:rain,drying:minutes}
let desired=active
function cancelStart(){
 if(!pendingStart)return
 pendingStart=false
 detail.status="Start when ready…"
}
const detail={cancelStart,models:initial.models,carId,model,mass:initial.mass,spec:initial.spec,stages,index,
  title:title+(rain?" · Wet":""),distance:(finish/1000).toFixed(2)+" km",
  best:best?"   ·   Best "+time(best):"",selectCar,selectStage}
const screens=garage($("#menu"),button=>{padChoice=button;button.focus({preventScroll:true});button.scrollIntoView({block:"nearest"})},detail)
function selectCar(id){
 if(mode==="ready"&&id!==desired.id)choose({...desired,id})
}
function selectStage(i){
 if(mode==="ready"&&i!==desired.index)choose({...desired,index:i,wet:false,drying:0})
}
function selectionURL(choice){
 const url=new URL(location.href)
 url.searchParams.set("car",choice.id)
 url.searchParams.set("stage",stages[choice.index][0])
 if(choice.wet)url.searchParams.set("weather","wet")
 else url.searchParams.delete("weather")
 if(!choice.drying)url.searchParams.delete("drying")
 return url
}
function describe(choice,status){
 const wet=choice.index===3&&choice.wet
 Object.assign(detail,{index:choice.index,carId:choice.id,model:detail.models[choice.id],
  title:stages[choice.index][1]+(wet?" · Wet":""),status})
 $("#weather").hidden=choice.index!==3
 $("#weather").textContent=wet?"Wet ⇄":"Dry ⇄"
 screens.refresh()
}
function rollback(){
 swaps.cancel()
 pendingStart=failed=false
 desired=active
 describe(active,"")
}
function choose(choice){
 pendingStart=false
 desired=choice
 if(selectionURL(active).href===selectionURL(choice).href)return rollback()
 swaps.select(choice)
}
let fade
function endFade(){
 fade?.remove()
 fade=null
}
function capture(){
 endFade()
 if(reducedLook.matches)return
 const canvas=$("canvas")
 const still=canvas.cloneNode(false)
 still.setAttribute("aria-hidden","true")
 still.style.pointerEvents="none"
 const ctx=still.getContext("2d")
 if(!ctx)return
 // WebGL's default drawing buffer is valid only in the drawing task.
 refreshBackdrop()
 ctx.drawImage(canvas,0,0)
 canvas.after(still)
 fade=still
}
function yieldTask(){
 return globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0))
}
const swaps=previews({
 async prepare(choice,signal){
   const url=selectionURL(choice)
   const env=open(url)
   let run,paint
   const dispose=()=>{paint?.dispose();run?.dispose()}
   try{
     await env.ready
     signal.throwIfAborted()
     const world=await env.prepareWorld(signal,yieldTask)
     try{run=env.createCar(absOption,world)}
     catch(error){world.events.free();world.world.free();throw error}
     await yieldTask()
     signal.throwIfAborted()
     paint=env.scene($("canvas"),true,shared)
     await new Promise(requestAnimationFrame)
     signal.throwIfAborted()
     return {env,url,run,paint,dispose}
   }catch(error){dispose();throw error}
 },
 commit({env,url,run,paint},choice,adopt){
   if(graphicsLost||updating||leaving||mode!=="ready")throw Error("Preview interrupted")
   capture()
   run.absEnabled=absOption
   paint(run,0,0,false,false,undefined,look,orbit)
   history.replaceState(null,"",url)
   adopt()
   const old=draw,prior=r
   ;({carId,model,requestGear,falke,lake,sierra,point,finish,rearPacks,createCar,primeContacts,
     rain,minutes,detent,wake,recover,silence,ignition,sample,flush,toggle,isMuted}=env)
   draw=paint
   r=run
   active=choice
   index=choice.index
   ;[,title,country,keyName,surface]=stages[index]
   name=title.toUpperCase()
   record="fr-rigid-v1-"+(carId==="awd"?"":carId+"-")+keyName+(falke&&rain?"_wet_"+minutes:"")
   best=0
   try{
     localStorage.feuerStage=stages[index][0]
     localStorage.feuerCar=carId
     best=bestTime(localStorage,record)
   }catch{}
   Object.assign(detail,{spec:env.spec,mass:env.mass,distance:(finish/1000).toFixed(2)+" km",best:best?"   ·   Best "+time(best):""})
   document.title="Feuer Rally • "+title
   $("#brand").textContent="SS 0"+(index+1)+" / 04 · EXPERIMENTAL · "+country+(falke&&rain?" · WET":"")
   menuInfo()
   audioLabel()
   previewLast=undefined
   warm(run)
   prior.dispose()
   old.dispose()
   if(fade){
     const still=fade
     try{
       still.animate([{opacity:1},{opacity:0}],{duration:180}).onfinish=()=>{if(fade===still)endFade()}
     }catch{endFade()}
   }
 },
 signalState(state,choice,error){
   failed=state==="error"
   if(failed){
     console.warn("Preview unavailable",error)
     endFade()
     refreshBackdrop()
     pendingStart=false
   }
   describe(choice,failed?"Preview failed · Retry":state==="loading"?"Start when ready…":"")
   if(state==="ready"&&pendingStart){
     pendingStart=false
     if(!document.hidden&&!updating)start(true)
   }
 }
})
menu();
refreshBackdrop();
function warm(run){
  if(!run.power)return
  menuRun = run;
  requestAnimationFrame(() => setTimeout(() => {
    if (menuRun!==run||swaps.busy) return;
    prepareReset(menuRun);
    if (!new URLSearchParams(location.search).has("prime")) return;
    // Yield after serialization. Starting immediately skips optional preparation.
    requestAnimationFrame(() => setTimeout(() => {
      if (menuRun!==run || document.hidden) return;
      try { primeContacts(); } catch (error) { console.warn("Contact warm-up skipped", error); }
    }, 0));
  }, 0));
}
warm(r)
requestAnimationFrame(loop);

$("#benchmark").onclick=()=>{
 if(updating||mode!=="ready")return
 if(swaps.busy)rollback()
 const url=new URL(location.href)
 leaving=true
 url.search=new URLSearchParams({stage:'falke',benchmark:'1',return:location.search})
 url.hash=absOption?"return-abs":""
 location.replace(url)
}
