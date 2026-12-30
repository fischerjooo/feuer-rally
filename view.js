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
export function scene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false });
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(63, 1, 0.05, 800);
  let scale = 1,
    slow = 0;
  function resize() {
    renderer.setPixelRatio(
      scale * Math.min(1, Math.sqrt(950000 / (innerWidth * innerHeight))),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.fov = cam.aspect < 1 ? 77 : 60;
    cam.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);
  world.fog = new T.FogExp2(
    sierra ? 0xffdbab : lake ? 0xffc3aa : 0xbec9d6,
    lake ? 0.007 : 0.0048,
  );
  world.add(new T.HemisphereLight(0xfff3ea, 0xa998ac, 1.8));
  const sun = new T.DirectionalLight(0xffdfaf, 2.1);
  sun.position.set(-80, 70, -45);
  world.add(sun);
  const sky = document.createElement("canvas");
  sky.width = 4;
  sky.height = 512;
  const c = sky.getContext("2d"),
    g = c.createLinearGradient(0, 0, 0, 512);
  (sierra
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
  for (let i = 0; i < 16384; i++) {
    const tone = 145 + Math.floor(110 * rand());
    ink.fillStyle = "rgb(" + tone + "," + tone + "," + tone + ")";
    ink.fillRect(i % 128, i >> 7, 1, 1);
  }
  for (let i = 0; i < 330; i++) {
    ink.fillStyle = i % 3 ? "#625c53" : "#fff9db";
    ink.fillRect(rand() * 128, rand() * 128, rand() * 2 + 0.6, 1.4);
  }
  const texture = new T.CanvasTexture(grain);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  const staticMat = new T.MeshLambertMaterial({
    map: texture,
    vertexColors: true,
    flatShading: true,
    side: T.DoubleSide,
  });
  let batch = [],
    chunks = [];
  function flush(atS) {
    const geo = mergeGeometries(batch);
    // Flat Lambert lighting derives face normals from screen derivatives.
    geo.deleteAttribute("normal");
    const colors = geo.attributes.color.array;
    geo.setAttribute(
      "color",
      new T.Uint8BufferAttribute(
        Uint8Array.from(colors, (c) => Math.round(255 * Math.min(1, c))),
        3,
        true,
      ),
    );
    const mesh = new T.Mesh(geo, staticMat);
    world.add(mesh);
    if (atS) chunks.push({ mesh, atS });
    batch = [];
  }
  function solid(shape, color, x, y, z, angle = 0) {
    shape.deleteAttribute("normal");
    const geo = shape.index ? shape.toNonIndexed() : shape;
    if (geo.attributes.uv) {
      const uv = geo.attributes.uv;
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, uv.getX(j) * 2, uv.getY(j) * 2);
    }
    geo.rotateY(angle);
    geo.translate(x, y, z);
    const rgb = new T.Color(color),
      colors = [];
    for (let i = 0; i < geo.attributes.position.count; i++)
      colors.push(rgb.r, rgb.g, rgb.b);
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
  const box = (w, h, l) => new T.BoxGeometry(w, h, l);
  for (let i = 0; i < 40; i++) {
    const t = i * 0.15708,
      r = 240 + rand() * 90;
    solid(
      sierra
        ? new T.CylinderGeometry(32 + rand() * 38, 145, 65 + rand() * 85, 7)
        : new T.ConeGeometry(100 + rand() * 90, 62 + rand() * 80, 7),
      sierra ? (i % 2 ? 0xbf7350 : 0xc38a62) : 0xaba0ac,
      r * cos(t),
      -18,
      r * sin(t),
    );
  }
  flush();
  const peaks = world.children.at(-1);
  if (lake) peaks.scale.y = 0.39;
  peaks.renderOrder = 1000;
  peaks.material = staticMat.clone();
  peaks.material.fog = false;
  peaks.material.color.set(0xffdecf);
  // Extend the grid behind the car so the chase camera never sees through it.
  solid(box(32, 1, 14), lake ? 0x997557 : 0x515060, 0, road[0].h - 0.59, 6.9);
  for (let i = 0; i < road.length - 2; i += 2) {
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
          a + Math.sign(a) * (abs(a) > 2 && abs(a) < 7 ? q.width - w : 0),
          h,
        ),
        at(
          q,
          a + Math.sign(a) * (abs(a) > 2 && abs(a) < 7 ? q.width - w : 0),
          h,
        ),
        at(p, b, j),
        at(
          q,
          b + Math.sign(b) * (abs(b) > 2 && abs(b) < 7 ? q.width - w : 0),
          j,
        ),
      ]) {
        verts.push(...v);
        uv.push(v[0] / 6, v[2] / 6);
        if (wear) {
          // Fade into wheel grooves using shared vertex coordinates at section seams.
          const [x, , z] = v;
          const fleck = sin(1.6 * x + 0.77 * z) * cos(z * 0.41 - x * 0.26);
          const along = sin(0.12 * x + 0.22 * z);
          const strength = 0.46 + 0.25 * along + 0.2 * fleck;
          const track = abs([a, b, a, a, b, b][corner++]);
          const depth = Math.max(0, 1 - abs(track - 0.92) * 2);
          const shade = (1 - depth * strength * 0.58) * (1 + 0.09 * fleck);
          colors.push(rgb.r * shade, rgb.g * shade, rgb.b * shade);
        } else if (
          sierra &&
          !p.gravel &&
          h === 0 &&
          abs(a) <= w &&
          abs(b) <= w
        ) {
          const d = [a, b, a, a, b, b][corner++];
          // Sunlit high edge, shaded low edge.
          const light = 1 + 1.55 * d * p.bank + 1.2 * (q.h - p.h);
          const shade = Math.max(0.56, Math.min(1.45, light));
          colors.push(rgb.r * shade, rgb.g * shade, rgb.b * shade);
        } else colors.push(rgb.r, rgb.g, rgb.b);
      }
    }
    const rock = rocks.find((b) => b.s === i);
    if (rock)
      solid(
        new T.DodecahedronGeometry(0.53),
        0x675950,
        ...at(p, rock.d, 0.21),
        i,
      );
    const dirt = new T.Color(sierra ? 0xb05c33 : 0x987353).lerp(
      new T.Color(sierra ? 0xe6a160 : 0xb99571),
      p.loose,
    );
    if (p.gravel || q.gravel) band(-0.42, 0.42, dirt);
    else band(-w, w, 0x515060);
    for (const side of [-1, 1]) {
      const apex = sierra && !p.gravel && side * p.bank < -0.029;
      if (p.gravel || q.gravel) {
        band(side * 0.42, side * 0.92, dirt, 0, 0, true);
        band(side * 0.92, side * 1.42, dirt, 0, 0, true);
        band(side * 1.42, side * w, dirt);
      } else
        band(side * 0.66, side * 1.17, p.gravel ? 0x805f4b : 0x494958, 0.012);
      if (!lake || !p.gravel)
        band(
          side * (w - (apex ? 0.38 : 0.16)),
          side * w,
          apex && i % 8 < 4 ? 0xee4524 : p.gravel ? 0xd5a276 : 0xf7dfc5,
          0.021,
        );
      band(side * w, side * (w + 3), sierra ? 0xbd8354 : 0x997557);
      const water = lake && i >= 764 && i < 1042;
      if (sierra) {
        band(side * (w + 3), side * 13, 0xd49a5a, 0, -0.35);
        band(side * 13, side * 22, 0xb77344, -0.35, -16);
      } else if (water) {
        band(side * (w + 3), side * 8, 0x56515a, 0, -1.55);
        band(
          side * 8,
          side * 104,
          i % 14 === 0 ? 0x7892ac : 0x637ba1,
          -1.55,
          -1.55,
        );
        if (i % 6 === 0)
          solid(
            new T.ConeGeometry(4, 6 + rand() * 8, 5),
            0x20344b,
            ...at(p, side * 98, 1),
          );
      } else {
        band(side * (w + 3), side * 15, 0x867e43, 0, side === 1 ? 3 : -1);
        band(side * 15, side * 20, 0x74603e, side === 1 ? 3 : -1, -12);
      }
      const rail = side * (w + 2.96);
      solid(
        box(0.17, 0.37, 2.48),
        sierra
          ? i % 12
            ? 0xe9c48e
            : 0x282538
          : lake
            ? i % 20 === 0
              ? 0xffb529
              : 0x645363
            : i % 16 < 4
              ? 0xe64e27
              : 0xd5cbbb,
        ...at(p, rail, 0.54),
        -p.a,
      );
      if (i % 6 === 0)
        solid(box(0.18, 0.96, 0.18), 0x423537, ...at(p, rail, 0.45));
      if (sierra) {
        const cut = side * sin(i / 122 + 0.45);
        if (cut > 0.1 && i % 6 === 0) {
          const h = 2 + cut * (6 + 3 * sin(i / 16)) + rand() * 3;
          for (let tier = 0; tier < 2; tier++) {
            solid(
              new T.CylinderGeometry(
                2.3 + rand() * 1.6,
                4.8,
                h * 0.63,
                6,
              ).scale(0.62, 1, 1),
              tier
                ? i % 18
                  ? 0xd98046
                  : 0xcc7136
                : i % 12
                  ? 0x97472d
                  : 0xa25233,
              ...at(
                p,
                side * (10.7 + tier + rand() * 0.8),
                h * (0.19 + tier * 0.56),
              ),
              -p.a + rand() * 0.26,
            );
          }
        } else if (cut <= 0.1 && rand() < 0.24) {
          const d = side * (8 + rand() * 4);
          if (i % 8 === 0) {
            solid(box(0.42, 2.8, 0.44), 0x573b2c, ...at(p, d, 0.8));
            solid(
              new T.IcosahedronGeometry(1).scale(1.95, 1.21, 1.69),
              0x646939,
              ...at(p, d, 2.39),
            );
          } else {
            solid(
              new T.IcosahedronGeometry(1).scale(0.87, 0.52, 0.75),
              i % 6 ? 0x9b933c : 0x677546,
              ...at(p, d, 0.07),
            );
          }
        }
        continue;
      }
      if (water) continue;
      if (lake && i % 36 === 0) {
        const d = side * 10;
        solid(box(0.28, 7, 0.28), 0xddd3be, ...at(p, d, 3.5));
        solid(
          new T.IcosahedronGeometry(1).scale(2.1, 3.4, 1.8),
          i % 72 ? 0xd37832 : 0xe6ae46,
          ...at(p, d, 6.4),
        );
      }
      if (p.gravel && !lake) {
        const height =
          side === 1 ? 3.4 + 1.8 * sin(i * 0.051) : 1.1 + 0.6 * sin(i * 0.065);
        if (i % 4 === 0)
          solid(
            new T.DodecahedronGeometry(1).scale(2.25, height, 3.5),
            i % 12 ? 0x716158 : 0x948478,
            ...at(p, side * (w + 5.1), height * 0.52),
            i * 0.04,
          );
        const chip = 0.07 + 0.19 * rand();
        solid(
          new T.IcosahedronGeometry(chip),
          0x695846,
          ...at(p, side * (w + 0.4 + rand()), chip * 0.35),
        );
      }
      if (rand() < (lake ? 0.53 : p.gravel ? 0.13 : 0.68)) {
        const d = side * (8 + rand() * 6),
          h = 4 + rand() * 7,
          base = side === 1 ? 1 : -1.5;
        solid(box(0.38, h, 0.38), 0x402932, ...at(p, d, base + h * 0.4));
        for (let k = 0; k < 2; k++)
          solid(
            new T.ConeGeometry(h * (0.28 - k * 0.07), h * 0.8, 6),
            lake ? (k ? 0x344857 : 0x1e3041) : k ? 0x225047 : 0x143b39,
            ...at(p, d, base + h * (0.6 + 0.32 * k)),
          );
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));

    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    batch.push(geo);
    if (i % 80 === 78) flush(i - 39);
  }
  flush(road.length - 20);
  for (const n of notes) {
    if (n.r > 60) continue;
    const side = n.dir === "R" ? -1 : 1;
    for (let j = n.start; j < n.end; j += 10) {
      const p = road[j],
        d = side * (p.width + 3);
      solid(box(0.09, 0.92, 1.6), 0x161e28, ...at(p, d, 1.33), -p.a);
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
  flush();
  const car = new T.Group();
  car.renderOrder = -1;
  world.add(car);
  function part(x, y, z, w, h, l, col, rx = 0) {
    const obj = new T.Mesh(
      box(w, h, l),
      new T.MeshLambertMaterial({ color: col }),
    );
    obj.position.set(x, y, z);
    obj.rotation.x = rx;
    car.add(obj);
    return obj;
  }
  const black = 0x16192a,
    red = 0xf43811,
    white = 0xffefd6;
  part(0, 0.63, 0, 1.83, 0.61, 3.94, red);
  part(0, 1.09, 0.21, 1.62, 0.62, 2.35, 0x162a38);
  part(0, 1.43, 0.2, 1.72, 0.105, 2.4, white);
  part(0, 1.16, 1.37, 1.64, 0.53, 0.09, black, -0.31);
  part(0, 1.53, 1.6, 2.03, 0.075, 0.46, black);
  part(0, 0.41, 1.98, 1.85, 0.25, 0.17, black);
  part(0, 0.68, 1.985, 0.5, 0.15, 0.03, 0xffcf36);
  part(0, 1.53, 0, 0.66, 0.13, 0.54, red);
  part(0, 1.54, 0.28, 0.58, 0.08, 0.01, black);

  for (const d of [-1, 1]) {
    part(0.48 * d, 1.49, 0.2, 0.16, 0.01, 2.4, red);
    part(0.62 * d, 1.49, 0.2, 0.07, 0.01, 2.4, black);
    part(0.48 * d, 0.94, 1.68, 0.16, 0.01, 0.57, white);
    part(0.61 * d, 0.43, 2.07, 0.31, 0.08, 0.03, red);
    part(0.5 * d, 0.31, 2.08, 0.22, 0.14, 0.08, black);
  }
  for (let j = 0; j < 5; j++)
    part(-0.16 + 0.08 * j, 0.69, 2.01, 0.042, 0.085, 0.01, black);
  const lamps = [];
  for (const d of [-1, 1]) {
    part(0.64 * d, 1.33, 1.6, 0.06, 0.42, 0.21, black);
    part(0.81 * d, 1.16, 0.5, 0.07, 0.52, 0.12, white);
    part(0.84 * d, 1.2, 1.36, 0.09, 0.55, 0.11, red);
    part(0.93 * d, 0.74, 0, 0.05, 0.21, 3.93, white);
    part(0.99 * d, 1.04, -0.84, 0.25, 0.14, 0.17, red);
    part(0.55 * d, 0.79, 1.98, 0.69, 0.23, 0.04, black);
    lamps.push(part(0.55 * d, 0.8, 2.01, 0.59, 0.13, 0.03, 0xff3020));
    for (const z of [-1.16, 1.39]) {
      part(0.84 * d, 0.18, z + 0.42, 0.32, 0.32, 0.04, red);
    }
  }
  // Bake fixed shell details into a single vertex-coloured draw.
  const shell = [];
  function panel(x, y, z, w, h, l, color, angle = 0) {
    const g = box(w, h, l).toNonIndexed().rotateZ(angle).translate(x, y, z);
    const rgb = new T.Color(color),
      colors = [];
    for (let i = 0; i < g.attributes.position.count; i++)
      colors.push(rgb.r, rgb.g, rgb.b);
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    shell.push(g);
  }
  for (const side of [-1, 1]) {
    panel(side * 0.98, 1.55, 1.61, 0.06, 0.19, 0.49, red);
    panel(side * 0.34, 1.15, 1.49, 0.72, 0.035, 0.024, 0x9fb2bb, side * 0.52);
    panel(side * 0.86, 0.54, 2, 0.25, 0.17, 0.05, white, side * 0.53);
    panel(side * 0.68, 0.53, 2, 0.15, 0.14, 0.05, black, side * 0.53);
    panel(side * 0.91, 0.62, 1.32, 0.18, 0.48, 0.95, red);
    panel(side * 0.81, 0.8, 2.036, 0.085, 0.115, 0.025, white);
    for (let j = 0; j < 7; j++)
      panel(side * (0.33 + j * 0.066), 0.28, 2.04, 0.022, 0.13, 0.16, black);
    for (let j = 0; j < 22; j++)
      panel(
        side * (0.3 + rand() * 0.57),
        0.35 + rand() * 0.14,
        2.077,
        rand() * 0.09,
        0.027,
        0.01,
        0x89685a,
      );
  }
  panel(0, 0.96, 1.67, 0.83, 0.033, 0.13, black);
  car.add(
    new T.Mesh(
      mergeGeometries(shell),
      new T.MeshLambertMaterial({ vertexColors: true }),
    ),
  );
  // Keep animated brake lamps separate. The rigid chassis only needs one draw.
  const fixed = car.children.filter((child) => !lamps.includes(child));
  const parts = fixed.map((child) => {
    child.updateMatrix();
    const geo = child.geometry.index
      ? child.geometry.toNonIndexed()
      : child.geometry;
    geo.applyMatrix4(child.matrix);
    geo.deleteAttribute("uv");
    if (!geo.attributes.color) {
      const colors = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3)
        child.material.color.toArray(colors, i);
      geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    }
    return geo;
  });
  car.remove(...fixed);
  car.add(
    new T.Mesh(
      mergeGeometries(parts),
      new T.MeshLambertMaterial({ vertexColors: true }),
    ),
  );
  const tyres = new T.InstancedMesh(
    new T.CylinderGeometry(0.375, 0.375, 0.32, 12).rotateZ(Math.PI / 2),
    new T.MeshLambertMaterial({ color: black }),
    4,
  );
  const hub = new T.Object3D();
  tyres.frustumCulled = false;
  car.add(tyres);
  world.add(cam);
  const dash = new T.Group(),
    hood = new T.Group(),
    wheel = new T.Group();
  cam.add(dash, hood, wheel);
  function trim(group, geo, color, x, y, z) {
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color }));
    group.add(m);
    m.position.set(x, y, z);
    return m;
  }
  trim(hood, box(1.8, 0.08, 0.85), red, 0, -0.43, -1.32);
  for (const x of [-0.25, 0.25])
    trim(hood, box(0.09, 0.085, 0.85), white, x, -0.43, -1.32);
  trim(dash, box(2, 0.21, 0.21), black, 0, -0.45, -0.89);
  trim(dash, box(2, 0.018, 0.22), red, 0, -0.375, -0.89);
  trim(wheel, new T.TorusGeometry(0.175, 0.021, 8, 40), 0x090e15, 0, 0, 0);
  trim(wheel, box(0.035, 0.041, 0.048), 0xffbe28, 0, 0.175, 0);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.524;
    trim(
      wheel,
      box(0.035, 0.17, 0.02),
      0x778999,
      0.085 * sin(a),
      0.085 * cos(a),
      0,
    ).rotation.z = -a;
  }
  trim(wheel, new T.CircleGeometry(0.052, 16), red, 0, 0, 0.02);
  let yaw = 0;
  return (r, inside, dt, braking) => {
    if (dt > 0.055 && ++slow > 8 && scale > 0.61) {
      scale -= 0.13;
      slow = 0;
      resize();
    }
    for (const { mesh, atS } of chunks) {
      mesh.renderOrder = abs(atS - r.s);
      mesh.visible = mesh.renderOrder < 265;
    }
    const p = point(r.s),
      [lf, lr, rf, rr] = r.wheels;
    const axlePitch = (lf.body + rf.body - lr.body - rr.body) / 5.1,
      height = (lf.body + rf.body) / 2 - 1.16 * axlePitch,
      pitch = axlePitch + 0.004 * r.ax,
      roll = (rf.body + rr.body - lf.body - lr.body) / 3.2 + 0.009 * r.ay;
    if (!inside) {
      r.wheels.forEach((w, i) => {
        // Solve local hub height after chassis pitch and roll.
        const y =
          (0.375 +
            w.ground -
            height -
            w.side * sin(roll) * cos(pitch) -
            w.forward * sin(pitch)) /
          (cos(roll) * cos(pitch));
        hub.position.set(w.side, y, -w.forward);
        hub.rotation.y = w.forward > 0 ? -r.steer : 0;
        hub.updateMatrix();
        tyres.setMatrixAt(i, hub.matrix);
      });
      tyres.instanceMatrix.needsUpdate = true;
    }
    hood.visible = inside === 3;
    dash.visible = inside === 2 || inside === 4;
    wheel.visible = inside === 4;
    wheel.scale.setScalar(0.69);
    wheel.position.set(0, -0.245, -0.72);
    wheel.rotation.z = -4 * r.steer;
    car.visible = !inside;
    car.position.set(r.x, height, -r.y);
    car.rotation.set(pitch, -r.a, roll, "YXZ");
    for (const lamp of lamps)
      lamp.material.emissive.set(braking ? 0xff3512 : 0x711100);
    yaw += (r.a - yaw) * Math.min(1, dt * 8);
    if (abs(yaw - r.a) > 0.6 || inside || !dt) yaw = r.a;
    const offset = [6.65, -0.38, -0.75, -1.18, -0.12][inside];
    // Anticipate a falling horizon without amplifying individual washboard bumps.
    const grade = (point(r.s + 6).h - point(r.s - 6).h) / 12;
    const beyond = (point(r.s + 26).h - p.h) / 26;
    const crest = Math.min(0.14, Math.max(0, grade - beyond));
    cam.position.set(
      r.x - offset * sin(yaw),
      height +
        crest * (inside ? 0.6 : 5) +
        [3.14, 1.26, 1.14, 1.04, 1.32][inside] -
        offset * grade * cos(yaw - p.a),
      -r.y + offset * cos(yaw),
    );
    cam.rotation.set(
      grade * cos(r.a - p.a) +
        0.002 * r.ax -
        crest * (inside ? 0.68 : 0.94) -
        (inside ? 0.115 : 0.21),
      -yaw,
      roll * (inside ? 0.62 : 0.23),
      "YXZ",
    );
    peaks.position.copy(cam.position);
    renderer.render(world, cam);
  };
}
