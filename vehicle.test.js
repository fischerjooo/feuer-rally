import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {stretch,carId} from './catalogue.js'
import { vehicle } from "./vehicle.js";

test("both car mounts share chassis motion and a clear forward sightline", () => {
  const { chassis, mounts, tyres, wheel } = vehicle();
  chassis.remove(tyres); // Culled in every cabin view, raycasting ignores visibility.
  assert.deepEqual(
    mounts.slice(1).map((node) => node.name),
    ["Driver", "Hood"],
  );
  assert.equal(wheel.parent.parent, chassis);
  const camera = new T.PerspectiveCamera(60, 844 / 390, 0.05, 800);
  const ray = new T.Raycaster();
  for (const mount of mounts.slice(1)) {
    assert.equal(mount.parent, chassis);
    mount.add(camera);
    for (const sign of [-1, 0, 1]) {
      chassis.position.set(sign * 20, sign * 4, sign * 112);
      chassis.rotation.set(0.13 * sign, 1.45 * sign, 0.1 * sign, "YXZ");
      wheel.rotation.z = sign * 1.2;
      chassis.updateMatrixWorld(true);
      const eye = chassis.worldToLocal(
        camera.getWorldPosition(new T.Vector3()),
      );
      assert.ok(eye.distanceTo(mount.position) < 1e-9);
      ray.setFromCamera({ x: 0, y: -0.91 }, camera);
      const interior = ray.intersectObject(chassis);
      assert.ok(
        interior.length && interior[0].distance > camera.near,
        mount.name,
      );
      for (const x of [-0.12, 0, 0.12]) {
        ray.setFromCamera({ x, y: 0 }, camera);
        assert.equal(
          ray.intersectObject(chassis).length,
          0,
          JSON.stringify([mount.position, x, sign]),
        );
      }
    }
  }
});

import { geometry } from "./rack.js";
import {mass,cgZ,span,rearAxle} from "./catalogue.js"
import {treadRise} from "./footprint.js"
import { droop, spring } from "./spring.js";

for(const rear of [false,true])test((rear?"rear quarter":"front bodywork")+" clears tyre through travel and damaged alignment", () => {
  let minimum=Infinity
  const axle=rear?1.39+stretch:-1.16;
  const { chassis, tyres } = vehicle();
  const shell = chassis.children.find(
    (m) => m.geometry?.attributes.position.count > 5000,
  );
  const origin = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const ray = new T.Raycaster(origin, up);
  // Include long underbody faces spanning the entire wheel opening.
  const mesh = shell.geometry.attributes.position;
  const triangles = [];
  for (let i = 0; i < mesh.count; i += 3) {
    if (
      [i, i + 1, i + 2].some((j) => mesh.getZ(j) < axle+.8) &&
      [i, i + 1, i + 2].some((j) => mesh.getZ(j) > axle-.8)
    )
      triangles.push(i, i + 1, i + 2);
  }
  const skin = new T.BufferGeometry();
  skin.setAttribute("position", mesh);
  skin.setIndex(triangles);
  const roof = new T.Mesh(
    skin,
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
  );
  const tyre = tyres.geometry.attributes.position;
  let radius = 0;
  for (let j = 0; j < tyre.count; j++)
    radius = Math.max(radius, Math.hypot(tyre.getY(j), tyre.getZ(j)));
  assert.ok(radius >= 0.375 && radius < 0.38);
  // Clip each upper body triangle into a conservative full-width tyre cylinder.
  // In the wheel frame, distance from the axle is the radius in the YZ plane.
  function clip(poly, sign) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length];
      const u = sign * a.x - 0.16,
        v = sign * b.x - 0.16;
      if (u <= 0) out.push(a);
      if ((u <= 0) !== (v <= 0)) out.push(a.clone().lerp(b, u / (u - v)));
    }
    return out;
  }
  const centre = new T.Vector3(),
    closest = new T.Vector3();
  function clearance(inv, hub) {
    let gap = Infinity;
    for (let j = 0; j < triangles.length; j += 3) {
      const face = [0, 1, 2].map((k) =>
        new T.Vector3()
          .fromBufferAttribute(mesh, triangles[j + k])
          .sub(hub)
          .applyQuaternion(inv),
      );
      const polygon = clip(clip(face, 1), -1);
      for (const p of polygon) p.x = 0;
      for (let k = 2; k < polygon.length; k++) {
        const triangle = new T.Triangle(polygon[0], polygon[k-1], polygon[k]);
        // End-on projection can collapse a face to a segment or a point.
        if (triangle.getArea() < 1e-12) {
          const points = [triangle.a,triangle.b,triangle.c];
          for (let j=0;j<3;j++){
            const line = new T.Line3(points[j],points[(j+1)%3]);
            if (line.distanceSq()===0) closest.copy(line.start);
            else line.closestPointToPoint(centre,true,closest);
            gap=Math.min(gap,closest.length()-radius);
          }
          continue;
        }
        triangle.closestPointToPoint(centre, closest);
        gap = Math.min(gap, closest.length() - radius);
      }
    }
    return gap;
  }
  for (const damage of [false, true, "combined"]) {
    chassis.userData.deform(
      damage==="combined" ? [
        {x:.89,y:.09,z:axle,nx:-1,nz:0,severity:1},
        {x:.89,y:0,z:rear?.62:-.42,nx:-1,nz:0,severity:1},
        {x:.45,y:0,z:rear?1.94+stretch:-1.94,nx:0,nz:rear?-1:1,severity:1},
      ] : damage ? [{ x: 0.82, y: 0.04, z: rear?1.91:-1.91, severity: 1 }] : [],
    );
    for (const side of [-0.8, 0.8])
      for (const rack of rear?[0]:[-0.55, -0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45, 0.55]) {
        const w = { side, forward: -axle };
        geometry(rack, w);
        const rotation = new T.Euler(
          0,
          -w.delta - (damage ? 0.045 * Math.sign(side) : 0),
          w.incline,
          "YZX",
        );
        for (const travel of [droop, 0.64, 0.5, 0.45, 0.4]) {
          const gap = clearance(
            new T.Quaternion().setFromEuler(rotation).invert(),
            new T.Vector3(side, 1.015 - travel+treadRise(w,{x:0,y:1,z:0},travel), axle),
          );
          minimum=Math.min(minimum,gap)
          assert.ok(
            gap > 0.003,
            JSON.stringify({ gap, travel, side, rack, damage }),
          );
        }
        if(rear)continue // Bonnet coverage rays apply to the front only.
        for (const travel of [droop, 0.64, 0.5, 0.45, 0.4])
          for (const x of [-0.12, 0, 0.12]) {
            for (const angle of [-0.45, 0, 0.45]) {
              origin
                .set(x, radius * Math.cos(angle), radius * Math.sin(angle))
                .applyEuler(rotation);
              origin.add(new T.Vector3(side, 1.015 - travel+treadRise(w,{x:0,y:1,z:0},travel), axle));
              if (Math.abs(origin.x) > 0.94) continue;
              const hit = ray.intersectObject(roof)[0];
              assert.ok(
                hit && hit.distance > 0.003,
                JSON.stringify({
                  side,
                  rack,
                  x,
                  angle,
                  travel,
                  damage,
                  origin,
                  gap: hit?.distance,
                }),
              );
            }
          }
      }
  }
  console.log(carId, rear?"rear":"front","minimum sampled mm",1000*minimum)
});

test("crushed bumper trim follows its backing face and restart restores the shell",()=>{
  const {chassis}=vehicle()
  const mesh=chassis.children.find(m=>m.geometry?.attributes.position.count>5000).geometry.attributes.position
  const rest=mesh.array.slice()
  const offset=stretch+({awd:0,compact:-.115,coupe:.09,sedan:.2,cross:.135})[carId]
  for(const sign of [-1,1]){
    chassis.userData.deform([{x:.42,y:0,z:sign<0?-1.94:1.94+offset,nx:0,nz:-sign,severity:1}])
    let count=0,left,right
    for(let i=0;i<rest.length;i+=3){
      const x=rest[i],y=rest[i+1],z=rest[i+2]
      if(sign*z<(sign<0?2:2+stretch+(offset-stretch)*(.15/.195))||y>.96)continue
      const displacement=sign*(z-mesh.array[i+2])
      if(!left)left={x,displacement}
      else if(!right && Math.abs(x-left.x)>.5)right={x,displacement}
      if(right){
        const t=(x-left.x)/(right.x-left.x)
        assert.ok(Math.abs(displacement-left.displacement-t*(right.displacement-left.displacement))<1e-5)
        count++
      }
    }
    assert.ok(count>20 && Math.max(left.displacement,right.displacement)>.05)
    chassis.userData.deform([])
    assert.deepEqual(mesh.array,rest)
  }
})

test("front clip holds its width and maintains a continuous low bonnet",()=>{
  const {chassis}=vehicle()
  const shell=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
  const p=shell.geometry.attributes.position
  let width=0,peak=0
  for(let i=0;i<p.count;i++){
    if(p.getZ(i)>-2.01+({compact:.033,sedan:-.055,coupe:-.04,cross:-.026,awd:0}[carId]))continue
    width=Math.max(width,Math.abs(p.getX(i)))
    peak=Math.max(peak,p.getY(i))
  }
  assert.ok(width>.94 && width<1.035 && peak>.82 && peak<.94,JSON.stringify({carId,width,peak}))
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  for(const sign of [-1,1])for(let j=0;j<26;j++){
    ray.ray.origin.set(sign*.55,1.5,-2+j*.025)
    const h=ray.intersectObject(shell,false)[0]
    assert.ok(h && h.point.y>.79 && h.point.y<1.08,JSON.stringify([carId,sign,j,h?.point]))
  }
})

test("both headlamp wells have a recessed optical face behind a raised bezel",()=>{
  const {chassis}=vehicle()
  const p=chassis.children.find(o=>o.geometry?.attributes.position.count>5000).geometry.attributes.position
  const sweep={awd:.081,compact:.127,coupe:.069,sedan:.152,cross:.134}[carId]
  const spread=carId==='sedan'||carId==='cross'?.132:.108
  for(const side of [-1,1]){
    const profile=new Set()
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)*side/(1+spread),y=p.getY(i)
      if(x<.31||x>.71||y<.6||p.getZ(i)>-1.94)continue
      const d=-p.getZ(i)+sweep*x*x
      profile.add(Math.round(1000*d))
    }
    const base={awd:2093,coupe:2134,compact:2061,sedan:2149,cross:2120}[carId]
    for(const offset of [7,-18,-12,1])
      assert.ok(profile.has(base+offset),JSON.stringify({carId,side,offset}))
  }
})

test("the outer arch has running clearance at nominal ride height while the inboard well allows bump",()=>{
 const {chassis}=vehicle()
 const p=chassis.children.find(o=>o.geometry?.attributes.position.count>5000).geometry.attributes.position
 for(const axle of [-1.16,1.39+stretch])for(const side of [-1,1]){
   let bottom=Infinity,top=0
   for(let i=0;i<p.count;i++){
     if(Math.abs(p.getZ(i)-axle)>.001)continue
     const x=p.getX(i)*side,y=p.getY(i)
     if(x>1&&y>.64)bottom=Math.min(bottom,y)
     if(x>.9&&x<1.01)top=Math.max(top,y)
   }
   // Static level road, no steering or damping. Solve for corner spring load.
   const load=mass*9.81*.5*(axle<0?rearAxle-cgZ:1.16+cgZ)/span
   let a=0,b=droop-.4
   for(let i=0;i<40;i++){
     const mid=(a+b)/2
     if(spring(mid)<load)a=mid
     else b=mid
   }
   assert.ok(bottom-.75>.04 && bottom-.75<.085)
   const gap=bottom-(1.015-droop+a+.375)
   if(side>0)console.log(carId,axle<0?"front":"rear","nominal gap mm",gap*1000)
   assert.ok(gap>.04&&gap<.105&&top>1.015,JSON.stringify({axle,side,gap,top}))
 }
})

import {stageProbe,paint} from './finishes.js'
test("one bounded mipmapped horizon probe, wet clear coat and dirt roughness",()=>{
 const peaks=new T.Mesh(new T.BoxGeometry(100,8,100))
 const p=peaks.geometry.attributes.position
 peaks.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(p.count*3).fill(.2),3))
 const probe=stageProbe(peaks,new Uint8Array(512*4).fill(190),0x614734,false)
 assert.equal(probe.image.length,6)
 assert.ok(probe.generateMipmaps)
 for(const face of probe.image)assert.equal(face.image.data.length,4096)
 assert.notDeepEqual(probe.image[2].image.data,probe.image[3].image.data)
 for(const wet of [false,true]){
   const shader={uniforms:{},vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader}
   paint(probe,wet).onBeforeCompile(shader)
   assert.equal(shader.uniforms.ridgeMap.value,probe)
   assert.equal(shader.uniforms.rainFilm.value,wet?.65:0)
   assert.match(shader.fragmentShader,/material.clearcoatRoughness = mix\(.19,.10,rainFilm\)\+mud/)
   assert.doesNotMatch(shader.fragmentShader,/material.clearcoatRoughness = clearcoatRoughness;/)
 }
})

if(['sedan','cross','coupe'].includes(carId))test("boot extends behind the backlight with a continuous shallow crown",()=>{
  const {chassis}=vehicle()
  const body=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
  const base=chassis.getObjectByName('Hatch').geometry.attributes.position.getZ(60)
  assert.ok(1.889+stretch-base>=(carId==='coupe'?.19:.27))
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
  for(const x of [-.31,0,.31]){
    for(let step=1;step<=10;step++){
      ray.ray.origin.set(x,1.16,base+(1.865+stretch-base)*step/10)
      const h=ray.intersectObject(body,false)[0]
      assert.ok(h&&h.point.y>1.06&&h.point.y<1.12,JSON.stringify([carId,x,step,h?.point.y]))
    }
  }
})

if(carId==='compact')test("the duct inner returns penetrate the quarter skin on both sides",()=>{
  const {chassis}=vehicle()
  const body=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
  body.material.side=T.DoubleSide
  for(const side of [-1,1])for(const [y,z] of [[1.35,.945],[1.21,.915],[1.115,.895]]){
    const ray=new T.Raycaster(new T.Vector3(side*1.3,y,z),new T.Vector3(-side,0,0))
    const xs=ray.intersectObject(body,false).map(h=>side*h.point.x)
    assert.ok(xs[0]>.82 && xs[1]-xs[2]>.015 && xs[2]>.55,JSON.stringify({side,y,z,xs}))
  }
})

test("upper grille has an open reveal and recessed backing on both sides",()=>{
 const mesh=vehicle().chassis.children.find(m=>m.geometry?.attributes.position.count>5000)
 mesh.material.side=T.DoubleSide
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,1))
 const lift={awd:.192,compact:.146,coupe:.138,sedan:.149,cross:.171}[carId]
 const lip=.647+lift*(.647-.195)/.475
 for(const side of [-1,1]){
   function depth(y){
     ray.ray.origin.set(.08*side,y,-3)
     const hit=ray.intersectObject(mesh,false)[0]
     assert.ok(hit && hit.distance<1.1)
     return hit.distance
   }
   // Cast between horizontal slats to measure the back of the duct.
   const reveal=Math.max(...[.02,.025,.03,.035,.04].map(d=>depth(lip-d)))-depth(lip)
   assert.ok(reveal>.019 && reveal<.05,JSON.stringify({carId,side,reveal}))
 }
})

test("Driver navigation glass clears the dash and sits against the raked backing", async()=>{
  const {routeScreen}=await import('./navigator.js')
  const {chassis,mounts}=vehicle()
  const doc=globalThis.document
  try{
    globalThis.document={createElement:()=>({getContext:()=>({})})}
    routeScreen(chassis)
  }finally{globalThis.document=doc}
  const lcd=chassis.getObjectByName('Navigator')
  const shell=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
  chassis.userData.cutaway(1)
  chassis.updateMatrixWorld(true)
  for(const x of [-.061,0,.061])for(const y of [-.061,0,.061]){
    const eye=mounts[1].position
    const target=lcd.localToWorld(new T.Vector3(x,y,0))
    const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize())
    const gap=ray.intersectObject(shell,false)[0]?.distance-eye.distanceTo(target)
    assert.ok(gap>.001 && gap<.005,JSON.stringify({carId,x,y,gap}))
  }
})

test("Driver cutaway retains continuous floor-to-roof side hoops and both inner doors",()=>{
  const {chassis}=vehicle()
  chassis.userData.cutaway(1)
  chassis.updateMatrixWorld(true)
  const shell=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
  const {position:p,finish}=shell.geometry.attributes
  // Weld position duplicates from the flat-shaded nonindexed body batch.
  // Look for contiguous metal triangles from front foot through crown
  // to rear foot. Independent rods ending in the air cannot pass.
  const links=new Map(),vertices=new Map()
  for(let i=0;i<shell.geometry.drawRange.count;i+=3){
    if(finish.getZ(i)<.7)continue
    const keys=[i,i+1,i+2].map(j=>{
      const v=new T.Vector3().fromBufferAttribute(p,j)
      const key=v.toArray().map(n=>n.toFixed(5)).join()
      vertices.set(key,v)
      if(!links.has(key))links.set(key,new Set())
      return key
    })
    for(const a of keys)for(const b of keys)links.get(a).add(b)
  }
  for(const side of [-1,1]){
    const feet=[...vertices].filter(([,v])=>v.x*side>.60&&v.y<.25&&Math.abs(v.z+.507)<.035)
    const connected=feet.some(([key])=>{
      const seen=new Set([key])
      for(const k of seen)for(const n of links.get(k))seen.add(n)
      const points=[...seen].map(k=>vertices.get(k))
      return points.some(v=>v.y>1.28&&side*v.x>.47)&&
        points.some(v=>v.y<.25&&side*v.x>.60&&Math.abs(v.z-.84-stretch)<.04)
    })
    assert.ok(connected,carId+" side "+side)
    // Probe outward beyond the seat, which can obscure the door in the short coupe.
    for(const z of [-.14,.12,.41]) {
      const ray=new T.Raycaster(new T.Vector3(.64*side,.704,z),new T.Vector3(side,0,0))
      const hit=ray.intersectObject(shell,false)[0]
      assert.ok(hit&&hit.point.x*side>.60&&hit.point.x*side<.73,JSON.stringify([carId,z,hit?.point]))
    }
  }
})

test('cutting deeper openings cannot move the deck, belt, roof or camera mounts',()=>{
 const original=vehicle(),cut=vehicle(false,null,false,.024)
 const shell=v=>v.chassis.children.find(o=>o.geometry?.attributes.position.count>5000).geometry.attributes.position
 const a=shell(original),b=shell(cut)
 assert.equal(a.count,b.count)
 const affected=new Set()
 for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
   assert.equal(b.getX(i),x)
   assert.equal(b.getZ(i),z)
   if(b.getY(i)===y)continue
   const centre=z<0?-1.16:rearAxle
   assert.ok(Math.abs(z-centre)<.46 && Math.abs(x)>1 && y<.86 && b.getY(i)<.89)
   if(b.getY(i)-y>.023)affected.add(Math.sign(x)*(z<0?1:2))
 }
 assert.equal(affected.size,4)
 for(const i of [1,2]){
   assert.deepEqual(cut.mounts[i].position.toArray(),original.mounts[i].position.toArray())
   assert.deepEqual(cut.mounts[i].quaternion.toArray(),original.mounts[i].quaternion.toArray())
 }
})

test('continuous upper pressing has no eyebrow above the bonnet',()=>{
 const {chassis}=vehicle()
 const body=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
 const sample=(x,z)=>{
   ray.ray.origin.set(x,1.18,z)
   const p=ray.intersectObject(body)[0]?.point
   assert.ok(p)
   return p.y
 }
 for(const sign of [-1,1]){
   const h=sample(.695*sign,-1.16)
   const centre=sample(.12*sign,-1.16)
   assert.ok(h-centre<.085,JSON.stringify({carId,h,centre}))
   for(let j=0;j<26;j++){
     const z=-1.51+j*.025
     const delta=sample(sign*.695,z+.025)-sample(sign*.695,z)
     assert.ok(delta>-.005 && delta<.009,JSON.stringify({carId,z,delta}))
   }
 }
})

test('lower liner closes the view into the nose and sill at both axles',()=>{
 const {chassis}=vehicle()
 const shell=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
 shell.material.side=T.DoubleSide
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1))
 for(const axle of [-1.16,1.39+stretch])for(const side of [-1,1]){
   for(const y of [.27,.32,.37])for(const x of [.84,.865,.88]){
     ray.ray.origin.set(side*x,y,axle)
     const d=ray.intersectObject(shell)[0]?.distance
     assert.ok(d>.4&&d<.50,JSON.stringify({carId,x,y,side,axle,d}))
   }
 }
})

test("rear aero has paired slim webs under the blade and clear space between them",()=>{
  const {chassis}=vehicle()
  chassis.updateMatrixWorld()
  const [x,y,z,top]={
    awd:[.514,1.47,1.56,1.502],compact:[.528,1.503,1.446,1.555],
    coupe:[.598,1.2,1.84,1.30],sedan:[.619,1.19,1.84,1.288],
    cross:[.68,1.25,1.815,1.347]
  }[carId]
  const ray=new T.Raycaster(new T.Vector3(-1,y,z+stretch),new T.Vector3(1,0,0))
  const hits=ray.intersectObject(chassis).map(hit=>hit.point.x)
  for(const side of [-1,1]){
    assert.ok(hits.some(value=>Math.abs(value-side*x)<.034),carId+" missing pedestal")
    const down=new T.Raycaster(new T.Vector3(side*x,2,z+stretch),new T.Vector3(0,-1,0))
    assert.ok(Math.abs(down.intersectObject(chassis)[0].point.y-top)<.035)
  }
  assert.ok(hits.every(value=>Math.abs(value)>x-.034))
})

if(carId==='awd')test('Rally hatch blade covers both supports across the leading and trailing slopes',()=>{
  const {chassis}=vehicle()
  chassis.updateMatrixWorld()
  for(const side of [-1,1])for(const z of [1.517,1.53802,1.56,1.61,1.659]){
    const expected=z<=1.53802?1.473+.019*(z-1.495)/.04302:1.492+.052*(z-1.53802)/.19598
    const down=new T.Raycaster(new T.Vector3(side*.514,2,z),new T.Vector3(0,-1,0))
    assert.ok(Math.abs(down.intersectObject(chassis)[0].point.y-expected)<.001)
  }
})

if(carId==='coupe')test('Vector cooler mouths return behind both quarter lips at three heights',()=>{
  const {chassis}=vehicle()
  chassis.updateMatrixWorld()
  for(const s of [-1,1])for(const y of [.4,.6,.8]){
    const reach=z=>s*new T.Raycaster(new T.Vector3(2*s,y,z),new T.Vector3(-s,0,0)).intersectObject(chassis)[0].point.x
    assert.ok(reach(.51)-reach(.48)>.14)
    assert.ok(reach(.48)>.82 && reach(.51)<1.045)
    // The dark inner wall must never reappear through the painted return.
    for(let i=0;i<=10;i++){
      const ray=new T.Raycaster(new T.Vector3(2*s,y+.015,.51+i*.005),new T.Vector3(-s,0,0))
      const hit=ray.intersectObject(chassis)[0]
      assert.ok(hit.object.geometry.attributes.color.getX(hit.face.a)>.3)
    }
  }
})

if(carId==='compact')test('Mistral twin feeds sit inboard of the clamshell and behind the leading rim',()=>{
  const {chassis}=vehicle()
  chassis.updateMatrixWorld()
  for(const s of [-1,1]){
    const x=(y,z)=>s*new T.Raycaster(new T.Vector3(2*s,y,z),new T.Vector3(-s,0,0)).intersectObject(chassis)[0].point.x
    for(const y of [.52,.62,.72]){
      assert.ok(x(y,.75)-x(y,.69)>.09)
      assert.ok(x(y,.69)>.85)
    }
    const depth=y=>new T.Raycaster(new T.Vector3(s*.795,y,0),new T.Vector3(0,0,1)).intersectObject(chassis)[0].point.z
    assert.ok(depth(1.29)-depth(1.37)>.04)
    assert.ok(depth(1.29)<1)
  }
})

if(carId==='sedan')test('Boreal rear liner remains below the painted shoulders',()=>{
  const {chassis}=vehicle()
  const body=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
  body.material.side=T.DoubleSide
  for(const side of [-1,1])for(const dz of [-.03,0,.03]){
    const ray=new T.Raycaster(new T.Vector3(side*.95,1.3,1.39+stretch+dz),new T.Vector3(0,-1,0))
    const hits=ray.intersectObject(body,false)
    assert.ok(hits[0]?.point.y>1.032)
  }
})

if(carId==='cross')test('Apex rear bridge has a sealed lower step and open upper slot',()=>{
  const {chassis}=vehicle()
  chassis.updateMatrixWorld()
  const shell=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
  shell.material.side=T.DoubleSide
  for(const x of [-.6,0,.6]){
    const ray=new T.Raycaster(new T.Vector3(x,1.13,3),new T.Vector3(0,0,-1))
    const rear=()=>ray.intersectObject(shell,false)[0]?.point.z??0
    assert.ok(rear()>1.94)
    ray.ray.origin.y=1.237
    assert.ok(rear()<1.78)
    ray.ray.origin.y=1.346
    assert.ok(rear()>1.88)
  }
})

if(carId==='cross')test('both Apex bumper returns cover the joint from chin to lamp',()=>{
  const {chassis}=vehicle()
  const shell=chassis.children.find(o=>o.geometry?.attributes.position.count>5000)
  shell.material.side=T.DoubleSide
  for(const side of [-1,1]){
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(-side,0,0))
    for(const y of [.34,.45,.6,.71,.8])for(const mm of [1815.5,1816,...Array.from({length:41},(_,i)=>1960+i)]){
      ray.ray.origin.set(side*2,y,-mm/1000)
      const hit=ray.intersectObject(shell,false)[0]
      assert.ok(hit&&hit.point.x*side>.83,JSON.stringify({side,y,mm,x:hit?.point.x}))
    }
  }
})
