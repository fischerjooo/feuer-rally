import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Rally & Chill, dist/celica.js Club shell and mirror loft, adapted to
// Feuer's axle offsets. Metres, front towards -Z. No external paint atlas.
export function vehicle() {
  const chassis = new T.Group(),
    lamps = [],
    rigid = [],
    moving = [],
    rims = [];
  const white = 0xede9dc,
    black = 0x111823,
    red = 0xe33921,
    amber = 0xffb834,
    alloy = 0x9cabb5;
  const mix = (a, b, t) => a + (b - a) * t,
    clamp = (t) => Math.min(1, Math.max(0, t)),
    cos = Math.cos,
    sin = Math.sin;
  const interp = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
  function add(g, c, target = rigid) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute("uv");
    if (!g.attributes.normal) g.computeVertexNormals();
    const rgb = new T.Color(c),
      colors = new Float32Array(g.attributes.position.count * 3);
    // Bake lower-panel road film and a cool skylight gradient into paint.
    const paint = target === rigid && (c === white || c === red);
    for (let i = 0; i < colors.length; i += 3) {
      const y = g.attributes.position.getY(i / 3);
      const film = paint ? clamp((0.91 - y) * 1.2) : 0;
      colors[i] = rgb.r * (1 - 0.42 * film);
      colors[i + 1] = rgb.g * (1 - 0.55 * film);
      colors[i + 2] = rgb.b * (1 - 0.64 * film);
    }
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    target.push(g);
  }
  function box(x, y, z, w, h, d, c, rx = 0, rz = 0, target) {
    add(
      new T.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).translate(x, y, z),
      c,
      target,
    );
  }
  function rod(a, b, r, c) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    add(
      new T.CylinderGeometry(r, r, v.length(), 6)
        .applyQuaternion(
          new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            v.normalize(),
          ),
        )
        .translate(...interp(a, b, 0.5)),
      c,
    );
  }
  function face(points, c) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
    add(g, c);
  }
  function quad(a, b, c, d, col) {
    face([a, b, c, a, c, d], col);
  }
  const roofEnd = 1.77,
    tail = 1.954,
    roof = 1.346,
    flare = 0.061;
  const top = (z) =>
    z < -0.72
      ? 0.867 + (z + 0.72) * 0.148
      : z > 1.31
        ? 0.855 - (z - 1.31) * 0.126
        : 0.867 - 0.005 * (z + 0.72);
  for (const s of [-1, 1]) {
    let arch = [];
    for (const zc of [-1.16, 1.39]) {
      arch.push([zc - 0.41, 0.159, 0.788], [zc - 0.414, 0.326, 0.861]);
      for (let j = 1; j <= 11; j++) {
        let angle = (Math.PI * j) / 12;
        arch.push([zc - 0.414 * cos(angle), 0.375 + 0.405 * sin(angle), 0.877]);
      }
      arch.push([zc + 0.414, 0.326, 0.861], [zc + 0.41, 0.159, 0.788]);
    }
    const contour = [
      [-2.06, 0.165, 0.775],
      [-1.88, 0.159, 0.776],
      ...arch.slice(0, 15),
      [-0.78, 0.154, 0.794],
      [-0.7, 0.154, 0.794],
      [0.62, 0.154, 0.794],
      ...arch.slice(15),
      [1.9, 0.17, 0.785],
      [2.1, 0.208, 0.72],
    ];
    let lastRow;
    for (const [z, y, x] of contour) {
      const inarch = y > 0.19;
      const waist = Math.min(
        0.823,
        0.822 - Math.max(0, Math.abs(z) - 1.81) * 0.24,
      );
      // Centre the Club flares on the simulation wheelbase.
      const shoulder =
        clamp((0.59 - Math.abs(Math.abs(z - 0.115) - 1.275)) / 0.19) * flare;
      const points = [
        [s * (x + shoulder * 0.56), y, z],
        [s * (x + 0.004 + shoulder), mix(y, top(z), 0.16), z],
        [s * (waist + 0.015 + shoulder), mix(y, top(z), 0.73), z],
        [s * waist, top(z), z],
        [s * 0.696, top(z) + 0.014, z],
      ];
      if (lastRow) {
        for (let l = 0; l < 4; l++)
          quad(
            lastRow[l],
            points[l],
            points[l + 1],
            lastRow[l + 1],
            [black, white, white, white][l],
          );
        let a = lastRow[0],
          b = points[0];
        quad(a, b, [s * 0.6, y, z], [s * 0.6, a[1], a[2]], "#120e13");
        if (inarch) rod(a, b, 0.006, "#2b1f21");
      }
      lastRow = points;
    }
    // Cabin, tapered window frames and rear quarter glass.
    const A = [s * 0.72, 0.88, -0.73],
      B = [s * 0.567, 1.293, -0.055],
      C = [s * 0.572, roof, roofEnd],
      D = [s * 0.727, 0.879, tail];
    const E = [s * 0.755, 0.868, 0.72],
      F = interp(B, C, 0.712 / (roofEnd + 0.055));
    rod([s * 0.77, 0.837, -0.584], [s * 0.888, 0.89, -0.588], 0.019, black);
    const rim = [
      [-0.88, 0.63],
      [-0.67, 0.96],
      [0.57, 1],
      [0.96, 0.68],
      [1, -0.38],
      [0.72, -0.83],
      [-0.71, -0.94],
      [-1, -0.47],
    ];
    const ring = (depth, r) =>
      rim.map(([x, y]) => [
        s * (0.923 + x * r * 0.076),
        0.902 + y * r * 0.043,
        -0.581 + depth + x * r * 0.014,
      ]);
    const mirror = [
      ring(-0.051, 0.52),
      ring(-0.026, 0.93),
      ring(0.015, 1),
      ring(0.025, 0.99),
      ring(0.026, 0.85),
    ];
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;

      tri(mirror[0][i], mirror[0][j], [s * 0.923, 0.902, -0.636], "#2c2525");
      for (let k = 1; k < 5; k++) {
        const a = mirror[k - 1],
          b = mirror[k];
        quad(
          a[i],
          a[j],
          b[j],
          b[i],
          ["", "#372d2b", "#241f21", "#151317", "#332b2b"][k],
        );
      }
      tri(mirror[4][i], mirror[4][j], [s * 0.923, 0.902, -0.555], "#5d5056");
    }
    rod(A, B, 0.02, black);
    rod(B, C, 0.034, black);
    rod(C, D, 0.064, white);
    rod(F, E, 0.047, black);
    rod(A, D, 0.037, black);
    rod([s * 0.58, 1.29, 1.69], [-s * 0.63, 0.78, 1.66], 0.024, alloy);
    box(s * 0.39, 0.69, 0.61, 0.45, 0.69, 0.14, black, -0.12);
    box(s * 0.39, 1.09, 0.67, 0.29, 0.24, 0.16, black);
    box(s * 0.39, 1.12, 0.757, 0.19, 0.035, 0.02, red);
    box(s * 0.745, 0.6, 0.36, 0.074, 0.49, 2.1, black);
    for (const z of [-1.16, 1.39])
      box(0.8 * s, 0.2, z + 0.435, 0.31, 0.31, 0.031, red);
    rod([s * 0.86, 0.28, -0.7], [s * 0.86, 0.68, 0.85], 0.055, red);
    rod([s * 0.86, 0.21, -0.62], [s * 0.86, 0.61, 0.93], 0.018, amber);
    box(s * 0.72, 1.395, 1.825, 0.053, 0.18, 0.35, black);
    box(s * 0.93, 1.45, 1.89, 0.042, 0.17, 0.35, red);
    box(s * 0.608, 0.692, 2.082, 0.346, 0.204, 0.055, black);
    for (let j = 0; j < 3; j++) {
      box(
        s * (0.525 + 0.083 * j),
        0.692,
        2.118,
        0.057,
        0.136,
        0.024,
        0xd32019,
        0,
        s * -0.21,
      );
    }
    box(s * 0.62, 0.47, 2.083, 0.33, 0.065, 0.022, red);
    box(s * 0.492, 0.81, 2.063, 0.325, 0.041, 0.014, amber);
    box(s * 0.31, 0.788, 2.065, 0.065, 0.082, 0.014, red, 0, s * 0.45);
    box(s * 0.47, 0.354, 2.085, 0.42, 0.073, 0.03, black);
    for (let j = 0; j < 4; j++)
      box(s * (0.23 + j * 0.086), 0.22, 2.052, 0.023, 0.127, 0.16, black);
    // Mudflaps and their alloy retainers sit behind the rear tyres.
    box(s * 0.767, 0.263, 1.72, 0.302, 0.358, 0.032, 0x29252a, -0.14);
    box(s * 0.767, 0.196, 1.754, 0.282, 0.036, 0.014, red, -0.14);
    box(s * 0.767, 0.322, 1.734, 0.277, 0.018, 0.014, alloy, -0.14);
    // Tailgate latch, reflector strip and slatted rear brake ducts.
    box(s * 0.59, 0.797, 2.122, 0.334, 0.013, 0.019, alloy);
    for (let k = 0; k < 4; k++)
      box(
        s * 0.573,
        0.38 + k * 0.022,
        2.111,
        0.23,
        0.009,
        0.032,
        0x393e49,
        -0.21,
      );
    box(s * 0.207, 0.903, 1.947, 0.065, 0.035, 0.042, alloy);
    box(s * 0.76, 1.505, 1.93, 0.066, 0.012, 0.092, black);
    const lamp = new T.Mesh(
      new T.BoxGeometry(0.301, 0.033, 0.018),
      new T.MeshBasicMaterial(),
    );
    lamp.position.set(s * 0.61, 0.77, 2.132);
    lamps.push(lamp);
    chassis.add(lamp);
    box(0.475 * s, 1.388, 0.858, 0.097, 0.009, 1.8, red);
    box(0.38 * s, 1.388, 0.858, 0.038, 0.01, 1.8, black);
    box(s * 0.52, 0.607, -2.062, 0.412, 0.105, 0.036, 0xffdf9e);
    // Bonnet and painted flash in a single shared coordinate system.
    const h = (x, z) => [s * x, top(z) + 0.019, z];
    for (const [a, b, c] of [
      [0, 0.369, white],
      [0.369, 0.409, black],
      [0.409, 0.506, red],
      [0.506, 0.71, white],
    ])
      quad(h(a, -0.72), h(b, -0.72), h(b, -2.06), h(a, -2.06), c);
    for (let j = 0; j < 4; j++)
      box(
        s * 0.598,
        0.85 - j * 0.014,
        -1.01 - j * 0.094,
        0.137,
        0.019,
        0.042,
        black,
        -0.147,
      );
    rod([s * 0.64, 0.89, -0.72], [s * 0.01, 0.894, -0.734], 0.009, black);
  }
  function tri(a, b, c, col) {
    face([a, b, c], col);
  }
  // Offset gravel stripes sweep onto the tailgate under the rear light bar.
  for (const side of [-1, 1]) {
    box(side * 0.594, 0.581, 2.086, 0.087, 0.416, 0.014, red, 0, -side * 0.74);
    box(
      side * 0.456,
      0.567,
      2.085,
      0.041,
      0.342,
      0.013,
      black,
      0,
      -side * 0.74,
    );
    box(side * 0.681, 0.303, 2.098, 0.192, 0.06, 0.016, red);
    box(side * 0.526, 1.01, 1.84, 0.051, 0.284, 0.05, black, -0.34);
  }
  box(0, 0.415, -2, 1.53, 0.52, 0.119, white);
  box(0, 0.472, -2.073, 0.901, 0.234, 0.028, black);
  box(0, 0.795, -1.397, 0.34, 0.088, 0.396, white, -0.147);
  box(0, 0.828, -1.192, 0.308, 0.055, 0.026, black);
  box(0, 0.2, 0.09, 1.29, 0.091, 3.91, black);
  box(0, 1.342, 0.858, 1.165, 0.081, 1.8, white);
  box(0, 1.42, 0.32, 0.457, 0.105, 0.44, black);
  box(0, 1.463, 0.309, 0.484, 0.04, 0.471, red);
  box(0, 1.444, 1.881, 1.86, 0.067, 0.295, black);
  box(0, 1.483, 1.882, 1.841, 0.013, 0.196, white);
  rod([0, 1.39, 1.3], [0, 1.77, 1.47], 0.009, black);
  box(0, 0.567, 1.995, 1.55, 0.59, 0.122, white);
  box(0, 0.811, 1.971, 1.438, 0.108, 0.063, black);
  box(0, 0.303, 2, 1.567, 0.173, 0.177, black);
  box(0, 0.556, 2.067, 0.519, 0.142, 0.023, black);
  box(0, 0.556, 2.083, 0.484, 0.107, 0.018, amber);
  for (let j = 0; j < 8; j++)
    box(-0.18 + 0.051 * j, 0.56, 2.097, 0.026, 0.061, 0.012, black);
  box(0, 0.721, 2.08, 0.405, 0.045, 0.016, black);
  for (let j = 0; j < 2; j++)
    add(
      new T.CylinderGeometry(0.058, 0.058, 0.183, 12)
        .rotateX(Math.PI / 2)
        .translate(-0.71 + j * 0.128, 0.225, 2.068),
      alloy,
    );
  for (let j = 0; j < 2; j++)
    add(
      new T.CircleGeometry(0.045, 12).translate(
        -0.71 + j * 0.128,
        0.225,
        2.162,
      ),
      black,
    );
  // Fine heated glass traces and a rear wiper on the hatch.
  for (let j = 0; j < 5; j++)
    box(0, 0.94 + j * 0.071, 1.955 - j * 0.032, 1.05, 0.004, 0.004, 0x4d4750);
  rod([-0.39, 0.905, 1.994], [0.22, 0.968, 1.966], 0.013, black);
  box(0, 1.337, 1.788, 0.51, 0.032, 0.042, red);
  // Instrument binnacle, mesh vents, tachometer and passenger grab rail.
  box(0, 0.703, -0.583, 1.486, 0.267, 0.381, 0x212735);
  box(0, 0.837, -0.58, 1.444, 0.038, 0.387, black);
  box(0, 0.75, -0.381, 1.434, 0.019, 0.022, red);
  box(-0.368, 0.832, -0.497, 0.476, 0.14, 0.253, black);
  // Recessed navigator console and offset vent louvers.
  box(0.236, 0.777, -0.37, 0.43, 0.098, 0.019, black);
  for (let i = 0; i < 4; i++)
    box(0.236, 0.748 + i * 0.019, -0.357, 0.395, 0.007, 0.014, 0x687381, -0.24);
  box(-0.368, 0.9, -0.454, 0.488, 0.015, 0.206, 0x3d4651);
  const needles = [];
  for (const x of [-0.457, -0.28]) {
    const needle = new T.Mesh(
      new T.BoxGeometry(0.005, 0.064, 0.004).translate(0, 0.026, 0),
      new T.MeshBasicMaterial({ color: 0xff5c22 }),
    );
    needle.position.set(x, 0.819, -0.356);
    needles.push(needle);
    chassis.add(needle);
    add(new T.CircleGeometry(0.077, 24).translate(x, 0.819, -0.366), 0x354354);
    for (let j = 0; j <= 12; j++) {
      const a = -2.15 + j * 0.36;
      box(
        x + 0.063 * sin(a),
        0.819 + 0.063 * cos(a),
        -0.362,
        0.006,
        0.015,
        0.003,
        j > 9 ? red : white,
        0,
        -a,
      );
    }
  }
  for (let j = 0; j < 6; j++)
    box(0.047, 0.803 - j * 0.015, -0.386, 0.177, 0.009, 0.038, black);
  rod([0.29, 0.718, -0.345], [0.596, 0.718, -0.345], 0.021, alloy);
  rod([-0.365, 0.763, -0.465], [-0.365, 0.827, -0.231], 0.045, black);
  // Rally & Chill cockpit.js: 360 mm rim, raked column and centre tape.
  const column = new T.Group();
  column.position.set(-0.365, 0.827, -0.231);
  column.rotation.x = -0.278;
  chassis.add(column);
  add(new T.TorusGeometry(0.18, 0.018, 7, 40), 0x10121a, moving);
  box(0, 0.18, 0, 0.026, 0.04, 0.04, amber, 0, 0, moving);
  for (const a of [-1.77, 1.77, Math.PI])
    box(
      0.091 * sin(a),
      0.091 * cos(a),
      0,
      0.036,
      0.156,
      0.015,
      alloy,
      0,
      -a,
      moving,
    );
  add(
    new T.CylinderGeometry(0.058, 0.058, 0.044, 16).rotateX(Math.PI / 2),
    black,
    moving,
  );
  box(0, 0, 0.023, 0.057, 0.013, 0.008, red, 0, 0, moving);
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const wheel = new T.Mesh(mergeGeometries(moving), material);
  column.add(wheel);
  chassis.add(new T.Mesh(mergeGeometries(rigid), material));
  add(
    new T.CylinderGeometry(0.375, 0.375, 0.32, 16).rotateZ(Math.PI / 2),
    0x16151b,
    rims,
  );
  for (const s of [-1, 1]) {
    add(
      new T.CylinderGeometry(0.246, 0.246, 0.016, 16)
        .rotateZ(Math.PI / 2)
        .translate(0.163 * s, 0, 0),
      0x424350,
      rims,
    );
    add(
      new T.CylinderGeometry(0.078, 0.078, 0.034, 10)
        .rotateZ(Math.PI / 2)
        .translate(0.204 * s, 0, 0),
      amber,
      rims,
    );
    for (let i = 0; i < 6; i++)
      add(
        new T.BoxGeometry(0.023, 0.051, 0.467)
          .rotateX((i * Math.PI) / 6)
          .translate(0.18 * s, 0, 0),
        white,
        rims,
      );
  }
  const tyres = new T.InstancedMesh(mergeGeometries(rims), material, 4);
  tyres.frustumCulled = false;
  chassis.add(tyres);
  const mounts = [
    null,
    ...[
      [-0.365, 1.17, 0.284, 0.087],
      [0, 1.097, -0.812, 0.075],
    ].map(([x, y, z, dip], i) => {
      const node = new T.Group();
      node.name = ["Driver", "Hood"][i];
      node.position.set(x, y, z);
      node.rotation.x = -dip;
      chassis.add(node);
      return node;
    }),
  ];
  return { needles, chassis, tyres, lamps, wheel, mounts };
}
