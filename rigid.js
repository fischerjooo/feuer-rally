import {placement} from './recovery.js'
import {mass,cgZ,cgY,tail,rearAxle,span} from './catalogue.js'
import {tread} from './tread.js'
import {rain,flooded} from "./weather.js"
import {strip} from "./falke.js"
import {falke} from "./stage.js"
import {supportRay,kinetic,fresh,account} from "./damage.js"
import {boundaries} from "./verge.js"
import {hull,lift,railFace} from "./obstacle.js"
import {brakes,cool} from "./brake.js"
import {split} from "./diff.js"
import {motor,transmit} from "./motor.js";
import {rack} from "./rack.js";
import {support,droop,rebound} from "./spring.js";
import { gravel, tyre, radius } from "./tyre.js";
import R from "@dimforge/rapier3d-compat";
import { Vector3 as V, Quaternion as Q, Euler } from "three";
import {
  road,
  point,
  rut,
  rocks,
  clamp,
  finish,
  splits,
  limits,
} from "./stage.js";
const { sin, cos, abs, min, max } = Math,
  D = R.ColliderDesc;
// Synthetic shared-platform chassis. Local +Z points aft. The longitudinal
// mass centre is independent of the bumper extension and visual origin.
function shell(){
  const length=1.86+tail/2
  const shape=D.roundCuboid(.81,.36,length,.08)
  if(!tail)return shape.setMass(mass)
  // Approximate principal moments of a solid box around the tuned CG.
  const x=.81**2,y=.36**2,z=length**2
  return shape.setTranslation(0,0,tail/2).setMassProperties(mass,
    new V(0,cgY,cgZ-tail/2),new V(y+z,x+z,x+y).multiplyScalar(mass/3),new Q())
}
// Synthetic rolling resistance in N. Preserve the original level-road
// calibration at static quarter weight, then follow actual corner support.
// Loose-soil displacement and water drag remain separate losses.
export function rollingForce(load,off){
  return (off ? 230 : 95)*load/(mass*9.81/4)
}
export const ready = R.init();

function pos(q, d) {
  return new V(
    q.x + d * cos(q.a),
    q.h + d * q.bank + rut(q, d),
    -q.y + d * sin(q.a),
  );
}
// Yield between rows and WASM operations only in preview preparation.
export async function prepareWorld(signal, frame) {
  const steps=build(120,true,true,true)
  try {
    while(true){
      signal.throwIfAborted()
      const step=steps.next()
      if(step.done)return step.value
      await frame()
    }
  }finally{ steps.return() }
}
function* build(hz, edges, aligned,finite) {
  let events, world, body, shape, floor,complete=false
  try {
  events = new R.EventQueue(true);
  world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / hz;
  const vs = [],
    fs = [],
    rail = [],
    faces = [];
  for (const p of [
    ...Array.from({ length: 25 }, (_, i) => ({ ...road[0], y: i - 25 })),
    ...road,
  ]) {
    if(p.s>0&&p.s%512===0)yield
    const w = p.width;
    if(falke){
      if(p===road[p.s]&&p.s%2)continue
      const row=strip(p),n=row.length
      for(const d of row){
        const i=vs.length/3
        const q=pos(p,d)
        vs.push(q.x,q.y,q.z)
        if(i>=n&&i%n)fs.push(i-n-1,i-n,i-1,i-1,i-n,i)
      }
    }else for (const d of [-w - 3, -w, -1.4, -0.92, -0.4, 0.4, 0.92, 1.4, w, w + 3]) {
      let i = vs.length / 3;
      vs.push(...pos(p, d).toArray());
      if (i >= 10 && i % 10) fs.push(i - 11, i - 10, i, i - 11, i, i - 1);
    }
    if(!finite)for (const side of [-1, 1]) {
      const a = pos(p, side * (w + (aligned?railFace:2.92))),
        i = rail.length / 3;
      rail.push(a.x, a.y - 0.2, a.z, a.x, a.y + 1.35, a.z);
      if (i >= 4) faces.push(i - 4, i - 3, i, i, i - 3, i + 1);
    }
  }
  yield
  if(finite)boundaries(pos,vs,fs,rail,faces,edges)
  function mesh(v, f) {
    return world.createCollider(
      D.trimesh(
        new Float32Array(v),
        new Uint32Array(f),
        edges && v === vs ? R.TriMeshFlags.FIX_INTERNAL_EDGES : 0,
      )
        .setFriction(0.26)
        .setRestitution(0.25),
    );
  }
  world.createCollider(D.cuboid(10, 2, 0.5).setTranslation(0, road[0].h, 5));
  yield
  floor = mesh(vs, fs);
  yield
  mesh(rail, faces);
  for (const rock of rocks) {
    let x = pos(point(rock.s), rock.d);
    world.createCollider(
      (aligned?hull(D,rock.s):D.ball(0.63))
        .setTranslation(x.x, x.y + (aligned?lift:.22), x.z)
        .setRestitution(0.12)
        .setFriction(0.6),
    );
  }
  // Populate the spatial index before suspension rays or the reset snapshot.
  // Only static colliders exist here, so no vehicle time elapses.
  yield
  world.step();
  body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setCcdEnabled(true)
      .setAngularDamping(0.68)
      .setCanSleep(false),
  );
  shape = world.createCollider(
    shell()
      .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS)
      .setFriction(0.35)
      .setRestitution(0.08),
    body,
  );
  complete=true
  return { events, world, body, shape, floor };
  }finally{if(!complete){events?.free();world?.free()}}
}
function buildNow(...args){
  const steps=build(...args)
  let step
  do step=steps.next();while(!step.done)
  return step.value
}
export class Rigid {
  constructor({
    bodyFrame = false,
    sequential = bodyFrame,
    contactPatch = true,
    bias = 0.65,
    relax = false,
    discs=false,absEnabled=false,lsd=false,power=false,steering=false,rig=false,micro=false,soil=false,
    brushModel = false,
    freeFlight = false,
    edges = false,aligned=false,finite=false,crush=false,
    floorImpacts = true,
    thermal=false,substeps = 1,
  } = {}, previous = null, prepared = null) {
    this.crush=crush;this.contactPatch = contactPatch;
    this.bias = bias;
    this.relax = relax;
    this.discs=discs;this.absEnabled=absEnabled;this.lsd=lsd;this.power=power;this.steering=steering;this.rig=rig;this.micro=micro;this.soil=soil;
    this.brushModel = brushModel;
    this.freeFlight = freeFlight||finite;
    this.floorImpacts = floorImpacts;
    this.bodyFrame = bodyFrame;
    this.sequential = sequential;
    if (![1, 2, 4].includes(substeps)) throw RangeError("substeps");
    this.substeps = substeps;
    this.config = Object.freeze({thermal,bodyFrame,sequential,contactPatch,bias,relax,discs,lsd,power,steering,rig,micro,soil,brushModel,freeFlight,edges,aligned,finite,crush,floorImpacts,substeps});
    if (previous && Object.keys(this.config).some(k => previous.config[k] !== this.config[k])) throw Error("Incompatible restart");
    this.sim = previous ? previous.restoreWorld() : prepared ?? buildNow(120 * substeps, edges, aligned,finite);
    this.autoRecoveries = 0;
    this.time = this.impacts = this.penalty = 0;
    this.times = [];
    this.reset(0);
    if (previous) this.initialWorld = previous.initialWorld;
  }
  // Caller disposes the prior race after successful construction.
  restart() {
    return new Rigid({...this.config, absEnabled:this.absEnabled}, this);
  }
  restoreWorld() {
    const {shape,floor,body}=this.sim;
    const world=R.World.restoreSnapshot(this.initialWorld);
    world.timestep=1/(120*this.substeps);
    return {world,events:new R.EventQueue(true),shape:world.getCollider(shape.handle),floor:world.getCollider(floor.handle),body:world.getRigidBody(body.handle)};
  }
  dispose() {
    this.sim.events.free();
    this.sim.world.free();
  }
  recover(automatic=false) {
    const station=automatic||abs(this.d)>point(this.s).width+2?min(this.safeStation,this.s):this.s
    let pose=placement(this.sim,this.wheels,station)
    if(!pose&&automatic)pose=placement(this.sim,this.wheels,max(0,station-7))
    if(!pose)return false
    // Repositioning ends the contact episode, not the damage it caused.
    const {damage,dent,crash}=this
    this.reset(pose.station)
    crash?.live.clear()
    Object.assign(this,{damage,dent,crash})
    this.penalty+=5
    const {body}=this.sim
    body.setTranslation(pose.x,true)
    body.setRotation(pose.q,true)
    this.pose={height:pose.x.y-.64,pitch:pose.pitch,roll:pose.roll}
    this.wheels.forEach((w,i)=>{w.travel=pose.travel[i];w.jounce=droop-w.travel})
    return true
  }
  reset(s = this.s, yaw = 0, d = 0, speed = 0) {
    const old=this.wheels
    this.effects?.reset()
    if(this.initialWorld){
      const next=this.restoreWorld();
      this.dispose()
      this.sim=next
    }
    this.crash=this.crush?fresh():null;this.floorNs=this.peakImpulse=0
    const { body } = this.sim;
    if (!arguments.length) this.penalty += 5;
    const p = point(s),
      a = p.a + yaw,
      x = pos(p, d);
    x.y += 0.68;
    body.setTranslation(x, true);
    body.setRotation(new Q().setFromEuler(new Euler(0, -a, 0)), true);
    body.setLinvel({ x: speed * sin(a), y: 0, z: -speed * cos(a) }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    Object.assign(this, {
      s,
      d,
      pose: { height: x.y - 0.64, pitch: 0, roll: 0 },
      x: x.x,
      y: -x.z,
      a,
      u: speed,
      v: 0,
      w: 0,
      hit: 0, safeStation:s, returned:0,
      damage: 0,
      dent: null,
      ax: 0,
      ay: 0,
      steer: 0,
      rackRate:0,
      diff:null,diffHeat:0,
      motor:this.power?motor():null,
      gear: 1,
      brakeTime: 0,
      pedalTime: 0,
      stuck: 0, trap: null, retry: 0,
      wheels: [-1, 1].flatMap((side) =>
        [1.16, -rearAxle].map((forward) => ({
          tread:this.config.thermal?(old?.find(w=>w.forward===forward&&w.side===side*.8)?.tread??tread()):null,
          side: side * 0.8,
          forward,
          relax: this.relax,
          micro:this.micro,soil:this.soil,
          omega: speed / radius,
          spin: 0,
          body: p.h,
          ground: p.h,
        })),
      ),
    });
  }
  hubTravel(w, sample) {
    const {world,body,floor,shape}=this.sim
    const q=new Q().copy(body.rotation()),down=new V(0,-1,0).applyQuaternion(q)
    const at=new V(w.side,0,-w.forward).applyQuaternion(q).add(body.translation())
    const ray=new R.Ray(at,down)
    const hit=this.crash?supportRay(this.sim,ray,droop):
      world.castRayAndGetNormal(ray,droop,true,undefined,undefined,shape,undefined,c=>c.handle===floor.handle)
    if(sample){
      sample.hit=hit
      if(hit)sample.local.copy(hit.normal).applyQuaternion(q.invert()).normalize()
    }
    const ground=hit?.timeOfImpact??droop
    const next=this.rig&&w.elapsed?rebound(w.travel,this.wheels[this.wheels.indexOf(w)^2].travel,ground,w.elapsed):ground
    if(next<ground){
      if(sample)sample.hit=null
      return next
    }
    return ground
  }
  step(dt, input = {}) {
    if (dt !== 1 / 120) throw new RangeError("120 Hz input required");
    this.floorNs = 0;
    this.peakImpulse = 0;
    // Resolve coupled slip and load transfer more frequently when a
    // loaded patch slides laterally by centimetres in one input interval.
    // Use the last completed sample, never a future steering request.
    // Only loaded on-course tyres trigger refinement, excluding bank slip.
    let steps=this.substeps
    if(this.lsd&&this.motor&&steps<4){
      const disconnect=input.slide||this.motor.disconnect>0
      if(disconnect)steps=2
      if(this.wheels)for(const w of this.wheels){
        if(!w.hit||w.off||!(w.load>0))continue
        // At 2 m/s a patch slides 16.7 mm per 120 Hz tick. Halve that
        // interval again during the transient AWD torque redistribution.
        if(abs(w.sideSpeed)>2){
          steps=disconnect?4:2
          break
        }
      }
    }
    if(steps===this.substeps){
      for(let j=0;j<steps;j++)this.integrate(dt/steps,input)
      return
    }
    const part=dt/steps
    try{
      for(let j=0;j<steps;j++){
        // Recovery may replace the world within this tick.
        this.sim.world.timestep=part
        this.integrate(part,input)
      }
    }finally{this.sim.world.timestep=dt/this.substeps}
  }
  integrate(
    dt,
    { gas = 0, brake = 0, turn = 0, slide = 0, manual = false } = {},
  ) {
    const { world, shape, body, events, floor } = this.sim;
    if (this.times.length === 3) return;
    if(this.power&&!this.initialWorld)this.initialWorld=world.takeSnapshot()
    const q = new Q().copy(body.rotation()),
      down = new V(0, -1, 0).applyQuaternion(q),
      origin = body.translation(),
      centre = tail ? body.worldCom() : origin,
      u = this.u;
    if (!manual && !this.motor) {
      if (u > limits[this.gear] * 0.94 && this.gear < 5) this.gear++;
      else if (this.gear > 1 && u < limits[this.gear - 1] * 0.75) this.gear--;
    }
    if(this.steering)rack(this,turn,dt);else this.steer += ((turn * 0.55) / (1 + 0.004 * u * u) - this.steer) * dt * 9;
    this.brakeTime =
      brake > 0.5 && u < 0.1 && this.s > 1 ? this.brakeTime + dt : 0;
    if(this.crash&&this.steering)this.wheels.forEach((w,i)=>w.delta+=Math.sign(w.side)*.045*this.crash.corners[i])
    const torque=this.motor?transmit(this,dt,gas*(1-.18*(this.crash?.cooling||0)),brake,manual,slide):null;
    if(this.lsd&&this.motor){this.diff=split(this.wheels,torque,dt,this.motor.reverse,this.rearPack,this.motor.disconnect);this.diffHeat+=this.diff.loss}
    if(this.motor)brake=this.motor.service;
    // Forward service braking is independent of the stopped reverse latch.
    this.pedalTime = brake > .08 && u > 3 ? this.pedalTime + dt : 0;
    const reverse = this.motor?this.motor.reverse:this.brakeTime > 0.5;
    if(this.discs)brakes(this.wheels,reverse?0:brake,slide,dt,this.absEnabled,this.brakeShare)
    for (const wheel of this.wheels) {
      const front = wheel.forward > 0,
        at = new V(wheel.side, 0, -wheel.forward)
          .applyQuaternion(q)
          .add(origin);
      const hit = this.crash?supportRay(this.sim,new R.Ray(at,down),droop):world.castRayAndGetNormal(
        new R.Ray(at, down),
        this.rig?droop:0.93,
        true,
        undefined,
        undefined,
        shape,
        undefined,
        (c) => c.handle === floor.handle,
      );
      // Rays sample the pose reached over the previous interval. Handbrake
      // refinement can change the duration of the upcoming solver step.
      wheel.travelDt=wheel.elapsed??dt;wheel.elapsed=dt;wheel.prior=wheel.travel;wheel.free=false;
      wheel.travel = hit?.timeOfImpact ?? (this.rig?droop:0.93);

      wheel.at=at;wheel.hit=hit?{timeOfImpact:hit.timeOfImpact,normal:hit.normal}:null;
    }
    if(this.rig)for(const [i,w] of this.wheels.entries()){
      // Both sides use the prior axle state, independent of iteration order.
      const next=rebound(w.prior,this.wheels[i^2].prior,w.travel,w.travelDt)
      if(next<w.travel){
        w.travel=next
        w.hit=null;w.free=true
      }
    }
    for (const [index,wheel] of this.wheels.entries()){
      const {at,hit}=wheel,front=wheel.forward>0
      wheel.jounce=droop-wheel.travel;
      wheel.rate=wheel.free?(wheel.prior-wheel.travel)/wheel.travelDt:0;
      wheel.impulse = null;
      wheel.yawImpulse=0;
      wheel.fx = wheel.fy = wheel.load = 0;
      wheel.sink=0;
      wheel.off = false;
      wheel.saturated = false;
      const drive = this.diff?.out[index] ?? torque ??
        radius *
        (reverse
          ? (this.brushModel ? wheel.omega * radius : u) > -3
            ? -980
            : 0
          : gas *
            (1 - brake) *
            ((this.brushModel ? wheel.omega * radius : u) < limits[this.gear]
              ? (2128 * (1 - 0.25 * this.damage)) / this.gear ** 0.52
              : 0));
      const braking = this.discs ? wheel.service+wheel.hand :
        radius *
        ((reverse ? 0 : brake * 6200 * (front ? this.bias : 1 - this.bias)) +
          (!front && slide ? 2900 : 0));
      if (!hit) {
        wheel.waterDrag=0;wheel.film=0;wheel.gravel=false
        if (this.brushModel) tyre(wheel, dt, 0, 0, 0, 0, 0, drive, braking, u);
        if(this.discs)cool(wheel,dt)
        continue;
      }
      const normal = this.bodyFrame
        ? down.clone().negate()
        : new V().copy(hit.normal);
      if (normal.dot(down) > 0) normal.negate();
      const contact = at.clone().addScaledVector(down, hit.timeOfImpact);
      wheel.ground = contact.y;
      wheel.body = at.y - 0.64;
      const vel = new V().copy(body.velocityAtPoint(contact)),
        load = this.rig ? support(wheel.jounce,wheel.rate=-vel.dot(normal)/max(.5,-normal.dot(down)),droop-this.wheels[index^2].travel,dt,mass*(front?rearAxle-cgZ:1.16+cgZ)/(2*span)) : clamp(
          (0.73 - hit.timeOfImpact) * 31600 - 3200 * vel.dot(normal),
          0,
          11000,
        );
      const steer = wheel.delta!=null ? wheel.delta : front ? this.steer : 0,
        f = new V(sin(steer), 0, -cos(steer)).applyQuaternion(q),
        side = new V().crossVectors(f, normal).normalize();
      f.crossVectors(normal, side).normalize();
      if (this.bodyFrame) {
        f.set(sin(steer), 0, -cos(steer)).applyQuaternion(q);
        side.set(cos(steer), 0, sin(steer)).applyQuaternion(q);
      }
      let s = this.s + wheel.forward;
      if (this.contactPatch)
        for (let k = 0; k < 3; k++) {
          const t = point(s);
          s = clamp(
            s + (contact.x - t.x) * sin(t.a) - (contact.z + t.y) * cos(t.a),
            0,
            finish,
          );
        }
      const p = point(s);
      const d = this.contactPatch
        ? (contact.x - p.x) * cos(p.a) + (contact.z + p.y) * sin(p.a)
        : this.d + wheel.side;
      const off =
        abs(d) >
        p.width +
          (this.contactPatch
            ? (road[Math.floor(p.s) + 1].width - p.width) *
              (p.s - Math.floor(p.s))
            : 0);
      wheel.off = off;wheel.gravel=off||p.gravel
      wheel.station = s;
      wheel.offset = d;
      const grip =
        load * (off ? 0.43 : p.gravel ? 0.76 - p.loose * 0.14 : 1.08);
      if (this.brushModel) {
        const camber = Math.asin(
          clamp(
            new V(cos(steer), 0, sin(steer)).applyQuaternion(q).dot(normal),
            -1,
            1,
          ),
        );
        const patch=wheel.soil && p.gravel && !off ? gravel(load,p.loose):null;
        wheel.sink=patch?.sink??0;
        if(this.discs)wheel.patchSpeed=vel.dot(f)
        wheel.sideSpeed=vel.dot(side)
        const wet=load&&falke&&(this.rain??rain)?flooded(p,s,d,off,vel.dot(f),load):null
        wheel.film=wet?.film??0
        wheel.waterDrag=wet?.drag??0
        tyre(
          wheel,
          dt,
          vel.dot(f),
          vel.dot(side),
          load,
          (patch?.mu ?? (off ? 0.43 : p.gravel ? 0.76 - p.loose * 0.14 : 1.08))*(wet?.scale??1),
          camber+(wheel.incline||0),
          drive,
          braking + radius * ((patch?.drag??0) + (wet?.drag??0) + rollingForce(load,off)),
        );
        if(this.discs)cool(wheel,dt)
        wheel.align = normal.clone().multiplyScalar(wheel.mz * dt);
      } else {
        let fx =
          (reverse
            ? (this.brushModel ? wheel.omega * radius : u) > -3
              ? -980
              : 0
            : gas *
              (1 - brake) *
              ((this.brushModel ? wheel.omega * radius : u) < limits[this.gear]
                ? (2128 * (1 - 0.25 * this.damage)) / this.gear ** 0.52
                : 0)) -
          Math.tanh(vel.dot(f) * 3) *
            ((reverse
              ? 0
              : brake * 6200 * (front ? this.bias : 1 - this.bias)) +
              rollingForce(load,off) +
              (!front && slide ? 2900 : 0));
        let fy =
          -Math.tanh((vel.dot(side) * 9) / max(4, abs(u))) *
          grip *
          (!front && slide ? 0.19 : 1);
        const scale = min(1, grip / max(0.01, Math.hypot(fx, fy)));
        wheel.fx = fx * scale;
        wheel.fy = fy * scale;
        wheel.load = load;
        wheel.saturated = scale < 0.999;
      }
      wheel.load = load;
      wheel.impulse = normal
        .multiplyScalar(load)
        .addScaledVector(f, wheel.fx)
        .addScaledVector(side, wheel.fy)
        .multiplyScalar(dt);
      wheel.contact = contact;
      wheel.loose=off?1:p.loose
      if(this.effects){
        wheel.roadSpeed=vel.dot(f)
        wheel.crossSpeed=vel.dot(side)
      }
      wheel.yawImpulse=-(contact.clone().sub(centre).cross(wheel.impulse).y+(wheel.align?.y||0));
      if (this.sequential)
        body.applyImpulseAtPoint(wheel.impulse, contact, true);
    }
    // Sample all four velocities before applying the first impulse.
    if (!this.sequential)
      for (const wheel of this.wheels)
        if (wheel.impulse)
          body.applyImpulseAtPoint(wheel.impulse, wheel.contact, true);
    if (this.brushModel)
      for (const w of this.wheels)
        if (w.impulse) body.applyTorqueImpulse(w.align, true);
    // Horizontal air drag acts once at the mass centre, including in flight.
    // Synthetic 0.5 * air density * CdA = 0.84 kg/m. No axle torque.
    const wind = body.linvel()
    const drag = -0.84 * Math.hypot(wind.x, wind.z) * dt
    body.applyImpulse({x:wind.x*drag, y:0, z:wind.z*drag}, true)
    // Lab A/B only. Wheel damping must not bleed angular momentum in flight.
    if (this.freeFlight)
      body.setAngularDamping(this.wheels.some((w) => w.load > 0) ? 0.68 : 0);
    const velocity=this.crash?body.linvel():null, spin=this.crash?body.angvel():null
    const before=this.crash?kinetic(body):0
    world.step(events);
    const hits=this.crash?new Map():null
    let loss=this.crash?Math.max(0,before-kinetic(body)+mass*9.81*(centre.y-(tail?body.worldCom():body.translation()).y)):0

    this.time += dt;
    this.hit = max(0, this.hit - dt);
    let impulse = 0,
      where;
    events.drainContactForceEvents((e) => {
      if (e.collider1() === floor.handle || e.collider2() === floor.handle) {
        this.floorNs += e.totalForceMagnitude() * dt;
        if (!this.floorImpacts) return;
      }
      const j = e.totalForceMagnitude() * dt;
      if(hits){
        const id=e.collider1()===shape.handle?e.collider2():e.collider1()
        const at=new V()
        let weight=0
        world.contactPair(shape,world.getCollider(id),m=>{
          const n=m.numSolverContacts()
          if(!n)return
          let impulse=0
          for(let k=0;k<m.numContacts();k++)impulse+=Math.abs(m.contactImpulse(k))
          const w=(impulse||1e-6)/n
          for(let k=0;k<n;k++){at.addScaledVector(m.solverContactPoint(k),w);weight+=w}
        })
        let located=true
        if(weight)at.divideScalar(weight)
        else {
          // CCD can retire a manifold before force events are drained.
          // Query this pair at its new pose, then carry the chassis witness
          // back to the pre-step frame used for the approach velocity.
          const reach=.01+dt*(new V().copy(velocity).length()+2.2*new V().copy(spin).length())
          const witness=shape.contactCollider(world.getCollider(id),reach)
          if(witness)at.copy(witness.point1).sub(body.translation())
            .applyQuaternion(new Q().copy(body.rotation()).invert()).applyQuaternion(q).add(origin)
          else {located=false;at.copy(origin)}
        }
        const lever=at.sub(centre)
        const normal=new V().copy(e.totalForce()).normalize()
        if(normal.dot(lever)>0)normal.negate()
        const approach=Math.max(0,-normal.dot(new V().copy(spin).cross(lever).add(velocity)))
        const work=approach>.5?j*approach:0
        const inverse=q.clone().invert()
        const point=lever.applyQuaternion(inverse)
        if(tail){point.y+=cgY;point.z+=cgZ}
        hits.set(id,{point,normal:normal.applyQuaternion(inverse),located,work})
      }
      if (j > impulse) {
        impulse = j;
        const dir = new V()
          .copy(e.totalForce())
          .normalize()
          .multiplyScalar(e.collider1() === shape.handle ? -1 : 1);
        where = dir.multiplyScalar(-1.65).add(origin);
        const other = world.getCollider(
          e.collider1() === shape.handle ? e.collider2() : e.collider1(),
        );
        this.contactKind=other.handle===floor.handle?"floor":other.shapeType()===R.ShapeType.TriMesh?"rail":other.shapeType()===R.ShapeType.Cuboid?"start":"rock";
        world.contactPair(shape, other, (m) => {
          if (!m.numSolverContacts()) return;
          const a = m.solverContactPoint(0);
          if (a) where = new V().copy(a);
        });
      }
    });
    this.peakImpulse = Math.max(this.peakImpulse, impulse);
    if(hits){
      let total=0
      for(const h of hits.values())total+=h.work
      for(const h of hits.values())h.energy=total?Math.min(total,loss)*h.work/total:0
      const prev=this.impacts
      account(this,hits)
      if(this.effects&&this.impacts>prev){
        let strongest
        for(const h of hits.values())if(!strongest||h.energy>strongest.energy)strongest=h
        if(strongest?.located)this.effects.impact(strongest.point.clone().applyQuaternion(q).add(origin),strongest.energy)
      }
    }else if (impulse > 550 && !this.hit) {
      this.impacts++;
      this.penalty += 2;
      this.hit = 1;
      if (where && impulse > 1300) {
        this.damage = min(1, this.damage + impulse / 25000);
        this.dent = new V().copy(where).sub(origin).applyQuaternion(q.invert());
      }
    }
    this.effects?.step(this,dt)
    const x = body.translation(),
      rot = new Euler().setFromQuaternion(new Q().copy(body.rotation()), "YXZ");
    this.x = x.x;
    this.y = -x.z;
    this.a = -rot.y;
    this.pose = { height: x.y - 0.64, pitch: rot.x, roll: rot.z };
    const v = body.linvel();
    this.u = v.x * sin(this.a) - v.z * cos(this.a);
    this.v = v.x * cos(this.a) + v.z * sin(this.a);
    this.w = -body.angvel().y;
    this.ax = clamp((this.u - u) / dt, -12, 12);
    for (let i = 0; i < 3; i++) {
      const p = point(this.s);
      this.s = clamp(
        this.s + (this.x - p.x) * sin(p.a) + (this.y - p.y) * cos(p.a),
        0,
        finish,
      );
    }
    const p = point(this.s);
    this.d = (this.x - p.x) * cos(p.a) - (this.y - p.y) * sin(p.a);
    this.returned=max(0,this.returned-dt)
    const outside=abs(this.d)>p.width+2
    const tipped=cos(rot.x)*cos(rot.z)<.4
    if(!tipped&&abs(this.d)<p.width-1&&this.wheels.every(w=>w.hit))this.safeStation=this.s
    // A grounded shell with no tyre support cannot drive away. In other
    // upright cases require sustained drive intent and negligible progress.
    const slow=v.x*v.x+v.y*v.y+v.z*v.z<.36
    let stranded=false
    if(!tipped&&slow&&this.wheels.every(w=>!w.hit)){
      world.contactPairsWith(shape,other=>{
        if(shape.contactCollider(other,.003))stranded=true
      })
    }
    const demand=!slide&&slow?(reverse&&(this.motor?this.motor.throttle>.18:brake>.4)&&!gas?-1:gas>.4&&!brake?1:0):0
    const reason=tipped?(v.x*v.x+v.y*v.y+v.z*v.z<4?2:0):stranded?3:demand
    if(!reason){
      this.trap=null
      this.stuck=0
    }else{
      const anchor=this.trap
      if(!anchor||anchor.reason!==reason||(!tipped&&
          (x.x-anchor.x)**2+(x.z-anchor.z)**2>.35**2)){
        this.trap={reason,x:x.x,z:x.z}
        this.stuck=0
      }
      this.stuck+=dt
    }
    // The floor boundary remains an immediate safety stop. Never spawn
    // blind or charge a penalty if the placement query found no safe pose.
    this.retry=max(0,this.retry-dt)
    if (x.y < p.h - 9 || abs(this.d) > 13 || this.stuck>=3-1e-9) {
      if(!this.retry&&this.recover(true)){
        this.autoRecoveries++
        this.returned=2
      }else if(!this.retry)this.retry=.25
      return
    }
    if (!tipped && !outside && this.s >= splits[this.times.length])
      this.times.push(this.time + this.penalty);
  }
}

// Exercise the first WASM contact step without advancing the stage or cloning its mesh.
export function primeContacts() {
  const world = new R.World({x:0,y:-9.81,z:0});
  let events;
  try {
    events = new R.EventQueue(true);
    world.createCollider(R.ColliderDesc.trimesh(
      new Float32Array([-4,0,-4,0,0,4,4,0,-4]),new Uint32Array([0,1,2])));
    const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setCcdEnabled(true).setTranslation(0,.43,0));
    world.createCollider(R.ColliderDesc.roundCuboid(.81,.36,1.86,.08)
      .setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setMass(mass),body);
    world.timestep=1/120;
    world.step(events);
  } finally {
    events?.free();
    world.free();
  }
}
