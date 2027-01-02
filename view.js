import {sunlightField,penumbra} from './canopyLight.js'
import {placement} from './recovery.js'
import {spring,droop} from './spring.js'
import {boards,routeScreen} from './navigator.js'
import {meadow} from "./meadow.js"
import {treeline,skerry} from './groves.js'
import {valleyFloor} from "./valleyFloor.js"
import {terrainQueue} from './stream.js'
import {adaptiveRelief} from './relief.js'
import {collectFilm} from './roadFilm.js'
import {mineralBase,packRGB} from './terrainBuffers.js'
import {windshield} from './windshield.js'
import {cluster,speedAngle,tachAngle} from './cluster.js'
import {skyline} from './sunlight.js'
import {treadRise} from './footprint.js'
import {scree} from './scree.js'
import {poolReturn,pavement,roadU,surfaceTile,roadMaterial,wear} from './road87.js'
import {packer} from './index53.js'
import {grounding as packed,compatible} from './packed52.js'
import {stageProbe} from './finishes.js'
import {grounding} from './ground51.js'
import {cutProfile,rockPlane,rockUV,limestone,bedrock,bedding,packBeds} from './fracture.js'
import {mobile39,bake39,bankLighting} from './mobile39.js'
import {graphics,ratio} from './resolution.js'
import {CameraRig} from './camera.js'
import {crew} from './crew.js'
import {trails} from './particles.js'
import {horizon,valley,ranges,basinMist} from './horizon.js'
import {rain,water,minutes} from './weather.js'
import {aggregate} from './finishes.js'
import {growth as canopy} from "./canopy.js"
import {growth as legacyGrowth,habitat,verge,exposed} from "./woodland.js"
import {section,footing} from "./geology.js"
import {strip} from "./falke.js"
import {falke} from "./stage.js"
import {terminal,guarded,cutting,bank,bankHeight,beam,railDistances,railUV,postUV} from "./verge.js"
import {stone,lift,railFace} from "./obstacle.js"
import {ratio as rackRatio} from "./rack.js";
import { vehicle } from "./vehicle.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  lake,
  sierra,
  rocks,
  rut,
  road,
  point,
  notes,
  splits,
  cos,
  sin,
  abs,
} from "./stage.js";
export function scene(canvas,showroom=false,shared={}) {
  const renderer = shared.renderer ??= new T.WebGLRenderer({ canvas, antialias: false });
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(63, 1, 0.05, 1500);
  const growth=new URLSearchParams(location.search).has("canopy")?canopy:legacyGrowth
  const requested=new URLSearchParams(location.search).get("quality")
  const profile=()=>[innerWidth,innerHeight,devicePixelRatio,navigator.hardwareConcurrency,navigator.deviceMemory,matchMedia('(pointer: coarse)').matches].join('/')
  let saved,autoSeed,profileId=profile()
  if(showroom&&!requested)try{
    saved=JSON.parse(localStorage.getItem('feuerAutoV1'))
    if(saved?.profile===profileId&&Date.now()-saved.time<604800000)autoSeed=saved.level
  }catch{}
  const {small:lean,observe,idle,capacity,verified}=shared.auto ??= graphics({preset:requested,seed:autoSeed,coarse:matchMedia("(pointer: coarse)").matches,
    cores:navigator.hardwareConcurrency,memory:navigator.deviceMemory,dpr:devicePixelRatio})
  const mobile=requested==="mobile"
  const quality=lean?"low":requested==="detail"?"detail":"balanced"
  let budget=observe(0)
  // The browser retains the last presented canvas until it is redrawn or resized.
  let stationary = null;
  const invalidate = () => { stationary = null; observe(0); };
  function resize() {
    const key=profile()
    if(key!==profileId){autoSeed=undefined;profileId=key}
    invalidate();
    const pixel=ratio(innerWidth,innerHeight,budget.scale)
    if(canvas.width!==Math.floor(innerWidth*pixel)||canvas.height!==Math.floor(innerHeight*pixel))
      renderer.setDrawingBufferSize(innerWidth,innerHeight,pixel)
    cam.aspect = innerWidth / innerHeight;
    cam.fov = cam.aspect < 1 ? 77 : 60;
    cam.updateProjectionMatrix();
  }
  resize();

  const cloud=falke&&(rain||new URLSearchParams(location.search).get("sky")==="overcast")
  const saturation=falke&&rain?road.map(p=>Math.min(1,water(p,p.s,p.width+3,true).film/.92)):null
  world.fog = falke ? valley(cloud,lean) : new T.FogExp2(
    basinMist(lake,sierra),
    lake ? 0.007 : 0.0048,
  );
  const skyLight=new T.HemisphereLight(cloud?0xdceeff:falke?0xc4ddff:0xddeaff, 0x987864, cloud?2.65:falke?1.86:1.67);world.add(skyLight);
  const sun = new T.DirectionalLight(cloud?0xedeff8:0xffdda9, cloud?1.02:falke?3.55:2.68);
  sun.position.set(-80, lake ? 48 : falke ? 54 : 70, -45);
  world.add(sun);
  const sky = document.createElement("canvas");
  sky.width = 4;
  sky.height = 512;
  const c = sky.getContext("2d"),
    g = c.createLinearGradient(0, 0, 0, 512);
  (falke?(cloud?["#758b9d","#aebdc7","#d2dadc","#c5d0d2","#9caeb9"]:["#3979a5","#87b3ce","#f8dbb6","#ffdbaf","#a8aaba"]):sierra
    ? ["#256da2", "#61b4d6", "#ffe6ae", "#f2aa64", "#b56546"]
    : lake
      ? ["#342857", "#ab6082", "#ffc68a", "#ea7d71", "#713068"]
      : ["#327490", "#78aeb5", "#ffbe91", "#ffdcac", "#ea8562"]
  ).forEach((v, i) => g.addColorStop(i * 0.22, v));
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 512);
  world.background = new T.CanvasTexture(sky);
  world.background.colorSpace = T.SRGBColorSpace;
  let seed = sierra ? 4085 : lake ? 1819 : 772;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grain = document.createElement("canvas");
  grain.width = grain.height = 128;
  const ink = grain.getContext("2d");
  mineralBase(ink,rand)
  for (let i = 0; i < 330; i++) {
    ink.fillStyle = i % 3 ? "#625c53" : "#fff9db";
    ink.fillRect(rand() * 128, rand() * 128, rand() * 2 + 0.6, 1.4);
  }
  // Tileable mineral mottling beneath the chips. Keep the placement seed independent.
  const pixels = ink.getImageData(0, 0, 128, 128);
  for (let i = 0; i < 16384; i++) {
    const x = ((i % 128) * Math.PI) / 64,
      y = ((i >> 7) * Math.PI) / 64;
    const n =
      14 * sin(x * 2 + sin(3 * y)) * cos(y + x) +
      10 * cos(6 * y + 3 * x + sin(7 * x)) +
      8 * sin(11 * x - 8 * y);
    for (let c = 0; c < 3; c++) pixels.data[4 * i + c] += n;
  }
  ink.putImageData(pixels, 0, 0);
  // Fine aggregate with a light-facing facet. No extra material or texture fetch.
  for (let i = 0; i < 410; i++) {
    const x = (i * 47) % 128,
      y = (i * i * 7 + i * 19) % 127,
      r = 0.26 + 1.24 * (0.5 + 0.5 * sin(i * 1.79)) ** 5;
    ink.fillStyle = "rgba(44,32,21,0.46)";
    ink.beginPath();
    ink.ellipse(x, y, r * 1.5, r, i, 0, Math.PI * 2);
    ink.fill();
    ink.fillStyle = "rgba(255,244,212,0.7)";
    ink.fillRect(x - r, y - r, r, 0.7);
  }
  const staticMat=aggregate(ink,quality,falke&&rain);
  const vergeCover=meadow(world,staticMat,at,falke&&rain)
  let batch = [],
    chunks = [];
  const pack=falke&&new URLSearchParams(location.search).has('indexed')?packer():null
  function blocksFor(pos){
    const blocks=[]
    for(let start=0;start<pos.count;start+=768){
      const limit=Math.min(start+768,pos.count)
      const box=new T.Box3().setFromArray(pos.array.subarray(start*3,limit*3))
      blocks.push({start,limit,box:box.expandByScalar(.05)})
    }
    return blocks
  }
  const clip=new T.Frustum(), vp=new T.Matrix4()
  // World-space triangle batches. Trim only contiguous, wholly invisible ends.
  function trimTerrain(camera) {
    camera.updateWorldMatrix(true,false)
    clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const chunk of chunks){
      const {mesh,fine}=chunk
      if(!mesh.visible)continue
      const g=mesh.geometry, pos=g.attributes.position
      const end=fine?g.drawRange.count:(g.index?.count??pos.count)
      if(!chunk.blocks)chunk.blocks=blocksFor(pos)
      const b=chunk.blocks
      let i=0,j=b.length-1
      while(i<=j&&!clip.intersectsBox(b[i].box))i++
      while(j>=i&&(b[j].start>=end||!clip.intersectsBox(b[j].box)))j--
      if(i>j)mesh.visible=false
      else g.setDrawRange(b[i].start,Math.min(end,b[j].limit)-b[i].start)
    }
  }
  // Shader closures and inactive LODs are not visible to scene traversal.
  const resources=new Set([world.background])
  const baked=mobile&&mobile39(staticMat.map,world.fog)
  const fractured=falke && new URLSearchParams(location.search).has("fracture")
  if(falke){
    const tile=limestone(ink)
    resources.add(tile)
    if(lean)packBeds(staticMat,baked,tile)
    else bedrock(staticMat,tile)
  }
  const relief=lean&&!mobile&&requested!=="low"?adaptiveRelief(staticMat,falke&&rain,resources):null
  const roadDetail=falke&&!lean
  if(roadDetail){
    const lanes=surfaceTile()
    resources.add(lanes)
    pavement(staticMat,lanes)
  }
  const forest=(!pack&&!sierra&&((!requested&&devicePixelRatio>=1.3)||requested==='detail'))?sunlightField(sun.position,falke?0:lake?3:4):null
  let strength=0
  const pass=!lake&&!falke&&!sierra
  const bankStone=new T.Color(0x695a41)
  const smoothBank=(pass||lake)&&bankLighting(sun,skyLight,(t,side)=>
    bank(t,side).map(([d,h])=>new T.Vector3(...at(road[t],side*d,h))),
    Math.floor((road.length-1)/2)*2)
  function flush(atS) {
    let fine=0
    if(batch.detail){
      const [v,c,u]=batch.detail
      fine=v.length/3
      const detail=new T.BufferGeometry()
      detail.setAttribute("position",new T.Float32BufferAttribute(v,3))
      detail.setAttribute("color",new T.Float32BufferAttribute(c,3))
      detail.setAttribute("uv",new T.Float32BufferAttribute(u,2))
      batch.push(detail)
    }
    const geo = mergeGeometries(batch);
    // Flat surface lighting derives face normals from screen derivatives.
    geo.deleteAttribute("normal");
    if(baked&&atS)bake39(geo,sun,skyLight)
    const colors = geo.attributes.color.array;
    geo.setAttribute("color",new T.BufferAttribute(packRGB(colors),3,true))
    let blocks
    if(pack&&atS){
      blocks=blocksFor(geo.attributes.position)
      pack(geo)
      geo.computeBoundingSphere()
    }
    const mesh = new T.Mesh(geo, baked&&atS?baked:staticMat);
    world.add(mesh);
    if (atS) {
      const sections=forest?[]:null
      let start=0
      if(forest)for(const piece of batch){
        const {count}=piece.attributes.position
        if(piece.userData.ground)for(const [a,b] of piece.userData.ground)sections.push([start+a,start+b,piece.userData.station])
        start+=count
      }
      chunks.push({mesh,atS,fine,blocks,sections})
    }
    batch = [];
  }
  // Three irregular courses of bedrock. Folded edges catch the sun while the
  // recessed seam remains in shade. 28 faces replace each 36-face boulder.
  function outcrop(verts, uv, colors, t, side, d, height, length, yaw) {
    const angle = yaw,
      [x, y, z] = at(road[t], side * d, height * 0.42);
    const levels = [
      [-1, 1, 0.54],
      [0.04, 0.84, 0.61],
      [0.16, 1, 1.08],
      [1, 0.65, 1.28],
    ];
    const profile=cutProfile(t,side,sierra)
    const rings = levels.map(([h, r, tone], k) =>
      Array.from({ length: 4 }, (_, j) => {
        const a = (Math.PI * (j + 0.5)) / 2;
        const [width,offset]=profile(k,j)
        const scale = width * r * (1 + 0.16 * sin(t * 3 + j * 7 + k * 0.74));
        const u = cos(a) * scale * (sierra ? 1.46 : 2.65) + side * h * 0.29;
        // Offset each desert spur along the cut without touching the hazard line.
        const v = sin(a) * scale * length + (sierra ? 1.12 * sin(t * 3.83) : 0);
        const lift =
          height *
          (h + offset +
            (sierra ? Math.max(0, h) * 0.33 * sin(t * 0.37 + j * 1.3) : 0) +
            0.17 * sin(t * 0.47 + j) +
            0.1 * cos(a + t * 0.22));
        return {
          point: [
            x + cos(angle) * u + sin(angle) * v,
            y + lift,
            z - sin(angle) * u + cos(angle) * v,
          ],
          tint: tone * (0.94 + 0.14 * sin(t * 0.28 + j * 4) + 0.17 * sin((y + lift) * 1.82 + v * .28 + x * .17)),
        };
      }),
    );
    const stone = new T.Color(sierra ? 0xa7482e : 0x776e69).lerp(
      new T.Color(sierra ? 0xebac76 : 0xc0b9ae),
      0.31 + 0.29 * cos(t * 0.26),
    );
    function tri(...corners) {
      const axis=rockPlane(corners[0].point,corners[1].point,corners[2].point)
      for (const { point, tint } of corners) {
        verts.push(...point);
        uv.push(...rockUV(point,axis));
        colors.push(stone.r * tint, stone.g * tint, stone.b * tint);
      }
    }
    for (let k = 1; k < rings.length; k++)
      for (let j = 0; j < 4; j++) {
        const a = rings[k - 1],
          b = rings[k],
          m = (j + 1) % 4;
        tri(a[j], b[j], a[m]);
        tri(b[j], b[m], a[m]);
      }
    for (const a of [rings[0], rings[3]]) {
      tri(a[0], a[1], a[2]);
      tri(a[2], a[3], a[0]);
    }
  }
  function solid(shape, color, x, y, z, angle = 0, post = false) {
    if(post)postUV(shape.attributes)
    shape.deleteAttribute("normal");
    const geo = shape.index ? shape.toNonIndexed() : shape;
    if (!post && geo.attributes.uv) {
      const uv = geo.attributes.uv;
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, uv.getX(j) * 2, uv.getY(j) * 2);
    }
    geo.rotateY(angle);
    geo.translate(x, y, z);
    const rgb = new T.Color(color),
      colors = [];
    const pos = geo.attributes.position;
    const foliage =
      shape.type === "IcosahedronGeometry" || shape.type === "ConeGeometry";
    for (let i = 0; i < pos.count; i++) {
      const lift = pos.getY(i) - y;
      const shade = foliage
        ? Math.min(
            1.44,
            Math.max(
              0.42,
              0.91 + 0.33 * lift + 0.21 * sin(pos.getX(i) * 3 + pos.getZ(i)),
            ),
          )
        : 1;
      colors.push(rgb.r * shade, rgb.g * shade, rgb.b * shade);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    batch.push(geo);
  }
  function at(p, d, h = 0) {
    return [
      p.x + d * cos(p.a),
      p.h + rut(p, d) + h + d * p.bank,
      -p.y + d * sin(p.a),
    ];
  }
  const distances=railDistances(at)
  const landscape=valleyFloor(world,staticMat.map)
  const box = (w, h, l) => new T.BoxGeometry(w, h, l);
  // Preserve the original three samples per distant peak on all stages.
  for(let i=0;i<120;i++)rand()
  const peaks=falke?horizon(cloud):ranges(lake,sierra)
  world.add(peaks)
  // Distant valleys extend below the horizon so the sky cannot show under a bank.
  const basin = new T.Mesh(
    new T.PlaneGeometry(2300, 2300).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x60556a, fog: false }),
  );
  basin.position.y = -34;
  if (lake) world.add(basin);
  peaks.renderOrder=1000
  // Extend the grid behind the car so the chase camera never sees through it.
  solid(box(32, 1, 14), lake ? 0x997557 : 0x515060, 0, road[0].h - 0.59, 6.9);
  // Project crowns toward the ground along the sun vector once per stage.
  // Use neighbouring stations as spatial bins, including across mesh boundaries.
  const stands = new Map(),
    shade = Array.from({ length: road.length }, () => []);
  if (!sierra)
    for (let i = 0; i < road.length - 2; i += 2) {
      if (lake && i >= 764 && i < 1042) continue;
      for (const side of [-1, 1]) {
        const p = road[i],
          density = falke?habitat(i,side).density:
            (lake ? 0.48 : p.gravel ? 0.15 : 0.58) + 0.2 * sin(i / 29 + side);
        if (rand() > density) continue;
        // Open verges keep irregular groves on the outer surveyed bench.
        const open=!guarded(i,side),seed=rand()
        const d = side * (open?treeline(i,side,seed):8.6+seed*5.5),
          h = falke?(5+rand()*8)*(1-.35*habitat(i,side).exposure):4 + rand() * 7,
          base = falke?footing(i,side,abs(d)):
            bankHeight(i,side,abs(d));
        if(falke&&base>1.35) continue;
        // Keep the stand RNG stable while opening accessible meadows.
        if(open && sin(i*.033+side)+.52*cos(i*.078)+.6*cos(i*.011-side)<-.42)continue;
        stands.set(i + side * 0.5, { d, h, base });
        const [x,Y,z]=at(p,d,base);
        const field=forest&&falke&&habitat(i,side)
        const reach = (h * 0.76+base) / sun.position.y;
        const crown = {X:x,Y,Z:z,h,broad:field&&field.wet>.46&&field.exposure<.69,
          x: x - reach * sun.position.x,
          z: z - reach * sun.position.z,
          r: 3 + h * 0.24,
        };
        for (
          let j = Math.max(0, i - 24);
          j <= Math.min(i + 24, road.length - 1);
          j += 2
        )
          shade[j].push(crown);
      }
    }
  const ridge=skyline(sun.position)
  const built=new Set()
  function prepareRim(block){
    if(block<0||built.has(block))return
    built.add(block)
    for(const side of [-1,1]){
      let last
      for(let t=block*80;t<=block*80+80&&t<road.length;t+=2){
        const [d,h]=section(t,side)[7]
        const tip=at(road[t],side*d,h)
        if(last)ridge.edge(last,tip,t-1)
        last=tip
      }
    }
  }
  function undergrowth(t,side,d){
    let shade=0
    for(const delta of [-2,0,2]){
      const stand=stands.get(t+delta+side*.5)
      if(!stand)continue
      const spread=3.7+.1*stand.h
      const x=(abs(stand.d)-d)/spread
      shade=Math.max(shade,(1-x*x-delta*delta*.18)*.48)
    }
    return 1-shade
  }
  function light(x, z, t) {
    let occlusion = 0;
    for (const tree of shade[t]) {
      const dx = x - tree.x,
        dz = z - tree.z;
      occlusion = Math.max(
        occlusion,
        1 - (dx * dx + dz * dz) / (tree.r * tree.r) + .12*sin(2.5*x+z)*cos(z*1.4),
      );
    }
    return 1 - (cloud?.19:.49) * Math.min(1,occlusion);
  }
  function terrain(begin,end,partial=false){
  for (let i=begin;i<end;i+=2){
    const p = road[i],
      q = road[i + 2],
      w = p.width;
    const verts = [],
      colors = [],
      uv = [];
    function band(a, b, col, h = 0, j = h, wear = false) {
      const rgb = new T.Color(col).multiplyScalar(0.96 + rand() * 0.08);
      let corner = 0;
      for (const v of [
        at(p, a, h),
        at(p, b, j),
        at(
          q,
          a + Math.sign(a) * (abs(a) > 2 && abs(a) < 7.9 ? q.width - w : 0),
          h,
        ),
        at(
          q,
          a + Math.sign(a) * (abs(a) > 2 && abs(a) < 7.9 ? q.width - w : 0),
          h,
        ),
        at(p, b, j),
        at(
          q,
          b + Math.sign(b) * (abs(b) > 2 && abs(b) < 7.9 ? q.width - w : 0),
          j,
        ),
      ]) {
        verts.push(...v);
        uv.push(v[0] / 6, v[2] / 6);
        const d = [a, b, a, a, b, b][corner];
        const t = [i, i, i + 2, i + 2, i, i + 2][corner++];
        let level = light(v[0], v[2], t);
        if (wear) {
          // Fade into wheel grooves using shared vertex coordinates at section seams.
          const [x, , z] = v;
          const fleck = sin(1.6 * x + 0.77 * z) * cos(z * 0.41 - x * 0.26);
          const along = sin(0.12 * x + 0.22 * z);
          const strength = 0.58 + 0.28 * along + 0.22 * fleck;
          const track = abs(d);
          const depth = Math.max(0, 1 - abs(track - 0.92) * 2);
          const shade = (1 - depth * strength * 0.58) * (1 + 0.09 * fleck);
          level *= shade;
        } else if (
          sierra &&
          !p.gravel &&
          h === 0 &&
          abs(a) <= w &&
          abs(b) <= w
        ) {
          // Sunlit high edge, shaded low edge.
          const light = 1 + 1.55 * d * p.bank + 1.2 * (q.h - p.h);
          const shade = Math.max(0.56, Math.min(1.45, light));
          level *= shade;
        }
        if (road[t].gravel && abs(d) <= road[t].width + 0.1) {
          // Pale compacted fines on the centre crown, loose aggregate at the margins.
          const margin = abs(d) / road[t].width;
          level *=
            1.08 -
            0.26 * margin ** 3 +
            0.09 * sin(t * 0.39 + d) * cos(t * 0.13);
        }
        colors.push(rgb.r * level, rgb.g * level, rgb.b * level);
      }
    }
    // A continuous cross-section uses the same endpoints on adjacent strips.
    function laneUV(n,k,j,d,x,z){
      if(mobile||n<3||n>12)uv.push(x/5,z/5)
      else if(roadDetail)uv.push(roadU(k,p.gravel),(i+2*j)/9)
      else uv.push(d/3.4,(i+2*j)/6)
    }
    function slope(side, section, strata=false, lanes=false, guard=false) {
      const near = section(i),
        far = section(i + 2);
      const hillside=smoothBank && !lanes && !guard && near.length===6
      for (let n = 1; n < near.length; n++) {
        for (const [j, k] of [
          [0, n - 1],
          [0, n],
          [1, n - 1],
          [1, n - 1],
          [0, n],
          [1, n],
        ]) {
          const row = (j ? far : near)[k]
          // Adjacent triangles share position and light, even at UV seams.
          if(lanes && row[3]){
            const [x,y,z,r,g,b]=row[3]
            verts.push(x,y,z)
            colors.push(r,g,b)
            laneUV(n,k,j,row[0],x,z)
            continue
          }
          const [d, h, color] = row;
          const v = at(j ? q : p, side * d, h);
          verts.push(...v);
          if(guard)railUV(uv,distances,side,i+2*j,k)
          else if(lanes)laneUV(n,k,j,d,v[0],v[2]);
          else if(strata)uv.push((i+2*j)/4.8,(v[1]*.66+d*.17)/1.24);
          else uv.push((v[0] + h * 0.61) / 5, (v[2] - h * 0.72) / 5);
          const rgb = new T.Color(color)
          if(hillside && k>=2){
            // A continuous cross-slope soil field replaces alternating
            // station tints that stretch across wide triangles.
            const bed=sin(.116*v[0]+.062*v[2]+.34*v[1])
            const seam=cos(.071*v[0]-.096*v[2]+bed)
            if(pass&&k===4)rgb.setHex(0x647142).lerp(bankStone,.34-.29*seam)
            rgb.multiplyScalar((.94+.085*bed+.065*seam)*light(v[0],v[2],i+2*j))
          }else rgb.multiplyScalar(
            (.92+.14*sin((i+j*2)*1.31+k)+.13*cos(v[0]*.27+v[2]*.38))*
            (falke?1:light(v[0],v[2],i+j*2)))
          if(lanes && lean && !mobile)rgb.multiplyScalar(wear(i+2*j,k))
          if(!falke&&!sierra&&d>road[i+2*j].width+3&&d<=15)
            rgb.multiplyScalar(undergrowth(i+2*j,side,d))
          if(falke&&rain&&!strata){
            const t=i+2*j,bed=road[t]
            const {film}=water(bed,t,d,abs(d)>bed.width)
            const cover=Math.min(1,film/.6)
            const pool=Math.min(1,film/2)
            rgb.multiplyScalar(1-.43*cover-.22*pool)
            rgb.b*=1+.26*cover
            rgb.g*=1+.06*pool
            // Diffuse sky return in the deeper portions of the wheel paths.
            if(lanes&&!mobile&&pool>.46){
              const sky=poolReturn(pool,bed,d)
              rgb.r+=sky*.6
              rgb.g+=sky*.81
              rgb.b+=sky
            }
          }
          if(falke && ((strata && k<=8)||(lanes && abs(d)>road[i+2*j].width+1))){
            const t=i+2*j,bank=j?far:near
            const offset=abs(d)-road[t].width
            const field=verge(t,strata?side:Math.sign(d),road[t].h,offset,saturation?.[t])
            const {cover,green}=field
            // Same soil and grass at the shared outer shoulder endpoint.
            const growth=cover*Math.max(0,Math.min(1,(offset-.45)/2.1))
            const shade=field.light*(strata && k===1?.52:1)
            rgb.setRGB(.17+growth*(.12-.18*green),.103+growth*(.083+.082*green),.055+.017*growth)
               .multiplyScalar(shade)
            if(strata && k>=2 && k<=7){
              const rock=exposed(bank,k,cover)
              const [u,bed,tone,oxide]=bedding(t,side,v[1],d,k)
              // Tag whole triangles only. Never interpolate between samplers.
              if(n>=3 && n<=7 && Math.max(near[7][1],far[7][1])>1){
                uv[uv.length-2]=u
                uv[uv.length-1]=bed
              }
              const l=tone*(1-.24*(saturation?.[t]??0)*(1-k/8))
              rgb.r+=rock*((.43+.11*oxide)*l-rgb.r)
              rgb.g+=rock*((.39-.056*oxide)*l-rgb.g)
              rgb.b+=rock*((.36-.14*oxide)*l-rgb.b)
            }
          }
          if(falke){
            // Direct sunlight disappears behind the rim or tree canopy.
            // Keep diffuse skylight and avoid multiplying overlapping shadows.
            const cover=Math.max(ridge.shade(v,i+2*j),(1-light(v[0],v[2],i+2*j))/(cloud?.19:.49))
            const loss=cover*(cloud?.28:.68)
            rgb.r*=1-loss
            rgb.g*=1-.84*loss
            rgb.b*=1-.54*loss
          }
          if(lanes)row[3]=[...v,rgb.r,rgb.g,rgb.b]
          colors.push(rgb.r, rgb.g, rgb.b);
        }
        if(hillside && n>=3)smoothBank(verts,colors,i,side,n)
        // Decorative chips lie inside the actual first triangle at the slope toe.
        if(fractured && strata && n===3 && near[7][1]>1 && sin(i*2.39+side)>.04){
          const [v,c,u]=batch.detail??=[[],[],[]]
          const A=at(p,side*near[2][0],near[2][1]), B=at(p,side*near[3][0],near[3][1])
          const C=at(q,side*far[2][0],far[2][1])
          const point=(x,y,r=0)=>A.map((a,k)=>a+(B[k]-a)*x+(C[k]-a)*y+(k===1?r:0))
          const moss=B[1]-A[1]<.36 && cos(i*.59)>.27
          const tip=point(.31,.24,moss?.26:.05+.034*cos(i))
          const corners=[point(.06,.12),point(.6,.08),point(.23,.64)]
          for(let f=0;f<3;f++){
            v.push(...corners[f],...corners[(f+1)%3],...tip)
            u.push(0,0,.23,.06,.12,.18)
            for(const k of [.44,.78,1.14]){
              const l=k*(.64+f*.27)
              c.push(...(moss?[.2*l,.25*l,.065*l]:[.47*l,.365*l,.28*l]))
            }
          }
        }
      }
    }
    const rock = rocks.find((b) => b.s === i);
    if (rock)
      solid(
        stone(),
        0x675950,
        ...at(p, rock.d, lift),
        i,
      );
    const dirt = new T.Color(
      sierra ? 0xc38a61 : lake ? 0xb58d6e : 0xb2987a,
    ).lerp(new T.Color(sierra ? 0xf6c691 : 0xdabf98), p.loose);
    // The opt-in baked shader retains its original world UVs and palette.
    const shoulderStart=verts.length
    if(falke&&mobile)slope(1,t=>strip(road[t]).map((d,k)=>{
      const edge=Math.abs(d)>=road[t].width
      const worn=k===5||k===9
      return [d,0,edge?(k===3||k===11?0xb59a77:0x705941):p.gravel?(worn?0x917052:0xc6a579):(worn?0x474955:0x565963)]
    }),false,true)
    else if(falke)slope(1,t=>strip(road[t]).map((d,k)=>
      [d,0,roadMaterial(road,t,k,d,p.gravel)]),false,true)
    else if (p.gravel || q.gravel) band(-0.42, 0.42, dirt);
    else band(-w, w, 0x515060);
    const ground=forest?[[0,verts.length/3]]:null
    for (const side of [-1, 1]) {
      if(!falke){
      const start=verts.length/3
      const apex = sierra && !p.gravel && side * p.bank < -0.029;
      if (p.gravel || q.gravel) {
        band(side * 0.42, side * 0.92, dirt, 0, 0, true);
        band(side * 0.92, side * 1.42, dirt, 0, 0, true);
        band(side * 1.42, side * w, dirt);
      } else
        band(side * 0.66, side * 1.17, p.gravel ? 0x805f4b : 0x494958, 0.012);
      if (!p.gravel && !q.gravel)
        band(
          side * (w - (apex ? 0.38 : 0.16)),
          side * w,
          apex && i % 8 < 4 ? 0xee4524 : 0xf7dfc5,
          0.021,
        );
      slope(side, (t) => {
        const edge = road[t].width;
        return [
          [edge, 0, road[t].gravel ? dirt : 0x92745a],
          [
            edge + 0.38 + 0.2 * sin(t * 1.6 + side),
            0,
            sierra ? 0x703923 : 0x564337,
          ],
          [edge + 1.4 + 0.52 * sin(t * 0.73), 0, sierra ? 0xb49a57 : 0x777340],
          [edge + 3, 0, sierra ? 0x887539 : 0x505732],
        ];
      });
      if(ground)ground.push([start,verts.length/3])
      }
      const water = lake && i >= 764 && i < 1042;
      if (sierra) {
        slope(side, (t) => {
          return cutting(t,side)});
      } else if (water) {
        band(side * (w + 3), side * 8, 0x56515a, 0, -1.55);
        band(
          side * 8,
          side * 104,
          i % 14 === 0 ? 0x7892ac : 0x637ba1,
          -1.55,
          -1.55,
        );
        // Red timber boathouses mark the far end of the causeway.
        if (side === 1 && (i === 982 || i === 996)) {
          const d = i === 982 ? 17 : 20;
          solid(box(5.4, 1.3, 7.4), 0x463431, ...at(p, d, -1.62), -p.a);
          solid(box(5, 3, 7), 0x99372a, ...at(p, d, 0.4), -p.a);
          for (const j of [-1, 1]) {
            solid(
              box(3.3, 0.18, 7.8).rotateZ(-j * 0.48),
              0x38404b,
              ...at(p, d + j * 1.4, 2.56),
              -p.a,
            );
            solid(
              box(0.18, 3, 7.1),
              0xe5d7af,
              ...at(p, d + j * 2.4, 0.42),
              -p.a,
            );
          }
          solid(box(3.25, 2.46, 7.04), 0x482e2a, ...at(p, d, 0.17), -p.a);
        }
        if (i % 6 === 0) {
          const island=skerry(i,side,rand())
          if(island){
            const {depth,half,trees,along}=island
            const [cx,y,cz]=at(p,side*depth,-1.55)
            const x=cx-along*sin(p.a),z=cz+along*cos(p.a)
            // Open bottom under water. Crowns penetrate the flat upper bench.
            const rock=new T.CylinderGeometry(.76,1,5,6,1,true).scale(9,1,half*1.35)
            solid(rock,0x544f42,x,y-1,z,-p.a)
            solid(new T.CircleGeometry(1,6,Math.PI/2).rotateX(-Math.PI/2).scale(9*.76,1,half*1.35*.76),0x424c38,x,y+1.5,z,-p.a)
            for(const t of trees){
              const dx=t.x*cos(p.a)-t.z*sin(p.a),dz=t.z*cos(p.a)+t.x*sin(p.a)
              solid(new T.ConeGeometry(t.radius,t.height,5,1,true),
                t.height>8?0x173f3e:0x365247,x+dx,y+1+t.height/2,z+dz,t.angle)
              if(t.height>8)solid(new T.ConeGeometry(t.radius*.82,t.height*.71,4,1,true),
                0x28493f,x+dx,y+1+t.height*.71,z+dz,t.angle+.4)
            }
          }
        }
      } else {
        const edgeStart=verts.length/3
        slope(side, (t) => {
          return falke?section(t,side):bank(t,side)},falke);
        if(ground)ground.push([edgeStart,edgeStart+24])
      }
      if (!falke && !water && i % 4 === 0) {
        // Three folded blades share the terrain buffer, with no per-blade meshes.
        const d = side * (w + 1.75 + 0.64 * sin(i * 0.83));
        const tone = new T.Color(sierra ? 0xe4bd68 : 0x9f9949);
        for (let blade = -1; blade <= 1; blade++) {
          const x = d + blade * 0.16;
          const base = at(p, x);
          verts.push(
            ...at(p, x - 0.11),
            base[0] + 0.12 * sin(p.a),
            base[1],
            base[2] - 0.12 * cos(p.a),
            ...at(
              p,
              x + blade * 0.22,
              0.34 + 0.22 * cos(i + blade) + 0.13 * sin(i * 0.12 + side),
            ),
          );
          uv.push(0, 0, 0.05, 0, 0, 0.1);
          for (const f of [0.55, 0.7, 1])
            colors.push(tone.r * f, tone.g * f, tone.b * f);
        }
      }
      const rail = side * (w + 2.96);
      if(guarded(i,side)){
      // Follow grade and banking continuously, including the outside of hairpins.
      const paint = sierra
        ? i % 12
          ? 0xd1b083
          : 0x282538
        : lake
          ? i % 20 === 0
            ? 0xffb529
            : 0x645363
          : i % 16 < 4
            ? 0xe64e27
            : 0xd5cbbb;
      slope(side, (t) => {
        return beam(t,side,paint)},false,false,true);
      if (i % 6 === 0&&!terminal(i,side))
        solid(box(0.18, 0.96, 0.18), 0x423537, ...at(p, rail, 0.45),0,true);
      }
      if (sierra) {
        const cut = side * sin(i / 122 + 0.45);
        if (guarded(i,side) && cut > 0.15 && i % 4 === 0 && sin(i * 4.1) > -0.67) {
          const h = 0.55 + 0.6 * sin(i) + cut * (3 + 1.5 * sin(i / 16));
          outcrop(
            verts,
            uv,
            colors,
            i,
            side,
            9.4 + 0.5 * sin(i),
            h,
            2.68 + 1.34 * sin(i * 0.46),
            -p.a + rand() * 0.3,
          );
        } else if (cut <= 0.15 && rand() < 0.41) {
          const d = side * (14.65 + rand() * .35),base=cutting(i,side)[6][1];
          if (i % 6 === 0) {
            const h = 1.5 + rand() * 2;
            solid(box(0.28, h + 0.6, 0.28), 0x503725, ...at(p, d, base+h * 0.45-.28));
            for (let j = -1; j <= 1; j++)
              solid(
                new T.IcosahedronGeometry(1).scale(
                  1.68,
                  0.94 + rand() * 0.6,
                  1.48,
                ),
                j === 0 ? 0x818535 : 0x515e2f,
                ...at(p, d + j * 1.05, base+h + 0.86 - abs(j) * 0.6),
                i + j,
              );
          } else
            solid(
              new T.IcosahedronGeometry(1).scale(0.91, 0.57, 0.94),
              i % 6 ? 0x918632 : 0x677546,
              ...at(p, d, base+0.12),
            );
        }
        continue;
      }
      if (water) continue;
      if (lake && guarded(i,side) && (i + side * 4) % 22 === 0) {
        const neighbour = stands.get(i + side * 0.5);
        const stagger = 0.65 * sin(i * 0.37 + side);
        const distance = (neighbour && abs(neighbour.d) < 11.5 ? 13.2 : 9.5) + stagger;
        const d = side * distance;
        const base = bankHeight(i, side, distance);
        // Bury the lower edge across the slope without lifting the crown.
        solid(box(0.28, 7.3, 0.28), 0xddd3be, ...at(p, d, base + 3.35));
        solid(
          new T.IcosahedronGeometry(1).scale(2.1, 3.4 + stagger * 0.5, 1.8),
          sin(i) > 0 ? 0xe68a28 : 0xf5bc41,
          ...at(p, d, base + 6.4),
        );
      }
      if (p.gravel && !lake) {
        const height =
          side === 1 ? 3.4 + 1.8 * sin(i * 0.051) : 1.1 + 0.6 * sin(i * 0.065);
        if (!falke && guarded(i,side) && i % 4 === 0)
          outcrop(
            verts,
            uv,
            colors,
            i,
            side,
            w + 5.9,
            height,
            3.8 + sin(i),
            -p.a + 0.13 * cos(i),
          );
        const chip = 0.045 + 0.13 * rand(), scatter=rand();
        if(falke){
          // Strip intervals 1–2 and 12–13 lie 45–140 cm off the road.
          const face=shoulderStart+(side<0?1:12)*18+(scatter<.5?0:9)
          scree(verts,colors,uv,face,chip,scatter,cloud)
        }else solid(
          new T.OctahedronGeometry(chip).scale(1.3, 0.61, 0.87),
          0x695846,
          ...at(p, side * (w + 0.4 + scatter), chip * 0.35),
        );
      }
      const stand = stands.get(i + side * 0.5);
      if(falke){
        growth(verts,colors,uv,at,p,side,stand,{...habitat(i,side),damp:saturation?.[i]},rand,batch.detail??=[[],[],[]])
        if(i%100===0&&side===1){
          solid(box(.16,1.35,.16),0xe6dfc7,...at(p,rail,.65))
          solid(box(.17,.26,.17),0xb12d16,...at(p,rail,1.15))
        }
        continue
      }
      if (stand) {
        const { d, h, base } = stand;
        solid(
          new T.CylinderGeometry(0.09, 0.22, h + 0.6, 4, 1, true),
          0x513638,
          ...at(p, d, base + h * 0.36 - 0.3),
        );
        // Uneven branch skirts break the silhouette without extra draw calls.
        const tiers = lake ? 3 : 4;
        for (let k = 0; k < tiers; k++) {
          const radius = h * (0.24 - 0.033 * k + 0.036 * sin(i * 4 + k));
          const crown = new T.ConeGeometry(radius, h * 0.54, 5, 1, true);
          const pos = crown.attributes.position;
          for (let j = 0; j < pos.count; j++) {
            if (pos.getY(j) < 0)
              pos.setY(j, pos.getY(j) + 0.09 * h * sin(i + k + (j % 5)));
          }
          const tint = new T.Color(lake ? 0x254353 : 0x164736).lerp(
            new T.Color(lake ? 0x87776b : 0x699049),
            (k / tiers) * 0.65 + 0.11 * (1 + sin(i)),
          );
          solid(
            crown.rotateY(i + k).rotateZ(0.12 * sin(i + k)),
            tint,
            ...at(p, d, base + h * (0.47 + (k * 0.68) / tiers)),
          );
        }
      }
    }
    const geo = new T.BufferGeometry();
    if(forest){geo.userData.station=i;geo.userData.ground=ground}
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));

    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    batch.push(geo);
    if(pass)signs(i,i+2)
    if (!falke && i % 80 === 78) flush(i - 39);
  }
  if(!partial&&batch.length)flush(falke?begin+39:road.length-20);
  }
  if(!falke)terrain(0,road.length-2)
  else flush()
  // Prepare strips ahead of the visibility boundary. Finish synchronously on jumps.
  const jobs=new Map()
  const queue=terrainQueue(road.length,lean?200:265)
  function disposeChunk({mesh}){world.remove(mesh);mesh.geometry.dispose()}
  function stream(s){queue.advance(s,chunks,jobs,disposeChunk,buildStrip)}
  function buildStrip(k,urgent){
      const center=k*80+39
      if(!jobs.has(k))for(let j=k-1;j<=k+1;j++)prepareRim(j)
      const job=jobs.get(k)||{i:k*80,seed:772+997*k,parts:[]}
      seed=job.seed;batch=job.parts
      const end=Math.min(k*80+80,road.length-2)
      const next=urgent?end:Math.min(end,job.i+8)
      terrain(job.i,next,true)
      if(next===end){signs(k*80,k*80+80);flush(center);jobs.delete(k)}
      else jobs.set(k,{i:next,seed,parts:batch})
      batch=[]
  }
  function signs(begin,end){
  for (const n of notes) {
    if (n.r > 60) continue;
    const side = n.dir === "R" ? -1 : 1;
    for (let j = n.start; j < n.end; j += 10) {
      if(j<begin||j>=end)continue
      const p = road[j],
        d = side * (p.width + 3);
      if(!guarded(j,side))solid(box(.09,1,.09),0x574335,...at(p,d,.45),-p.a);
      solid(box(0.09, 0.92, 1.6), 0x161e28, ...at(p, d, 1.33), -p.a);
      if(pass){
        // One folded chevron, with the same centre and tips as the five
        // overlapping bars. Batch beside its road so both cull together.
        const arrow=new T.BoxGeometry(.13,.8,.48,1,2,1)
        const v=arrow.attributes.position
        for(let i=0;i<v.count;i++)v.setZ(i,v.getZ(i)+.75*Math.abs(v.getY(i))-.2)
        solid(arrow,0xffb314,...at(p,d,1.33),-p.a)
        continue
      }
      for (let i = -2; i <= 2; i++)
        solid(
          box(0.13, 0.16, 0.48),
          0xffb314,
          ...at(p, d, 1.33 + i * 0.16).map(
            (v, k) =>
              v +
              (k === 2 ? cos(p.a) : k === 0 ? -sin(p.a) : 0) *
                (0.15 * Math.abs(i) - 0.2),
          ),
          -p.a,
        );
    }
  }
  for (const s of [14, ...splits]) {
    if(s<begin||s>=end)continue
    const p = road[s];
    for (const side of [-1, 1])
      solid(box(0.38, 5, 0.4), 0xff451c, ...at(p, side * 6, 2.5), -p.a);
    for (let j = 0; j < 24; j++)
      for (let k = 0; k < 2; k++)
        solid(
          box(0.5, 0.5, 0.4),
          (j + k) % 2 ? 0x241f2e : 0xffeedb,
          ...at({ ...p, bank: 0 }, j * 0.5 - 6.65, 4.45 + k * 0.5),
          -p.a,
        );
  }
  }
  if(!falke&&!pass){signs(0,Infinity);flush()}
  const { needles, chassis: car, tyres, wheel, mounts } = vehicle(cloud,
    stageProbe(peaks,c.getImageData(0,0,1,512).data,sierra?0xad6d3c:lake?0x67564f:0x655b4c,cloud),falke&&rain);
  const patches=Array.from({length:4},()=>({local:new T.Vector3()}))
  const hub = new T.Object3D();
  world.add(car, cam);
  const glass=falke&&rain&&!minutes&&!matchMedia('(prefers-reduced-motion: reduce)').matches?windshield(car,lean):null
  const gauges=cluster(car)
  const animate=crew(car,wheel)
  const guide=boards(world,at),navigation=routeScreen(car)
  const screen=car.userData.instrument.material
  const rear=new T.Mesh(new T.PlaneGeometry(.78,.288).translate(0,.616,2.144),screen)
  car.userData.attachPanel(rear.geometry)
  const hood=new T.Mesh(new T.PlaneGeometry(.165,.071),screen)
  hood.position.set(.135,1.057,-1.302);hood.rotation.x=-.24
  rear.name='Tailgate';hood.name='Bonnet'
  car.add(rear,hood)
  const drawTrail=trails(world,quality,Number(new URLSearchParams(location.search).get("moisture"))||0,capacity)
  const contactShade=(new URLSearchParams(location.search).has('packedShade')&&compatible()?packed:grounding)(world)
  const rig=new CameraRig()
  let parked
  const draw=(r, inside, dt, braking, countdown=false,timestamp,look,orbit) => {
    if(rig.owner!==r||rig.body!==r.sim?.body||rig.time!==r.time)rig.tick(r,dt||1/120)
    // Keep prefetch running and ignore idle RAFs in the driving resolution budget.
    if(falke)stream(r.s)
    if(countdown && stationary?.run===r && stationary.view===inside &&
       !(inside===1 && (look?.yaw || look?.pitch || stationary.turned)) && stationary.brake===!!braking && stationary.manual===r.manual){
      if(timestamp!==undefined&&!document.hidden)idle(timestamp)
      return
    }
    const preview=orbit!==undefined
    const next=observe(countdown?0:dt,preview)
    if(showroom&&!requested&&verified()&&next.level!==autoSeed){
      autoSeed=next.level
      try{localStorage.setItem('feuerAutoV1',JSON.stringify({profile:profileId,time:Date.now(),level:autoSeed}))}catch{}
    }
    if(next!==budget){budget=next;resize()}
    if(forest&&(strength||budget.level===8||requested==="detail")){
      const delta=Math.min(.075,dt||0)*2
      strength=budget.level===8||requested==='detail'?Math.min(1,strength+delta):Math.max(0,strength-delta)
      // Prepare at most one visible strip per draw, closest first. Spend no
      // CPU on per-frame shading after demotion. Colour bytes are reversible.
      let closest,range=152
      if(strength)for(const strip of chunks){
        const distance=Math.abs(strip.atS-r.s)
        if(strip.shade===undefined&&distance<range){closest=strip;range=distance}
      }
      if(closest)closest.shade=penumbra(closest.mesh.geometry,closest.sections,shade,forest,cloud)
      for(const strip of chunks)strip.shade?.(strength)
      if(!falke&&!strength)wheel.material.color.setRGB(1,1,1)
    }
    relief?.(budget.level)
    vergeCover(r.s,dt,budget.level===8)
    for (const { mesh, atS, fine } of chunks) {
      if(fine)mesh.geometry.setDrawRange(0,(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)-(abs(atS-r.s)>budget.detail?fine:0))
      mesh.renderOrder = abs(atS - r.s);
      mesh.visible = mesh.renderOrder < (lean&&falke?200:265);
      // Route distance hides the opposite leg of a switchback. Include
      // nearby return legs too, then trim only fully off-camera blocks.
      if(pass&&!mesh.visible){
        const a=road[Math.floor(r.s)],b=road[atS]
        if(a&&b)mesh.visible=(a.x-b.x)**2+(a.y-b.y)**2<265**2
      }
    }
    // Park on the same terrain and static strut equilibrium as recovery.
    // Leave the timed rigid body and its contact history untouched.
    if(preview && parked===undefined)parked=placement(r.sim,r.wheels,0)
    const pose=preview&&parked?{height:parked.x.y-.64,pitch:parked.pitch,roll:parked.roll}:r.pose
    const p = point(r.s),
      [lf, lr, rf, rr] = r.wheels;
    const axlePitch = (lf.body + rf.body - lr.body - rr.body) / 5.1,
      height = pose?.height ?? (lf.body + rf.body) / 2 - 1.16 * axlePitch,
      pitch = pose?.pitch ?? axlePitch + 0.004 * r.ax,
      roll =
        pose?.roll ??
        (rf.body + rr.body - lf.body - lr.body) / 3.2 + 0.009 * r.ay;
    tyres.visible = !inside
    if (!inside) {
      r.wheels.forEach((w, i) => {
        // Solve local hub height after chassis pitch and roll.
        const y =
          preview&&parked ? 1.015-parked.travel[i] : w.travel != null
            ? 0.64 + 0.375 - (r.rig ? r.hubTravel(w, patches[i]) : w.travel)
            : (0.375 +
                w.ground -
                height -
                w.side * sin(roll) * cos(pitch) -
                w.forward * sin(pitch)) /
              (cos(roll) * cos(pitch));
        const patch=patches[i]
        if(preview&&parked){
          patch.load=spring(droop-parked.travel[i])
          patch.hit=parked.hits[i]
          patch.local.copy(patch.hit.normal)
        }else patch.load=w.load
        patch.delta=w.delta
        const rise=r.rig && patch.hit ? treadRise(w,patch.local,1.015-y) : 0
        hub.position.set(w.side, y+rise, -w.forward);
        contactShade.points[i].set(w.side,y-.375,-w.forward);
        hub.rotation.set(
          r.brushModel ? -w.spin : -r.s / 0.375,
          r.steering ? -(w.delta||0) : w.forward > 0 ? -r.steer : 0,
          w.incline ?? 0,
          "YZX",
        );
        hub.updateMatrix();
        tyres.setMatrixAt(i, hub.matrix);
      });
      tyres.instanceMatrix.needsUpdate = true;
    }
    glass?.(r,inside)
    gauges.visible=inside===1
    needles[0].rotation.z=tachAngle(r.motor?.rpm||0)
    needles[1].rotation.z=speedAngle(r.u)
    wheel.rotation.z = -(r.steering?rackRatio:4) * r.steer;
    animate(r,inside===1)
    rear.visible=inside===0
    hood.visible=inside===2
    navigation(r.s,inside===1)
    guide(r.s)
    car.userData.deform(r.crash?.panels??r.dent, r.damage);
    car.position.set(r.x, height, -r.y);
    car.rotation.set(pitch, -r.a, roll, "YXZ");
    if (r.pose) {
      car.position.y += 0.64;
      car.translateY(-0.64);

    }
    if(falke||strength){
      let cover=falke?ridge.shade([r.x,height+.72,-r.y],r.s):0
      if(strength){
        const list=shade[Math.max(0,Math.min((road.length-1)&~1,Math.round(r.s/2)*2))]
        const ax=sin(r.a)*1.18,az=cos(r.a)*1.18
        const roof=forest(list,r.x,height+1.38,-r.y)
        const hood=forest(list,r.x+ax,height+.9,-r.y-az)
        const tail=forest(list,r.x-ax,height+.9,-r.y+az)
        cover=Math.max(cover,strength*(.48*roof+.26*(hood+tail)))
      }
      const loss=cover*(cloud?.22:.59)
      wheel.material.color.setRGB(1-loss,1-.82*loss,1-.51*loss)
    }
    contactShade.update(car,r.rig?patches:r.wheels,inside)
    car.userData.brakes(braking)
    const parent = mounts[inside] || world;
    if (cam.parent !== parent) parent.add(cam);
    const fov=preview?40:cam.aspect<1?(inside===1?74:77):inside===1?67:60
    if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
    if(preview){
      const portrait=innerWidth<=600&&innerHeight>=innerWidth
      const angle=document.getElementById('menu')?.dataset.screen==='rally' ? .58+orbit*.24 : .58+.33*sin(orbit*.23)
      const distance=portrait?(innerHeight<665?8.4:7.2)/cam.aspect:Math.max(6.9,12.4/cam.aspect)
      cam.position.set(sin(angle)*distance,2.05+.18*cos(orbit*.23),cos(angle)*distance)
        .applyAxisAngle(world.up,-r.a).add(car.position)
      cam.lookAt(r.x,height+.78,-r.y)
      cam.rotateY(portrait?0:Math.atan(.15*cam.aspect))
      cam.rotateX(portrait?(innerHeight<665?-.263:-.134):.012)
    }else if (inside) {
      cam.position.set(0, 0, 0);
      // Keep the eye fixed to the shell. A small head correction damps
      // transient body roll and looks down a falling road over a crest.
      const grade = (point(r.s + 6).h - point(r.s - 6).h) / 12;
      const drop = Math.max(0, grade - (point(r.s + 26).h - p.h) / 26);
      if(inside===1){
        cam.rotation.set(...rig.head(grade*cos(r.a-p.a),pitch,roll,drop))
        look?.apply(cam)
      }
      else cam.rotation.set(0,0,0)
    } else {
      const grade=(point(r.s+6).h-point(r.s-6).h)/12
      const crest=Math.min(.14,Math.max(0,grade-(point(r.s+26).h-p.h)/26))
      rig.chase(cam,r,height,grade,p.a,crest,roll)
    }
    car.userData.cutaway(inside)
    cam.getWorldPosition(peaks.position);
    landscape(r.x,-r.y)
    drawTrail(r,cam,inside,budget.particles)
    basin.position.x = r.x;
    basin.position.z = -r.y;
    car.userData.range(cam.position.distanceTo(car.position),lean);
    if(falke||pass)trimTerrain(cam)
    renderer.render(world, cam);
    stationary=countdown ? {turned:!!(look?.yaw||look?.pitch),run:r,view:inside,brake:!!braking,manual:r.manual} : null;
    if(r.audit14)r.audit14(renderer,world,budget)
    if(r.inspectRack)r.inspectRack(tyres.instanceMatrix.array,wheel.rotation.z);
  };
  draw.prepare=queue.prepare
  draw.idle=idle
  draw.resetCamera=()=>{rig.owner=null;observe(0)}
  draw.cleanBody=()=>car.userData.roadFilm.fill(0)
  draw.observe=(r,dt,blocked)=>{
    rig.tick(r,dt,blocked)
    collectFilm(car.userData.roadFilm,r.wheels,dt)
  }
  draw.backing=()=>rig.backing
  canvas.addEventListener("webglcontextrestored", invalidate);
  document.addEventListener("visibilitychange", invalidate);
  addEventListener("resize", resize);
  draw.dispose=()=>{
    canvas.removeEventListener("webglcontextrestored", invalidate)
    document.removeEventListener("visibilitychange", invalidate)
    removeEventListener("resize", resize)
    car.userData.range(0);resources.add(tyres.geometry)
    car.userData.range(Infinity);resources.add(tyres.geometry)
    world.traverse(node=>{
      if(node.isInstancedMesh)resources.add(node)
      if(node.geometry)resources.add(node.geometry)
      for(const mat of [node.material].flat()){
        if(!mat||resources.has(mat))continue
        resources.add(mat)
        for(const v of Object.values(mat))if(v?.isTexture)resources.add(v)
        for(const u of Object.values(mat.uniforms||{}))if(u.value?.isTexture)resources.add(u.value)
      }
    })
    for(const item of resources)item?.dispose?.()
    world.clear()
  }
  return draw
}
