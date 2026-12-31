import {sill,header} from './windshield.js'
import {finish,paint as bodyFinish} from './finishes.js'
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Rally & Chill, dist/celica.js Club shell and mirror loft, adapted to
// Feuer's axle offsets. Metres, front towards -Z. No external paint atlas.
export function vehicle(cloud=false) {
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
  let exterior=true
  function add(g, c, target = rigid) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute("uv");
    if (!g.attributes.normal) g.computeVertexNormals();
    const rgb = new T.Color(c),
      colors = new Float32Array(g.attributes.position.count * 3);
    // Bake lower-panel road film and a cool skylight gradient into paint.
    const paint = exterior && target === rigid && (c === white || c === red);
    for (let i = 0; i < colors.length; i += 3) {
      const y = g.attributes.position.getY(i / 3);
      const film = paint ? clamp((0.91 - y) * 0.36) : 0;
      colors[i] = rgb.r * (1 - 0.42 * film);
      colors[i + 1] = rgb.g * (1 - 0.55 * film);
      colors[i + 2] = rgb.b * (1 - 0.64 * film);
    }
    g.setAttribute("color", new T.Uint16BufferAttribute(Uint16Array.from(colors,v=>Math.round(v*65535)),3,true));
    const metal=c===alloy||c===0x646b71||c===0x414955||target===rims&&c===amber;
    const glass=c==="#5d5056"||c===0x1c303d;
    finish(g,glass?[1,.09,.13]:metal?[.08,.34,.74]:paint?[.8,.33,.035]:target===rims&&c===white?[.38,.42,.28]:[0,.89,0]);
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
      arch.push([zc - 0.45, 0.159, 0.86], [zc - 0.45, 0.55, 0.945]);
      for (let j = 1; j <= 11; j++) {
        let angle = (Math.PI * j) / 12;
        arch.push([zc - 0.45 * cos(angle), 0.55 + 0.50 * sin(angle), 0.949]);
      }
      arch.push([zc + 0.45, 0.55, 0.945], [zc + 0.45, 0.159, 0.86]);
    }
    // Close the inner tub behind the full swept tyre envelope.
    for(const axle of [-1.16,1.39]){
      const x=s*.335
      const row=arch.slice(axle<0?0:15,axle<0?15:30)
      for(let j=1;j<row.length;j++){
        const [a,h]=row[j-1],[b,k]=row[j]
        // Taper the inner tub toward the engine without lowering the outer arch.
        const inner=y=>axle<0?Math.min(.795,y):y
        quad([x,inner(h),a],[x,inner(k),b],[s*.6,k,b],[s*.6,h,a],0x23242a)
        quad([x,inner(h),a],[x,inner(k),b],[x,.17,b],[x,.17,a],0x101217)
      }
    }
    const contour = [
      [-2.06, 0.165, 0.775],
      [-1.88, 0.159, 0.776],
      ...arch.slice(0, 15),
      [-0.704, 0.154, 0.794],
      [-0.7, 0.154, 0.794],
      [0.62, 0.154, 0.794],
      ...arch.slice(15),
      [1.9, 0.17, 0.785],
      [2.1, 0.208, 0.72],
    ];
    // Loft the bonnet and both front wings on the same stations. Keep
    // the tub below the skin even at the crest of the wheel opening.
    const nose = [];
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
      const front = z <= -.71;
      const lip = front ? Math.max(top(z), y + .016,
        1.066 - .80 * (z + 1.16) ** 2) : Math.max(top(z), y + .052);
      const points = [
        [s * (x + shoulder * 0.56), y, z],
        [s * (x + 0.004 + shoulder), mix(y, lip, 0.16), z],
        [s * (waist + 0.015 + shoulder), mix(y, lip, 0.73), z],
        [s * waist, lip, z],
        [s * 0.696, lip + (front ? 0 : .014), z],
      ];
      if (front && nose.at(-1)?.[2] !== z) nose.push(points[4]);
      if (lastRow) {
        for (let l = 0; l < 4; l++){
          if(l===1 && z===.62 && lastRow[0][2]===-.7){
            // Split the actual skin at the livery seams, with no floating decals.
            let a=lastRow[1],b=points[1]
            for(const [u,v,tone] of [[.04,.70,white],[.08,.74,amber],[.11,.77,white],[.31,.97,red],[1,1,white]]){
              const c=interp(points[1],points[2],v),d=interp(lastRow[1],lastRow[2],u)
              quad(a,b,c,d,tone);a=d;b=c
            }
            continue
          }
          quad(
            lastRow[l],
            points[l],
            points[l + 1],
            lastRow[l + 1],
            [black,white,inarch?0xb4ae9e:white,inarch?0x35383c:white][l],
          );
        }
        let a = lastRow[0],
          b = points[0];
        quad(a, b, [s * 0.6, y, z], [s * 0.6, a[1], a[2]], "#120e13");
        if (inarch) rod(a, b, 0.009, "#26262b");
      }
      lastRow = points;
    }
    // Cabin, tapered window frames and rear quarter glass.
    const A = [s*sill[0],sill[1],sill[2]],
      B = [s*header[0],header[1],header[2]],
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
    quad(F,C,interp(C,D,.45),interp(F,E,.45),0x1c303d);
    rod([s*.829,.835,.601],[s*.835,.245,.66],.005,black);
    // Follow the rear tub instead of passing the waist rail through the tyre.
    const leading=[s*.716,1.063,1.16],trailing=[s*.716,1.063,1.62];
    rod(A,E,.037,black);
    rod(E,leading,.023,black);
    rod(leading,trailing,.023,black);
    rod(trailing,D,.023,black);
    rod([s * 0.58, 1.29, 1.69], [-s * 0.288, 0.78, 1.66], 0.024, alloy);
    box(s * 0.39, 0.69, 0.61, 0.45, 0.69, 0.14, black, -0.12);
    box(s * 0.39, 1.09, 0.67, 0.29, 0.24, 0.16, black);
    box(s * 0.39, 1.12, 0.757, 0.19, 0.035, 0.02, red);
    box(s * 0.745, 0.6, 0.12, 0.074, 0.49, 1.57, black);
    for (const z of [-1.16])
      box(0.8 * s, 0.2, z + 0.46, 0.31, 0.31, 0.031, red);
    box(s*.837,.754,.43,.038,.036,.158,black)
    box(s*.858,.761,.43,.008,.009,.119,alloy)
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
    box(s * 0.767, 0.263, 1.827, 0.302, 0.358, 0.032, 0x29252a, -0.14);
    box(s * 0.767, 0.196, 1.861, 0.282, 0.036, 0.014, red, -0.14);
    box(s * 0.767, 0.322, 1.841, 0.277, 0.018, 0.014, alloy, -0.14);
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
    box(0.475 * s, 1.388, 0.91, 0.097, 0.009, 1.696, red);
    box(0.38 * s, 1.388, 0.91, 0.038, 0.01, 1.696, black);
    box(s * 0.52, 0.607, -2.062, 0.412, 0.105, 0.036, 0xffdf9e);
    // The pressed centre rises from the grille to a shallow scuttle.
    // Follow the tub at the shoulder, then roll into the shared wing edge.
    function skin(x, edge) {
      const [, rim, z] = edge;
      const t = (z + 2.06) / 1.35;
      const crown = .688 + .246 * t + .105 * sin(Math.PI * t);
      const fold = clamp((x - .33) / .285);
      const y = mix(crown, rim, fold * fold * (3 - 2 * fold));
      return [s * x, y, z];
    }
    for (const [a,b,color] of [
      [0,.19,white],[.19,.33,white],[.33,.369,white],
      [.369,.409,black],[.409,.475,red],[.475,.58,white],
      [.58,.685,white],[.685,.696,0x35383c],
    ]) {
      for(const [edge,y,tone] of [[nose[0],.666,white],[nose.at(-1),.845,black]]){
        quad(skin(a,edge),skin(b,edge),[s*b,y,edge[2]],[s*a,y,edge[2]],tone);
      }
      for(let i=1;i<nose.length;i++){
        const near=nose[i],far=nose[i-1];
        quad(skin(a,near),skin(b,near),skin(b,far),skin(a,far),color);
      }
    }
    // Taper the extractor into the crown, with a recessed dark throat.
    const vent=(x,y,z)=>[s*x,y,z];
    const a=vent(.16,.968,-1.19), b=vent(.115,.851,-1.57);
    quad([0,.968,-1.19],a,b,[0,.851,-1.57],white);
    quad(a,b,vent(.148,.826,-1.57),vent(.186,.889,-1.19),white);
    quad([0,.962,-1.194],vent(.156,.962,-1.194),vent(.17,.88,-1.194),[0,.88,-1.194],black);
    for(let j=0;j<4;j++){
      const z=-1.02-j*.087;
      const y=skin(.26,[0,0,z])[1];
      box(s*.26,y+.002,z,.122,.012,.038,black,-.13);
    }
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
  box(0, 0.2, 0.09, 0.80, 0.091, 3.91, black);
  box(0, 1.372, 0.91, 1.165, 0.021, 1.696, white);
  box(0,1.355,.266,1.15,.012,.413,black)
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
  // Formed hatch glass. The side edges follow the D-C pillar rake.
  function pane(u,t) {
    return [u*mix(.727,.572,t),mix(.879,roof,t),
      mix(tail,roofEnd,t)+.038*(1-u*u)+.038*t*(1-t)]
  }
  const sheet=new T.PlaneGeometry(2,1,10,5)
  const points=sheet.attributes.position
  for(let i=0;i<points.count;i++)
    points.setXYZ(i,...pane(points.getX(i),points.getY(i)+.5))
  sheet.computeVertexNormals()
  const glass=new T.Mesh(sheet,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{sky:{value:new T.Color(cloud?0xaebdc7:0x87b3ce)}},
    vertexShader:`
      varying vec2 st;
      varying vec3 n,v;
      void main(){
        st=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;
        v=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec3 n,v;
      uniform vec3 sky;
      void main(){
        vec3 N=normalize(n),V=normalize(v);
        vec3 R=reflect(-V,N)*mat3(viewMatrix);
        float f=.04+.96*pow(1.-clamp(dot(N,V),0.,1.),5.);
        vec3 env=mix(vec3(.044,.038,.03),sky,smoothstep(.02,.48,R.y));
        vec2 d=abs(st-.5)-vec2(.43,.365);
        float seal=smoothstep(.052,.066,length(max(d,0.)));
        vec3 tint=mix(vec3(.008,.022,.03)+env*(.13+f),vec3(.009,.012,.015),seal);
        gl_FragColor=vec4(tint,mix(.73+.27*f,1.,seal));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  glass.name='Hatch'
  chassis.add(glass)
  const lifted=(u,t,h)=>{const p=pane(u,t);p[2]+=h;return p}
  for(let i=-3;i<3;i++)
    rod(lifted(.16*i,.095+.013*i,.014),lifted(.16*(i+1),.108+.013*i,.014),.009,black)
  rod([-.21,.89,2.015],lifted(.03,.095,.022),.014,black)
  box(0,1.35,1.765,1.146,.043,.099,black)
  box(0,.87,1.974,1.427,.041,.096,black)
  box(0,1.315,1.814,.55,.068,.054,black)
  // Recessed stop bar and twin hooked lenses share one emissive draw.
  const lenses=[]
  function lens(x,y,z,w,h){
    lenses.push(new T.BoxGeometry(w,h,.018).translate(x,y,z))
  }
  lens(0,1.315,1.845,.505,.039)
  for(const side of [-1,1]){
    lens(side*.61,.762,2.137,.306,.049)
    lens(side*.741,.693,2.137,.044,.089)
    lens(side*.696,.634,2.137,.134,.029)
  }
  const lamp=new T.Mesh(mergeGeometries(lenses),new T.MeshBasicMaterial())
  lamps.push(lamp)
  chassis.add(lamp)
  const fittings=[glass,lamp].map(o=>[o.geometry,o.geometry.attributes.position.array.slice()])
  chassis.userData.brakes=on=>lamp.material.color.set(on?0xff5529:0x761215)
  exterior=false // Keep harnesses, instruments and rear badge legible.
  for(const side of [-1,1]){
    const x=side*.39
    for(const offset of [-.105,.105]){
      rod([x+offset,.51,.50],[x+offset,1.03,.495],.024,red)
      rod([x+offset,1.03,.495],[x+offset,.91,1.37],.024,red)
    }
    rod([side*.676,.35,.84],[side*.676,1.34,.78],.027,alloy)
    rod([side*.676,1.34,.78],[side*.635,1.34,-.28],.027,alloy)
    box(x,.46,.33,.45,.12,.46,black)
  }
  rod([-.676,1.34,.78],[.676,1.34,.78],.027,alloy)
  // Raked instrument pod and its foot share the dashboard, clear of the column.
  box(-.21873,1.11006,-.28376,.11224,.05856,.04453,black,-.22)
  rod([-.19,.904,-.4],[-.19,1.089,-.298],.013,black)
  // Instrument binnacle, mesh vents, tachometer and passenger grab rail.
  box(0, 0.703, -0.549, 1.486, 0.267, 0.313, 0x212735);
  box(0, 0.837, -0.546, 1.444, 0.038, 0.319, black);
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
    add(new T.CircleGeometry(.084,24).translate(x,.819,-.366),0x141921)
  }
  // Recessed matte instrument hood with folded edge and two side cheeks.
  box(-.368,.912,-.422,.406,.012,.152,0x252d36)
  for(const side of [-1,1]){
    box(-.368+side*.186,.826,-.419,.012,.161,.143,0x242930)
    box(-.21873+side*.055,1.11006,-.26,.005,.055,.007,0x475563,-.22)
  }
  // Folded dash rail with a contrasting welt.
  box(.267,.858,-.494,.785,.006,.006,0x98432b)

  for (let j = 0; j < 6; j++)
    box(0.047, 0.803 - j * 0.015, -0.386, 0.177, 0.009, 0.038, black);
  rod([0.29, 0.718, -0.345], [0.596, 0.718, -0.345], 0.021, alloy);
  rod([-0.365, 0.763, -0.465], [-0.365, 0.872, -0.231], 0.045, black);
  // Rally & Chill cockpit.js: 360 mm rim, raked column and centre tape.
  const column = new T.Group();
  column.position.set(-0.365, 0.872, -0.231);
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
  // Brushed boss, six recessed fasteners and leather thumb rests.
  add(new T.RingGeometry(.046,.055,24).translate(0,0,.023),0x687381,moving)
  for(let j=0;j<6;j++){
    const a=Math.PI*j/3
    add(new T.CircleGeometry(.005,6).translate(.041*sin(a),.041*cos(a),.0235),alloy,moving)
  }
  for(const side of [-1,1]){
    box(.157*side,.009,.005,.035,.068,.031,0x202634,0,-side*.19,moving)
    box(.126*side,-.025,.009,.012,.022,.004,red,0,-side*.19,moving)
  }
  const material = bodyFinish();
  chassis.userData.roadFilm=material.userData.roadFilm
  const wheel = new T.Mesh(mergeGeometries(moving), material);
  column.add(wheel);
  // Alloy belly pan, boxed sills and a twin-stripe alpine crest.
  box(0,.206,.02,.80,.032,3.76,0x414955);
  for(const s of [-1,1]){
    box(s*.375,.181,.12,.045,.02,3.12,alloy);
    box(s*.833,.188,.11,.078,.064,1.58,black);
    box(s*.845,.238,.11,.056,.023,1.54,amber);
    box(s*.929,.906,-.613,.105,.011,.009,amber);
    for(let j=0;j<3;j++){
      box(s*(.49+j*.087),.625,-2.086,.071,.017,.01,0xfff6e0);
      box(s*(.52+j*.086),.665,2.135,.047,.009,.012,0xff8441);
    }
    box(s*.335,.176,-1.37,.085,.018,.8,black);
  }
  box(0,.413,2.103,.49,.126,.024,black);
  for(let i=-2;i<=2;i++)box(.077*i,.413,2.12,.039,.079,.012,i===0?amber:white,0,-.38);
  // Group whole components by forward extent once. Keep every straddling part.
  const cutoff=g=>{g.computeBoundingBox();return g.boundingBox.min.z}
  const ordered=rigid.map(g=>[g,cutoff(g)]).sort((a,b)=>a[1]-b[1])
  const shell = new T.Mesh(mergeGeometries(ordered.map(([g])=>g)), material);
  const limits=[Infinity,.48,-.65].map(z=>ordered.reduce((n,[g,start])=>n+(start<z?g.attributes.position.count:0),0))
  chassis.userData.cutaway=view=>{
    shell.geometry.setDrawRange(0,limits[view]??limits[0])
    column.visible=view!==2
    for(const n of needles)n.visible=view!==2
    glass.visible=lamp.visible=!view
  }
  chassis.add(shell);
  const positions = shell.geometry.attributes.position,
    rest = positions.array.slice();
  let last = null;
  chassis.userData.deform = (dent, severity) => {
    if (dent === last) return;
    last = dent;
    positions.array.set(rest);
    // Bumper and its grille, number plate and lamps share one affine
    // displacement across their width. Long unsplit faces cannot follow
    // a curved field sampled independently by their smaller fittings.
    const caps = Array.isArray(dent) && dent.length ? [-1,1].map(side=>
      [-.8,.8].map(x=>{
        const z=side*2.07
        const [a,b,c]=bend(x,.61,z,true)
        return [a-x,b-.61,c-z]
      })) : null
    // One continuous displacement field across trim, lights and shell.
    function bend(x, y, z, anchor=false) {
      if(Array.isArray(dent) && !dent.length)return [x,y,z]
      const end=clamp((Math.abs(z)-1.84)/.16)*clamp((1.28-y)/.32)
      if(!anchor && end && caps){
        const [a,b]=caps[z>0?1:0],t=(x+.8)/1.6
        const local=end===1?[x,y,z]:bend(x,y,z,true)
        return [x,y,z].map((v,i)=>mix(local[i],v+mix(a[i],b[i],t),end))
      }
      if(Array.isArray(dent)){
        let dx=0,dy=0,dz=0,weight=0
        const axle=z<0?-1.16:1.39
        const freedom=clamp((Math.abs(z-axle)-.43)/.22)*.9
        for(const d of dent)if(d){
          const r2=(x-d.x)**2+(z-d.z)**2+(.86*(y-d.y-.64))**2
          const k=d.severity*Math.exp(-r2/.64)
          const nx=d.nx??-d.x,nz=d.nz??-.5*d.z
          weight+=k
          dx+=k*.125*nx
          dz+=k*.21*nz
          // Buckle the upper fender outward from the swept tyre envelope.
          // Preserve the aperture and never push the arch down onto a tyre.
          const arch=clamp((y-.91)/.14)*clamp((Math.abs(x)-.55)/.22)
          const fold=.65+.35*Math.cos(17*(z-d.z)+9*(x-d.x))
          dy+=k*fold*(freedom*.067+arch*(1-freedom)*.098)*
            Math.min(1,Math.hypot(nx,nz))
        }
        const scale=1/Math.max(1,weight)
        return [x+dx*freedom*scale,y+dy*scale,z+dz*freedom*scale]
      }
      const k = dent
        ? severity *
          Math.exp(-((x - dent.x) ** 2 + (z - dent.z) ** 2) / 0.86) *
          clamp((1.45 - y) * 1.8)
        : 0;
      return [x * (1 - 0.06 * k), y + 0.04 * k, z * (1 - 0.052 * k)];
    }
    if (dent)
      for (let i = 0; i < rest.length; i += 3)
        positions.array.set(bend(rest[i], rest[i + 1], rest[i + 2]), i);
    for(const [g,original] of fittings){
      const p=g.attributes.position
      p.array.set(original)
      if(dent)for(let i=0;i<original.length;i+=3)
        p.array.set(bend(original[i],original[i+1],original[i+2]),i)
      p.needsUpdate=true
      if(g===sheet)g.computeVertexNormals()
    }
    positions.needsUpdate = true;
  };
  // Revolve the radial profile around the axle. Draw both faces in one wheel instance.
  function wheelMesh(n,close){
    rims.length=0;
    function lathe(profile,tone){
      add(new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),n).rotateZ(-Math.PI/2),tone,rims);
    }
    lathe([[-.16,.226],[-.16,.327],[-.127,.375],[.127,.375],[.16,.327],[.16,.226],[-.16,.226]],0x181b21);
    lathe([[-.156,.229],[-.156,.208],[.156,.208],[.156,.229]],white);
    add(new T.CylinderGeometry(.184,.184,.026,n).rotateZ(Math.PI/2),0x646b71,rims);
    add(new T.CylinderGeometry(.061,.061,.316,10).rotateZ(Math.PI/2),amber,rims);
    for(const side of [-1,1]){
      for(let j=0;j<(close?8:5);j++){
        const a=j*2*Math.PI/(close?8:5);
        add(new T.BoxGeometry(.031,.034,.19).rotateX(.17).translate(side*.133,0,.132).rotateX(a),white,rims);
        if(close)add(new T.BoxGeometry(.013,.015,.015).translate(side*.154,0,.049).rotateX(a),black,rims);
      }
      if(close){
        lathe([[side*.161,.264],[side*.161,.274]],0x3c4047);
        for(let j=0;j<n;j++){
          const a=j*2*Math.PI/n;
          add(new T.PlaneGeometry(.126,.026).rotateZ(side*.36).translate(side*.063,0,.374).rotateX(a),0x353436,rims);
        }
      }
    }
    return mergeGeometries(rims);
  }
  const near=wheelMesh(20,true),far=wheelMesh(12,false);
  const tyres=new T.InstancedMesh(near,material,4);
  chassis.userData.range=(d,lean=false)=>{tyres.geometry=d>(lean?4.5:14)?far:near};
  tyres.frustumCulled = false;
  chassis.add(tyres);
  const mounts = [
    null,
    ...[
      [-0.345, 1.204, 0.336, 0.091],
      [0, 1.235, -0.74, 0.089],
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
