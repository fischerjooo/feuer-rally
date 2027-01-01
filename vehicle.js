import {carId,stretch,overhang as extension} from './catalogue.js'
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
  // Shared safety cell and running gear, independent coachwork from the
  // B pillars back. Overhang starts beyond the swept rear tyre envelope.
  const compact=carId==='compact', coupe=carId==='coupe', sedan=carId==='sedan', cross=carId==='cross'
  const saloon=sedan||cross, club=carId==='awd'
  const fourDoors=club||cross
  const ivory=0xf7f3e7, blue=0x1558cc, gold=0xffc52c, scarlet=0xdf281d
  const white = sedan?0x1149bf:cross?0xc51a17:0xede9dc,
    black = 0x111823,
    red = sedan?gold:cross?ivory:compact?blue:0xe33921,
    amber = compact||coupe?gold:sedan?ivory:cross?black:0x1440a4,
    alloy = 0x9cabb5;
  const mix = (a, b, t) => a + (b - a) * t,
    clamp = (t) => Math.min(1, Math.max(0, t)),
    cos = Math.cos,
    sin = Math.sin;
  const interp = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
  function fitTail(g){
    if(!extension)return
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const z=p.getZ(i)
      if(z>.3)p.setZ(i,z+stretch*clamp((z-.3)/.54)+extension*clamp((z-1.85)/.195))
    }
  }
  const windows=[], hoodPod=[]
  function windowPane(a,b,c,d){
    const g=new T.PlaneGeometry(1,1,6,3)
    const {position,uv}=g.attributes
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),v=uv.getY(i)
      position.setXYZ(i,...interp(interp(a,b,u),interp(d,c,u),v))
    }
    g.computeVertexNormals()
    windows.push(g)
  }
  windowPane(sill,[-sill[0],sill[1],sill[2]],[-header[0],header[1],header[2]],header)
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
  const roofEnd = compact?1.43:coupe?1.174:sedan?1.245:cross?1.307:1.804,
    tail = coupe?1.824:sedan?1.735:cross?1.76:1.954,
    roof = compact?1.471:coupe?1.337:saloon?1.398:1.416,
    glassBase=saloon||coupe?1.098:compact?1.065:.879,
    hatchWidth=saloon||coupe?.684:.727,
    flare = compact?.093:club?.084:coupe?.079:cross?.065:.087;
  const rise=club?.193:coupe?.172:compact?.159:sedan?.147:.182
  const spread=saloon?.132:.108
  const top = (z) =>
    z < -0.72
      ? 0.867 + (z + 0.72) * 0.148
      : z > 1.31
        ? 0.855 - (z - 1.31) * 0.126
        : 0.867 - 0.005 * (z + 0.72);
  for (const s of [-1, 1]) {
    let arch = [];
    for (const zc of [-1.16, 1.39]) {
      arch.push([zc - 0.487, 0.159, 0.883], [zc - 0.45, 0.55, 0.945]);
      for (let j = 1; j <= 11; j++) {
        let angle = (Math.PI * j) / 12;
        arch.push([zc - 0.45 * cos(angle), 0.55 + 0.50 * sin(angle), 0.949]);
      }
      arch.push([zc + 0.45, 0.55, 0.945], [zc + (zc<0?.45:.487), 0.159, 0.883]);
    }
    // Close the inner tub behind the full swept tyre envelope.
    for(const axle of [-1.16,1.39]){
      const x=s*.335
      // Inboard coil-over and upper perch. Keep the assembly on the sprung
      // side of the wheel well, clear of both full bump and steering lock.
      const strut=(t,offset=0,dz=0)=>[s*(.485-.078*t+offset),.445+.436*t,axle+dz]
      rod(strut(0),strut(1),.032,alloy)
      rod(strut(.69),strut(1),.046,0x424857)
      rod(strut(.89),strut(.96),.085,black)
      rod(strut(.91),[x,.86,axle],.051,0x495364)
      rod(strut(0),[x,.375,axle+.18],.026,0x454b52)
      rod(strut(0),[x,.375,axle-.18],.026,0x454b52)
      const coils=[]
      for(let j=0;j<=32;j++){
        const a=j*Math.PI/4
        coils.push(new T.Vector3(...strut(.29+.58*j/32,.064*cos(a),.064*sin(a))))
      }
      add(new T.TubeGeometry(new T.CatmullRomCurve3(coils),32,.012,4),0x695339)
      const row=arch.slice(axle<0?0:15,axle<0?15:30)
      for(let j=1;j<row.length;j++){
        const [a,h]=row[j-1],[b,k]=row[j]
        // Taper the inner tub toward the engine without lowering the outer arch.
        const inner=y=>axle<0?Math.min(.795,y):y
        quad([x,inner(h),a],[x,inner(k),b],[s*.6,k,b],[s*.6,h,a],0x343943)
        quad([x,inner(h),a],[x,inner(k),b],[x,.155,b],[x,.155,a],0x101217)
      }
    }
    const contour = [
      [-2.06, 0.165, 0.775],
      [-1.88, 0.159, 0.831],
      ...arch.slice(0, 15),
      [-0.704, 0.154, 0.794],
      [-0.7, 0.154, 0.794],
      [0.62, 0.154, 0.794],
      ...arch.slice(15),
      [1.94, 0.184, 0.867],
      [2.014, 0.226, 0.803],
    ];
    // Loft the bonnet and both front wings on the same stations. Keep
    // the tub below the skin even at the crest of the wheel opening.
    const nose = [], hip = [];
    let lastRow;
    for (const [z, y, x] of contour) {
      const inarch = y > 0.19 && z<1.9;
      const waist = z>.6 ? .826+.067*sin((z-.6)*2.2)-.045*clamp((z-1.77)/.244) : Math.min(
        0.823,
        0.822 - Math.max(0, Math.abs(z) - 1.81) * 0.24,
      );
      // Centre the Club flares on the simulation wheelbase.
      const shoulder =
        clamp((0.59 - Math.abs(Math.abs(z - 0.115) - 1.275)) / 0.19) * flare;
      const front = z <= -.71;
      const lip = front ? Math.max(top(z), y + .016,
        1.066 - (club||coupe?.62:.68) * (z + 1.16) ** 2) : Math.max(top(z), y + .026, 1.079 - (saloon?.39:.51)*(z-1.39)**2);
      const points = [
        [s * (x + shoulder * 0.56), y, z],
        [s * (x + 0.004 + shoulder), mix(y, lip, club?.24:.16), z],
        [s * (waist + 0.015 + shoulder*(club||coupe?1.65:1)), mix(y, lip, club||coupe?.87:.73), z],
        [s * waist, lip, z],
        [s * 0.696, lip + (front ? 0 : .014), z],
      ];
      if(z>=.62)hip.push(points[4]);
      if (front && nose.at(-1)?.[2] !== z) nose.push(points[4]);
      if (lastRow) {
        for (let l = 0; l < 4; l++){
          if(l===1 && z===-1.88){
            // Cut the brake duct into the bumper return. Fold the lip in
            // around the opening and place the grille inside the reveal.
            const panel=(u,v)=>interp(interp(lastRow[1],lastRow[2],v),interp(points[1],points[2],v),u)
            const lo=saloon?.10:.18,hi=saloon?.68:.6
            const corners=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>panel(u,v))
            const edge=[panel(.12,lo),panel(.86,lo),panel(.73,hi),panel(.09,hi)]
            const inlet=edge.map((p,j)=>{const q=interp(p,edge[(j+2)%4],.08);q[0]-=s*.026;return q})
            for(let j=0;j<4;j++){
              const k=(j+1)%4
              quad(corners[j],corners[k],edge[k],edge[j],j===0&&coupe?gold:white)
              quad(edge[j],edge[k],inlet[k],inlet[j],j===0?alloy:0x343943)
            }
            let a=inlet[0],b=inlet[1]
            for(const t of [.31,.37,.64,.70,1]){
              const d=interp(inlet[0],inlet[3],t),c=interp(inlet[1],inlet[2],t)
              quad(a,b,c,d,t===.37||t===.70?0x66707a:black)
              a=d;b=c
            }
            continue
          }
          if(l===1 && z===.62 && lastRow[0][2]===-.7){
            // Split the actual skin at the livery seams, with no floating decals.
            let a=lastRow[1],b=points[1]
            const stripes=compact?[[.14,.54,white],[.25,.65,blue],[.36,.76,gold],[.47,.87,scarlet],[1,1,white]]:
              coupe?[[.12,.12,black],[.31,.31,red],[.48,.48,gold],[1,1,white]]:
              sedan?[[.04,.34,white],[.18,.42,gold],[.27,.47,white],[.36,.51,gold],[1,1,white]]:
              cross?[[.17,.13,black],[.44,.2,ivory],[.61,.39,black],[1,1,white]]:
              [[.04,.70,white],[.13,.79,amber],[.16,.82,white],[.31,.97,red],[1,1,white]]
            for(const [u,v,tone] of stripes){
              const c=interp(points[1],points[2],v),d=interp(lastRow[1],lastRow[2],u)
              if(fourDoors){
                // The division between the front and rear doors interrupts
                // the paint, including the livery, along a single shut line.
                const l=interp(a,b,.751),r=interp(a,b,.763),u=interp(d,c,.751),v=interp(d,c,.763)
                quad(a,l,u,d,tone);quad(l,r,v,u,black);quad(r,b,c,v,tone)
              }else quad(a,b,c,d,tone)
              a=d;b=c
            }
            continue
          }
          if(fourDoors && l===2 && z===.62){
            const a=lastRow[2],b=points[2],c=points[3],d=lastRow[3]
            const i=interp(a,b,.751),j=interp(a,b,.763),k=interp(d,c,.751),m=interp(d,c,.763)
            quad(a,i,k,d,white);quad(i,j,m,k,black);quad(j,b,c,m,white)
            continue
          }
          if(fourDoors && z>.90 && z<.92 && (l===1||l===2)){
            // Follow the raised rear quarter, rather than drawing a flat
            // overlay through the wheel opening.
            const a=lastRow[l],b=points[l],c=points[l+1],d=lastRow[l+1]
            const i=interp(a,b,.788),j=interp(a,b,.842),k=interp(d,c,.788),m=interp(d,c,.842)
            quad(a,i,k,d,white);quad(i,j,m,k,black);quad(j,b,c,m,white)
            continue
          }
          quad(
            lastRow[l],
            points[l],
            points[l + 1],
            lastRow[l + 1],
            [black,white,white,white][l],
          );
        }
        let a = lastRow[0],
          b = points[0];
        quad(a, b, [s * 0.6, y, z], [s * 0.6, a[1], a[2]], inarch?0x20242b:"#120e13");
        if (inarch && y<.55) rod(a, b, 0.009, '#26262b');
      }
      lastRow = points;
    }
    // Rolled outer aperture. Keep the inboard tub tall for full jounce,
    // with more relief around the front tyre's steering sweep.
    for(const axle of [-1.16,1.39]){
      const front=axle<0
      let last
      for(let j=0;j<=12;j++){
        const t=Math.PI*j/12,v=sin(t),z=axle-.45*cos(t)
        const x=(j===0||j===12?.945:.949)+flare*.56*clamp((.59-Math.abs(z-axle))/.19)
        const outside=front?1.01+.105*v:1.012
        const y=.55+.50*v
        const bottom=y-(front?.151:.205)*v
        const row=[[s*x,y,z],[s*outside,y-.055*v,z],
          [s*outside,bottom+.018*v,z],[s*(outside-.005),bottom,z]]
        if(last)for(let k=0;k<3;k++)
          quad(last[k],row[k],row[k+1],last[k+1],k===2?black:white)
        last=row
      }
    }
    // Cabin, tapered window frames and rear quarter glass.
    const A = [s*sill[0],sill[1],sill[2]],
      B = [s*header[0],header[1],header[2]],
      C = [s * (club?.625:.572), roof, roofEnd],
      D = [s * hatchWidth, glassBase, tail];
    const E = [s * 0.755, 0.868, fourDoors?.299:.72],
      F = interp(B, C, (fourDoors?.442:coupe?.861:.712) / (roofEnd + 0.055));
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
        s * (0.923 + x * r * (club?.091:.076)),
        0.902 + y * r * (club?.056:.043),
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
          ["", white, compact?blue:red, "#151317", "#332b2b"][k],
        );
      }
      tri(mirror[4][i], mirror[4][j], [s * 0.923, 0.902, -0.555], "#5d5056");
    }
    rod(A, B, 0.02, black);
    if(s>0)windowPane(E,A,B,F)
    else windowPane(A,E,F,B)
    rod(B, C, 0.034, black);
    rod(C, D, .023, black);
    rod(F, E, 0.047, black);
    // Wide swept C pillar and inset quarter light follow the arch shoulder.
    const upper=interp(C,F,compact?.58:saloon?.13:club?.19:.27),
      lower=[s*.682,1.097,compact?1.39:coupe?1.38:saloon?tail-.19:1.66];
    const sillTurn=[s*.705,1.097,1.116];
    if(fourDoors){
      const waist=[s*.755,.868,.739]
      const divider=interp(F,upper,.54)
      if(s>0){
        windowPane(waist,E,F,divider)
        windowPane(lower,waist,divider,upper)
      }else{
        windowPane(E,waist,divider,F)
        windowPane(waist,lower,upper,divider)
      }
      tri(waist,sillTurn,lower,white)
      rod(E,waist,.023,black)
      rod(waist,lower,.018,black)
      rod(interp(waist,lower,.59),interp(divider,upper,.59),.014,black)
      rod([s*.832,.84,.302],E,.009,black)
    }else if(sedan){
      if(s>0)windowPane(lower,E,F,upper)
      else windowPane(E,lower,upper,F)
      tri(E,sillTurn,lower,white)
      rod(E,lower,.017,black)
    }else{
      quad(F,upper,lower,sillTurn,0x172832);
      tri(F,sillTurn,E,0x172832);
    }
    quad(upper,C,D,lower,white);
    const rail=[fourDoors?[s*.755,.868,.739]:E,sillTurn,lower,D];
    if(saloon||coupe){
      const end=[s*.727,.879,1.954]
      const lip=[s*.705,1.041,1.916]
      rail.push(lip,end)
      // Crown the boot lid and close it at the bumper's top edge.
      quad(D,lip,[0,lip[1],lip[2]],[0,glassBase,tail+.038],sedan?0x154ab8:cross?0xc31c1a:white)
      quad(lip,end,[0,.879,1.992],[0,lip[1],lip[2]],white)
    }
    if(compact){
      const base=[s*.727,.879,tail]
      quad(D,base,[0,.879,tail+.038],[0,glassBase,tail+.038],black)
      for(let j=0;j<4;j++)box(s*.333,.906+j*.04,1.994,.64,.018,.03,0x434957,-.2)
      rod(D,base,.018,blue)
      // Inset black intake on the broad mid-engine quarter pillar.
      const panel=(a,b)=>{const p=interp(interp(upper,C,a),interp(lower,D,a),b);p[0]+=s*.014;return p}
      for(let n=0;n<4;n++){
        const t=.12+n*.17
        quad(panel(t,.12),panel(t+.108,.12),panel(t+.108,.81),panel(t,.81),black)
      }
      // Open intakes lead into the louvred engine bay.
      const cheek=(x,y,z)=>[s*x,y,z]
      const a=cheek(.777,1.095,1.061),b=cheek(.767,1.287,1.09)
      const c=cheek(.624,1.287,1.09),d=cheek(.683,1.095,1.061)
      const e=cheek(.726,1.095,1.534),f=cheek(.67,1.239,1.45)
      quad(a,b,c,d,black);quad(a,b,f,e,blue)
      tri(b,c,f,gold);tri(a,d,e,black);tri(e,f,cheek(.631,1.138,1.509),blue)
    }
    function foot(z){
      let j=0
      while(j+2<rail.length&&z>rail[j+1][2])j++
      const a=rail[j],b=rail[j+1];
      return interp(a,b,clamp((z-a[2])/(b[2]-a[2])));
    }
    for(let j=1;j<hip.length;j++){
      const a=hip[j-1],b=hip[j];
      quad(a,b,foot(b[2]),foot(a[2]),white);
    }
    for(let j=1;j<rail.length;j++)rod(rail[j-1],rail[j],.013,black);
    rod(upper,lower,.013,black);
    if(!fourDoors)rod([s*.829,.835,.601],[s*.835,.245,.66],.005,black);
    rod(A,E,.028,black);

    const brace=Math.min(1.69,roofEnd-.05)
    rod([s * 0.53, roof-.056, brace], [-s * 0.288, 0.78, brace-.03], 0.024, alloy);
    box(s * 0.39, 0.69, 0.61, 0.45, 0.69, 0.14, black, -0.12);
    box(s * 0.39, 1.09, 0.67, 0.29, 0.24, 0.16, black);
    box(s * 0.39, 1.12, 0.757, 0.19, 0.035, 0.02, red);
    box(s * 0.745, 0.6, 0.12, 0.074, 0.49, 1.57, black);
    for (const z of [-1.16])
      box(0.8 * s, 0.2, z + 0.46, 0.31, 0.31, 0.031, red);
    const handle=fourDoors?.154:.43
    const handleX=club||coupe?.882:.858
    box(s*(handleX-.031),.754,handle,.062,.036,.158,black)
    box(s*handleX,.761,handle,.008,.009,.119,alloy)
    if(fourDoors){
      box(s*.866,.758,.721,.049,.036,.139,black)
      box(s*.893,.765,.721,.008,.009,.113,alloy)
    }
    // Swept, tapered end plates on two spoiler pedestals.
    if(coupe){
      // Separate main plane and high trailing blade.
      box(s*.576,1.184,1.861,.055,.312,.112,white,-.24)
      box(s*.839,1.32,1.903,.032,.214,.325,gold,-.09)
      box(s*.779,.236,-1.975,.066,.131,.249,black)
      box(s*.407,.167,-2.006,.812,.044,.194,black)
    }else if(saloon){
      const h=cross?.372:.205
      box(s*(cross?.669:.501),1.045+h/2,1.869,.063,h+.044,.13,white,-.21)
      if(cross)box(s*.795,1.412,1.903,.035,.12,.208,white)
    }else if(compact){
      box(s*.554,1.532,1.437,.047,.207,.129,blue,-.32)
      box(s*.765,1.603,1.53,.03,.176,.312,blue,-.12)
    }else{
      box(s*.52,1.445,1.821,.065,.126,.142,black,-.16);
      quad([s*.734,1.445,1.759],[s*.734,1.46,1.989],
           [s*.734,1.555,1.989],[s*.734,1.505,1.771],red);
    }
    // Mudflaps and their alloy retainers sit behind the rear tyres.
    box(s * 0.767, 0.263, 1.827, 0.302, 0.358, 0.032, 0x29252a, -0.14);
    box(s * 0.767, 0.196, 1.861, 0.282, 0.036, 0.014, red, -0.14);
    box(s * 0.767, 0.322, 1.841, 0.277, 0.018, 0.014, alloy, -0.14);

    // The pressed centre rises from the grille to a shallow scuttle.
    // Follow the tub at the shoulder, then roll into the shared wing edge.
    function skin(x, edge) {
      const [, rim, z] = edge;
      const t = (z + 2.06) / 1.35;
      const crown = .688 + .246 * t + .15 * sin(Math.PI * t);
      const fold = clamp((x - .16) / .52);
      const y = mix(crown, rim, fold * fold * (3 - 2 * fold));
      return [s * x, y, z];
    }
    for (const [a,b,color] of [
      [0,.19,coupe?black:white],[.19,.33,white],[.33,.369,compact?scarlet:white],
      [.369,.409,compact||coupe?gold:saloon?white:amber],[.409,.475,red],[.475,.58,white],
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
    const a=vent(.16,1.028,-1.19), b=vent(.115,.926,-1.57);
    if(sedan){
      // Forward-facing charge-air scoop tapering into the scuttle.
      const front=vent(.193,1.015,-1.543),rear=vent(.151,.986,-.906)
      quad(front,rear,[0,.986,-.906],[0,1.015,-1.543],white)
      quad(front,rear,vent(.201,.939,-.906),vent(.246,.904,-1.543),white)
      quad(front,[0,1.015,-1.543],[0,.916,-1.543],vent(.238,.916,-1.543),black)
      box(s*.096,1.011,-1.546,.191,.018,.02,white)
    }else if(!compact&&!cross){
      quad([0,1.028,-1.19],a,b,[0,.926,-1.57],white);
      quad(a,b,vent(.148,.826,-1.57),vent(.186,.889,-1.19),white);
      quad([0,1.025,-1.194],vent(.156,1.025,-1.194),vent(.17,.88,-1.194),[0,.88,-1.194],black);
    }
    for(let j=0;j<4;j++){
      const z=-1.02-j*.087;
      const i=nose.findIndex(p=>p[2]>=z)
      const l=nose[i-1],r=nose[i]
      const at=(x,d)=>{
        const p=interp(skin(x,l),skin(x,r),(d-l[2])/(r[2]-l[2]))
        p[1]+=.004
        return p
      }
      const x=sedan?.256:.203
      quad(at(x,z),at(.319,z),at(.319,z+.031),at(x,z+.031),black)
    }
  }
  function tri(a, b, c, col) {
    face([a, b, c], col);
  }
  // Fold the bumper into the wing tips. The lamps and ducts share
  // contour edges with the paint instead of intersecting the grille.
  for(const side of [-1,1]){
    let previous
    for(const [y,width,depth,tones] of [
      [.165,.775,2.06], [.21,.775,2.085,[black,black,black]],
      [.28,.775,2.06,[white,red,white]], [.47,.775,2.079,[black,cross||compact?white:black,white]],
      [.523,.775,2.081,[white,white,white]], [.553,.775,2.074,[black,black,black]],
      [.638,.775,2.068,[black,club?black:0xd9dfdf,black]], [.672,.775,2.06,[white,white,white]]
    ]){
      const row=[[0,y,-depth],[side*(.31+.11*(.64-y)),y,-depth],
                 [side*.708,y+.018,-2.061],[side*width,y,-2.06]]
      if(previous) for(let k=0;k<3;k++)
        quad(previous[k],previous[k+1],row[k+1],row[k],tones[k])
      previous=row
    }
  }
  box(0, 0.2, 0.09, 0.80, 0.091, 3.91, black);
  // Recessed cooling matrix and pressed grille vanes.
  for(let j=0;j<6;j++)box(0,.304+.027*j,-2.081,.65,.009,.009,0x3d464e)
  for(let j=0;j<3;j++)box(0,.565+.028*j,-2.079,.604,.009,.007,0x364049)
  box(0,.594,-2.086,.082,.067,.013,alloy)
  box(0,.594,-2.094,.05,.042,.006,red)
  if(cross){
    box(0,.388,-2.088,.875,.235,.024,black)
    for(let i=0;i<6;i++)box(0,.306+i*.032,-2.102,.834,.011,.009,0x68737b)
    for(const side of [-1,1])box(.422*side,.386,-2.103,.031,.251,.018,white,0,side*.22)
  }
  for(const side of [-1,1]){
    // Return the outer edges of the cooling aperture into a recessed core.
    if(!cross){
    const corner=side*.348
    quad([corner,.267,-2.103],[corner,.476,-2.103],[side*.323,.45,-2.08],[side*.323,.289,-2.08],0x202633)
    for(const [y,h,tone] of [[.267,.289,0x4c5055],[.476,.45,black]]){
      quad([0,y,-2.103],[corner,y,-2.103],[side*.323,h,-2.08],[0,h,-2.08],tone)
    }
    }
    box(side*.425,.37,-2.083,.025,.172,.032,white)
    if(sedan){
      // Clear lens ribs, dark internal dividers and a top brow.
      for(const x of [.393,.56,.665])
        box(side*x,.595,-2.076,.012,.082,.009,0x37404a)
      box(side*.518,.641,-2.074,.396,.012,.01,black)
    }
    box(side*.739,.581,-2.068,.045,.052,.018,0xff8921)
    box(side*.553,.237,-2.075,.33,.018,.024,black)
    if(!sedan&&!cross){
      box(side*.607,.371,-2.078,.145,.095,.018,black)
      box(side*.607,.371,-2.089,.118,.061,.008,0xffeaac)
    }
  }
  // Crown the roof between the screen header and the hatch.
  for(const side of [-1,1]){
    const roofAt=(x,z)=>[side*x,1.355+.037*(1-(x/.58)**2)+.008*sin(z*2)
      +(roof-1.346)*clamp((z+.055)/(roofEnd+.055)),z];
    const edges=[0,.335,.371,.466,club?.625:.575]
    // Seal the curved crown into the straight windscreen header.
    const edge=side*header[0]
    for(let i=1;i<edges.length;i++){
      const a=edges[i-1],b=edges[i]
      quad(roofAt(a,-.055),roofAt(b,-.055),[edge*b/edges.at(-1),header[1],header[2]],[edge*a/edges.at(-1),header[1],header[2]],black)
    }
    for(const [j,tone] of [compact?blue:cross?black:white,compact||coupe?gold:saloon?white:amber,compact?scarlet:red,white].entries()){
      const a=edges[j],b=edges[j+1]
      for(const [u,v] of [[-.055,.77],[.77,roofEnd+.006]])
        quad(roofAt(a,u),roofAt(b,u),roofAt(b,v),roofAt(a,v),tone)
    }
    quad([side*.226,1.385,.14],[side*.215,1.457,.14],
         [side*.184,1.428,.51],[side*.183,1.38,.66],white)
  }
  box(0,1.415,.147,.419,.066,.033,black)
  box(0,1.461,.324,.443,.018,.394,white,.073)
  if(compact){
    box(0,1.622,1.524,1.522,.052,.24,blue,-.14)
    box(0,1.645,1.638,1.522,.03,.021,gold)
  }else if(coupe){
    box(0,1.296,1.834,1.684,.046,.173,white,-.09)
    box(0,1.376,1.997,1.684,.039,.121,black,-.175)
    box(0,1.396,2.053,1.647,.023,.014,red)
  }else if(saloon){
    box(0,cross?1.417:1.25,1.895,cross?1.59:1.41,.047,.179,cross?black:white,-.14)
  }else{
    box(0,1.496,1.864,1.468,.042,.245,white,-.115);
    box(0,1.519,1.978,1.466,.024,.031,amber);
  }
  const mast=Math.min(1.3,roofEnd-.13)
  rod([0, roof+.029, mast], [0, roof+.424, mast+.17], 0.009, black);
  // Loft a single wraparound tail skin. Each course has a centre,
  // plate recess, shoulder and corner return. Paint breaks share edges.
  const courses=[
    [.201,2.002,0,0x171c22],[.286,2.074,0,black],
    [.32,2.105,0,red],[.352,2.114,0,white],
    [.456,2.129,0,white],[.49,2.108,0,black],
    [.507,2.069,0,white],[.544,2.055,.027,white],
    [.686,2.045,.026,white],[.73,2.062,0,black],
    [.808,2.057,0,white],[.841,2.033,0,white],
    [.879,1.992,0,black]
  ]
  for(const side of [-1,1]){
    let row
    for(const [y,z,recess,tone] of courses){
      const inset=clamp((y-.74)/.139)
      // Roll the upper return under the quarter panel. The old bumper
      // width projected through the shoulder beside the rear light.
      const corner=clamp((y-.49)/.196)
      const next=[[0,z-recess],[.287,z-recess],[.346,z],
        [.445,z-.006],[.681,z-.023],[.80-.073*inset,z-.077],
        [mix(.853-.043*corner,.727,inset),1.963-.009*inset]].map(([x,d])=>[side*x,y,d])
      if(row)for(let j=1;j<next.length;j++){
        const paint=y===.73&&j>=5?white:y===.456&&j===5?red:y===.456&&j===6?black:tone
        quad(row[j-1],row[j],next[j],next[j-1],paint)
      }
      row=next
    }
    // Black bezel follows the wing. Lamp lenses are inset in this frame.
    if(compact||club){
      box(side*.665,.678,2.05,.244,.332,.073,black)
      box(side*.665,.624,2.09,.19,.047,.012,gold)
      box(side*.665,.559,2.09,.19,.026,.012,ivory)
    }else{
      box(side*.608,.759,2.05,.364,.147,.054,black)
      box(side*.577,.707,2.084,.235,.017,.012,alloy)
    }
    box(side*.662,.405,2.115,.193,.037,.018,black)
    for(let i=0;i<3;i++)box(side*(.17+.104*i),.237,2.049,.018,.119,.171,black)
  }
  // Body-mounted race display and hood telemetry pod.
  box(0,.616,2.094,.806,.31,.094,black)
  box(.135,1.051,-1.326,.174,.079,.046,black,-.24,0,hoodPod)
  box(.135,.969,-1.34,.05,.15,.036,black,0,0,hoodPod)
  box(-.134,.96,-.39,.14,.225,.04,black,-.26)
  box(0,.763,2.069,.096,.039,.013,alloy)
  box(0,.763,2.081,.063,.022,.01,red)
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
    return [u*mix(hatchWidth,club?.625:.572,t),mix(glassBase,roof,t),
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
  const glazing=new T.Mesh(mergeGeometries(windows),glass.material)
  glazing.name='Windscreen and side glass'
  // A transparent visual layer, never an opaque sightline obstruction.
  glazing.raycast=()=>{}
  chassis.add(glazing)
  const lifted=(u,t,h)=>{const p=pane(u,t);p[2]+=h;return p}
  if(club){
    for(let i=-3;i<3;i++)
      rod(lifted(.16*i,.095+.013*i,.014),lifted(.16*(i+1),.108+.013*i,.014),.009,black)
    rod([-.21,.89,2.015],lifted(.03,.095,.022),.014,black)
  }
  box(0,roof+.009,roofEnd,club?1.25:1.146,.056,.099,black)
  rod(lifted(-1,0,.008),lifted(0,0,.008),.017,black)
  rod(lifted(0,0,.008),lifted(1,0,.008),.017,black)
  const [,stopY,stopZ]=lifted(0,.88,.009)
  box(0,stopY,stopZ,.55,.054,.047,black)
  // Recessed stop bar and twin hooked lenses share one emissive draw.
  const lenses=[]
  function lens(x,y,z,w,h){
    lenses.push(new T.BoxGeometry(w,h,.018).translate(x,y,z))
  }
  lens(0,stopY,stopZ+.026,.505,.032)
  for(const side of [-1,1]){
    if(compact||club){
      for(let j=0;j<(club?3:2);j++)lens(side*.665,.683+j*(club?.055:.086),2.096,.194,club?.045:.066)
    }else if(sedan){
      for(const x of [.526,.685])lenses.push(new T.CylinderGeometry(.056,.056,.017,14).rotateX(Math.PI/2).translate(side*x,.767,2.094))
    }else if(cross){
      lens(side*.608,.788,2.093,.317,.054)
      lens(side*.71,.742,2.093,.113,.035)
    }else{
      lens(side*.608,.788,2.093,.317,.052)
      lens(side*.608,.735,2.093,.317,.033)
    }
  }
  const lamp=new T.Mesh(mergeGeometries(lenses),new T.MeshBasicMaterial())
  lamps.push(lamp)
  chassis.add(lamp)
  fitTail(glazing.geometry);fitTail(sheet);fitTail(lamp.geometry)
  sheet.computeVertexNormals()
  chassis.userData.attachPanel=g=>{fitTail(g);fittings.push([g,g.attributes.position.array.slice()])}
  const fittings=[glass,lamp,glazing].map(o=>[o.geometry,o.geometry.attributes.position.array.slice()])
  chassis.userData.brakes=on=>lamp.material.color.set(on?0xff5529:0x761215)
  exterior=false // Keep harnesses, instruments and rear badge legible.
  for(const side of [-1,1]){
    const x=side*.39
    for(const offset of [-.105,.105]){
      rod([x+offset,.51,.50],[x+offset,1.03,.495],.024,red)
      rod([x+offset,1.03,.495],[x+offset,.91,1.37],.024,red)
    }
    rod([side*.656,.35,.84],[side*.518,1.29,.78],.027,alloy)
    rod([side*.518,1.29,.78],[side*.518,1.29,-.055],.027,alloy)
    box(x,.46,.33,.45,.12,.46,black)
  }
  rod([-.518,1.29,.78],[.518,1.29,.78],.027,alloy)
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
    add(new T.RingGeometry(.078,.083,24).translate(x,.819,-.364),alloy)
    for(let i=0;i<=10;i++){
      const a=-2.21+.442*i
      box(x+.067*sin(a),.819+.067*cos(a),-.362,.004,.014,.002,i>8?scarlet:ivory,0,-a)
    }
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
  const pod=new T.Mesh(mergeGeometries(hoodPod),material)
  pod.name='Hood instrument'
  pod.visible=false
  chassis.add(pod)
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
    if(club||sedan){
      for(const x of (club?[.412,.613]:[.57])){
        const y=club?.594:.368,r=club?.087:.104
        const ratio=(1+spread)/(1+rise/.475)
        add(new T.CylinderGeometry(r,r,.045,16).rotateX(Math.PI/2).scale(1,ratio,1).translate(s*x,y,-2.065),black)
        add(new T.CircleGeometry(r*.81,16).rotateY(Math.PI).scale(1,ratio,1).translate(s*x,y,-2.089),0xfff6e0)
      }
    }else{
      box(s*.512,.593,-2.072,.375,.106,.029,black)
      box(s*.514,.594,-2.088,compact?.256:.338,cross?.044:.072,.004,compact?0xffd05c:0xfff6e0)
      if(cross)box(s*.536,.369,-2.077,.208,.101,.022,black)
    }
    box(s*.335,.176,-1.37,.085,.018,.8,black);
  }
  // Group whole components by forward extent once. Keep every straddling part.
  const cutoff=g=>{g.computeBoundingBox();return g.boundingBox.min.z}
  const ordered=rigid.map(g=>[g,cutoff(g)]).sort((a,b)=>a[1]-b[1])
  const shell = new T.Mesh(mergeGeometries(ordered.map(([g])=>g)), material);
  // Form the forward clip as one pressing. Carry the lamp carriers, grille
  // and painted seams together. The rearward blend ends ahead of the struts.
  const skinPosition=shell.geometry.attributes.position
  for(let i=0;i<skinPosition.count;i++){
    const z=skinPosition.getZ(i)
    if(z>=-1.58)continue
    const x=skinPosition.getX(i),y=skinPosition.getY(i)
    const u=clamp((-z-1.58)/.48), t=u*u*(3-2*u)
    const inset=clamp((-z-1.665)/.395)
    skinPosition.setXYZ(i,x*(1+inset*spread),
      y+rise*t*clamp((y-.195)/.475),
      z+.048*inset*x*x)
  }
  // Share the normal at each diagonal of the pressed panels. Keep the
  // perimeter creases and the smooth normals on round mechanical parts.
  let first=0
  const normal=shell.geometry.attributes.normal
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3()
  const facet=(i,out)=>T.Triangle.getNormal(a.fromBufferAttribute(skinPosition,i),
    b.fromBufferAttribute(skinPosition,i+1),c.fromBufferAttribute(skinPosition,i+2),out)
  const u=new T.Vector3(),v=new T.Vector3(),middle=new T.Vector3()
  for(const [g] of ordered){
    const count=g.attributes.position.count
    if(count===6 && g.type==='BufferGeometry'){
      middle.addVectors(facet(first,u),facet(first+3,v)).normalize()
      if(u.dot(v)>.48){
        for(const j of [0,2,3,4])normal.setXYZ(first+j,middle.x,middle.y,middle.z)
        normal.setXYZ(first+1,u.x,u.y,u.z)
        normal.setXYZ(first+5,v.x,v.y,v.z)
      }
    }
    first+=count
  }
  fitTail(shell.geometry)
  const limits=[Infinity,.48,-.65].map(z=>ordered.reduce((n,[g,start])=>n+(start<z?g.attributes.position.count:0),0))
  chassis.userData.cutaway=view=>{
    shell.geometry.setDrawRange(0,limits[view]??limits[0])
    column.visible=view!==2
    for(const n of needles)n.visible=view!==2
    glazing.visible=glass.visible=lamp.visible=!view
    pod.visible=view===2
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
        const z=side<0?-2.07:2.07+stretch+extension
        const [a,b,c]=bend(x,.61,z,true)
        return [a-x,b-.61,c-z]
      })) : null
    // One continuous displacement field across trim, lights and shell.
    function bend(x, y, z, anchor=false) {
      if(Array.isArray(dent) && !dent.length)return [x,y,z]
      const rear=z-stretch
      const localZ=z<0?-z:rear<=1.85?rear:rear>=2.045+extension?rear-extension:
        1.85+(rear-1.85)*.195/(.195+extension)
      const end=clamp((localZ-1.84)/.16)*clamp((1.28-y)/.32)
      if(!anchor && end && caps){
        const [a,b]=caps[z>0?1:0],t=(x+.8)/1.6
        const local=end===1?[x,y,z]:bend(x,y,z,true)
        return [x,y,z].map((v,i)=>mix(local[i],v+mix(a[i],b[i],t),end))
      }
      if(Array.isArray(dent)){
        let dx=0,dy=0,dz=0,weight=0
        const axle=z<0?-1.16:1.39+stretch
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
    const rim=sedan?gold:cross?0x586373:ivory
    lathe([[-.156,.229],[-.156,.208],[.156,.208],[.156,.229]],rim);
    add(new T.CylinderGeometry(.184,.184,.026,n).rotateZ(Math.PI/2),0x646b71,rims);
    add(new T.CylinderGeometry(.061,.061,.316,10).rotateZ(Math.PI/2),amber,rims);
    for(const side of [-1,1]){
      const spokes=close?(sedan?10:compact?5:club?12:cross?6:8):5
      for(let j=0;j<spokes;j++){
        const a=j*2*Math.PI/spokes;
        add(new T.BoxGeometry(.031,compact?.063:club?.023:.034,.19).rotateX(.17).translate(side*.133,0,.132).rotateX(a),rim,rims);
        if(close)add(new T.BoxGeometry(.013,.015,.015).translate(side*.154,0,.049).rotateX(a),black,rims);
      }
      if(close){
        add(new T.RingGeometry(.091,.181,n).rotateY(side*Math.PI/2).translate(side*.081,0,0),alloy,rims)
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
