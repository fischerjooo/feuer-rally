import {carId,stretch,overhang as extension} from './catalogue.js'
import {sill,header} from './windshield.js'
import {finish,paint as bodyFinish} from './finishes.js'
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Rally & Chill, dist/celica.js Club shell and mirror loft, adapted to
// Feuer's axle offsets. Metres, front towards -Z. No external paint atlas.
import {shellLines,opening} from './coachwork.js'
export function vehicle(cloud=false,probe=null,wet=false,cutOffset=0) {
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
  const doorSplit=cross?.664:.751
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
  // Full stick travel sees behind the driver on wide screens. Keep
  // contiguous cabin pieces in the Driver range, without retaining the tail.
  const cabin = new Set()
  const retain = start => { for(let i=start;i<rigid.length;i++)cabin.add(rigid[i]) }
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
      // Bake sky occlusion into the tub, sill returns and upper sidewall.
      const x=Math.abs(g.attributes.position.getX(i/3)),z=g.attributes.position.getZ(i/3)
      const tub=Math.min(Math.abs(z+1.16),Math.abs(z-1.39))
      const shade=target===rims?1-.27*clamp((Math.hypot(y,z)-.26)/.10):
        exterior?1-.33*clamp((.36-y)*4)-.48*clamp((.49-tub)*10)*clamp((.99-x)*9)*clamp((.94-y)*5):1
      colors[i] = shade*rgb.r * (1 - 0.42 * film);
      colors[i + 1] = shade*rgb.g * (1 - 0.55 * film);
      colors[i + 2] = shade*rgb.b * (1 - 0.64 * film);
    }
    g.setAttribute("color", new T.Uint16BufferAttribute(Uint16Array.from(colors,v=>Math.round(v*65535)),3,true));
    const metal=c===alloy||c===0x646b71||c===0x414955||target===rims&&c===amber;
    const glass=c===0xc1d3dd||c===0xadbeca||c==="#5d5056"||c===0x1c303d;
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
  function rod(a, b, r, c, joined=false) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a));
    add(
      // Thin shut lines terminate against adjacent panels. Omit buried caps.
      new T.CylinderGeometry(r, r, v.length(), 6, 1, joined || r<=.009 && a[1]<1.6 && b[1]<1.6)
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
  // Authored section stations in metres, before fitting the rear axle.
  // Roof break, hatch foot, D-pillar height, base of glass, belt.
  const [roofEnd,tail,roof,glassBase,belt]={
    awd:     [1.545,1.954,1.433,.879,.901],
    compact: [1.425,1.954,1.452,1.065,.938],
    coupe:   [1.045,1.645,1.398,1.098,.949],
    sedan:   [1.053,1.57,1.406,1.092,.979],
    cross:   [1.076,1.571,1.397,1.103,1.003]
  }[carId]
  const hatchWidth=saloon||coupe?.684:.727;
  const rise=club?.192:coupe?.138:compact?.146:sedan?.149:.171
  // The leading return and bonnet move together ahead of the wheel envelope.
  const projection=compact?.033:sedan?-.055:coupe?-.04:cross?-.026:0
  const spread=saloon?.132:.108
  const lines=shellLines(carId)
  const blendRise=z=>{const u=clamp((-z-1.58)/.48);return rise*u*u*(3-2*u)}
  // Shared transverse rows keep the bumper and return stitched even
  // through the nonlinear corner wrap and chin taper below.
  const apexEdge=[.165,.201,.244,.488,.488+.017,.56-.019,.56,.654,.672]
  for (const s of [-1, 1]) {
    const arch=[...opening(carId,true,cutOffset),...opening(carId,false,cutOffset)]
    // Close the inner tub behind the full swept tyre envelope.
    for(const axle of [-1.16,1.39]){
      const x=s*.335
      // Inboard coil-over and upper perch. Keep the assembly on the sprung
      // side of the wheel well, clear of both full bump and steering lock.
      const strut=(t,offset=0,dz=0)=>[s*(.485-.078*t+offset),.445+.436*t,axle+dz]
      rod(strut(0),strut(1),.032,alloy,true)
      rod(strut(.69),strut(1),.046,0x424857,true)
      rod(strut(.89),strut(.96),.085,black)
      rod(strut(.91),[x,.86,axle],.051,0x495364)
      rod(strut(0),[x,.375,axle+.18],.026,0x454b52,true)
      rod(strut(0),[x,.375,axle-.18],.026,0x454b52,true)
      const coils=[]
      for(let j=0;j<=32;j++){
        const a=j*Math.PI/4
        coils.push(new T.Vector3(...strut(.29+.58*j/32,.064*cos(a),.064*sin(a))))
      }
      add(new T.TubeGeometry(new T.CatmullRomCurve3(coils),32,.012,4),0x695339)
      const row=Array.from({length:13},(_,j)=>{
        const t=Math.PI*j/12
        return [axle-.45*cos(t),.55+.48*sin(t)]
      })
      row.unshift([axle-.487,.159]);row.push([axle+.481,.159])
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
      [-1.88, 0.159, 0.91],
      ...arch.slice(0, 15),
      [-0.665, 0.154, 0.794],
      [-0.655, 0.154, 0.794],
      [0.62, 0.154, 0.794],
      ...arch.slice(15),
      [1.94, 0.184, 0.867],
      [2.014, 0.226, 0.803],
    ];
    const nose = [], hip = [],doors=[];
    let lastRow;
    for (const [index,[z,y,x]] of contour.entries()) {
      const inarch = y > .19 && z<1.9
      const {z:station,h,x:breadth,roll:rake}=lines[index]
      const press=clamp((-station-.69)/.23)*clamp((station+1.95)/.34)
      const width=breadth+(compact?.098:sedan?.025:coupe?.026:.022)*clamp((station-.51)/.56)*clamp((1.99-station)/.32)+press*(sedan?.081:compact?.07:cross?.068:coupe?.061:.063),roll=rake*(1-press*.39)
      const deck=h-blendRise(station)
      const front=station<=-.71
      const outer=front?width-(coupe?.032:club?.044:compact?.066:sedan?.085:.065):width-(sedan?.098:compact?.048:.036)
      const points=[
        [s*x,y,z],
        [s*(x+(inarch?.005:.01)),y+(inarch?(club?.036:.027):.051),z],
        [s*width,deck-roll,station],
        [s*outer,deck-roll*.19,station],
        [s*.696,deck,station]
      ]
      if(cross&&index===0){
        points[1]=[s*.775,apexEdge[1],-2.06]
        points[2]=[s*.775,apexEdge.at(-1),-2.06]
      }
      if(index>=18&&index<=20)doors.push(points)
      if(station>=.62)hip.push(points[4])
      if(front)nose.push(points[4])
      if (lastRow) {
        for (let l = 0; l < 4; l++){
          if(l===1 && index===2){
            // Return the bumper into the wing with a bent leading edge
            // rather than a single triangular cheek.
            const a=lastRow[1],b=points[1],c=points[2],d=lastRow[2]
            const fold=(x,y,t)=>{const q=interp(x,y,t);q[0]+=s*(coupe?.046:sedan?.019:club?.034:.028);return q}
            if(cross){
              const mid=interp(fold(a,d,.54),fold(b,c,.54),.5)
              for(const [u,v] of [[a,b],[b,c],[c,d],[d,a]])tri(u,v,mid,white)
              continue
            }
            const l=fold(a,d,.54),r=fold(b,c,.54)
            quad(a,b,r,l,white);quad(l,r,c,d,white)
            continue
          }
          if(l===1 && z===-1.88){
            // Cut the brake duct into the bumper return. Fold the lip in
            // around the opening and place the grille inside the reveal.
            const panel=(u,v)=>interp(interp(lastRow[1],lastRow[2],v),interp(points[1],points[2],v),u)
            const lo=saloon?.10:.18,hi=saloon?.68:.6
            const corners=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>panel(u,v))
            const edge=[panel(.12,lo),panel(.86,lo),panel(.73,hi),panel(.09,hi)]
            const inlet=edge.map((p,j)=>{const q=interp(p,edge[(j+2)%4],.08);q[0]-=s*.026;return q})
            const fins=[.31,.37,.64,.70,1]
            for(let j=0;j<4;j++){
              const k=(j+1)%4
              if(cross&&j===3){
                const seam=apexEdge.slice(1).map(y=>[s*.775,y,-2.06])
                for(let n=seam.length-1;n>0;n--)
                  tri(seam[n],seam[n-1],n>=3?edge[3]:edge[0],white)
                tri(seam[2],edge[0],edge[3],white)
              }else quad(corners[j],corners[k],edge[k],edge[j],j===0&&coupe?gold:white)
              if(cross&&(j===1||j===3)){
                // Split the return at every fin before wrapping the bumper.
                let a=inlet[k]
                tri(edge[j],edge[k],a,0x343943)
                for(const u of (j===3?fins:[.30,.36,.63,.69,1])){
                  const b=interp(inlet[k],inlet[j],u)
                  tri(edge[j],a,b,0x343943)
                  a=b
                }
              }else quad(edge[j],edge[k],inlet[k],inlet[j],j===0?alloy:0x343943)
            }
            let a=inlet[0],b=inlet[1]
            for(const t of fins){
              const d=interp(inlet[0],inlet[3],t),c=interp(inlet[1],inlet[2],t)
              quad(a,b,c,d,t===.37||t===.70?0x66707a:black)
              a=d;b=c
            }
            continue
          }
          if(l===1 && z===.62 && lastRow[0][2]===-.655){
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
                const l=interp(a,b,doorSplit),r=interp(a,b,doorSplit+.012),u=interp(d,c,doorSplit),v=interp(d,c,doorSplit+.012)
                quad(a,l,u,d,tone);quad(l,r,v,u,black);quad(r,b,c,v,tone)
              }else quad(a,b,c,d,tone)
              a=d;b=c
            }
            continue
          }
          if(compact && index===20 && l===1){
            // Separate lower feed below the engine cover. Keep the sill
            // and arch endpoints of this flared panel welded to the shell.
            const skin=[lastRow[1],points[1],points[2],lastRow[2]]
            const surface=(u,v)=>interp(interp(skin[0],skin[1],u),interp(skin[3],skin[2],u),v)
            const lip=[surface(.17,.28),surface(.73,.26),surface(.86,.72),surface(.18,.76)]
            const core=lip.map(v=>[v[0]-s*.049,v[1],v[2]+.021])
            for(let i=0;i<4;i++){
              const j=(i+1)%4
              quad(skin[i],skin[j],lip[j],lip[i],i===2?white:blue)
              quad(lip[i],lip[j],core[j],core[i],i===0?0x45546a:0x161e28)
            }
            quad(...core,black)
            continue
          }
          if(coupe && index===20 && l===1){
            // Flared quarter feeds a tall, forward-facing cooler duct.
            // Cut the pressing between the door and rear well, then return
            // the four edges to an inset backing in the same body draw.
            const skin=[lastRow[1],points[1],points[2],lastRow[2]]
            const mouth=[[.847,.266,.645],[1.024,.266,.805],
                         [1.046,.963,.803],[.917,.963,.638]]
              .map(([x,y,z])=>[s*x,y,z])
            const back=mouth.map(([x,y,z])=>[x-s*.074,y,z+.032])
            for(let n=0;n<4;n++){
              const j=(n+1)%4
              quad(skin[n],skin[j],mouth[j],mouth[n],n===0?gold:white)
              quad(mouth[n],mouth[j],back[j],back[n],n===0?alloy:0x292c31)
            }
            quad(...back,black)
            continue
          }
          if(fourDoors && l===2 && z===.62){
            const a=lastRow[2],b=points[2],c=points[3],d=lastRow[3]
            const i=interp(a,b,doorSplit),j=interp(a,b,doorSplit+.012),k=interp(d,c,doorSplit),m=interp(d,c,doorSplit+.012)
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
            [inarch?white:black,white,white,white][l],
          );
        }
        let a = lastRow[0],
          b = points[0];
        if((index>=3&&index<=16)||(index>=21&&index<=34)){
          const axle=z<0?-1.16:1.39
          const well=(j)=>{
            const t=(j-1)*Math.PI/12
            return j===0||j===14?[s*.6,.159,axle+(j===0?-.487:.481)]:
              [s*.6,.55+.48*sin(t),axle-.45*cos(t)]
          }
          const k=index-(z<0?2:20)
          const inner=q=>[q[0]-s*(q[1]<.45?.029:.004),q[1],q[2]]
          quad(a,b,inner(b),inner(a),0x1a1d22)
          const shoulder=j=>[s*(j===0||j===14?.814:j===1||j===13?.928:sedan&&axle>0?.95:.975),well(j)[1],well(j)[2]]
          const l=shoulder(k-1),r=shoulder(k)
          const under=p=>[p[0]-s*.009,p[1]-.005,p[2]]
          const c=under(lastRow[2]),d=under(points[2])
          if(k<=2||k>=14)c[0]-=s*.055
          if(k<=1||k>=13)d[0]-=s*.055
          // At each foot the liner returns directly to the opening.
          // Close the end of the curved wall into this lower return.
          if(k===1||k===14){
            quad(inner(a),inner(b),r,l,0x22262c)
            if(k===1)tri(inner(b),d,r,0x22262c)
            else tri(inner(a),c,l,0x22262c)
          }else{
            quad(inner(a),inner(b),d,c,0x22262c)
            quad(c,d,r,l,0x22262c)
          }
          quad(l,r,well(k),well(k-1),0x20242b)
        }else quad(a,b,[s*.6,y,z],[s*.6,a[1],a[2]],black)
      }
      lastRow=points
    }
    // Cabin, tapered window frames and rear quarter glass.
    const A = [s*sill[0],sill[1],sill[2]],
      B = [s*header[0],header[1],header[2]],
      C = [s * (club?.625:sedan?.56:cross?.581:.572), roof, roofEnd],
      D = [s * hatchWidth, glassBase, tail];
    const E = [s * 0.755, belt, cross?.192:fourDoors?.299:compact?.614:coupe?.823:.62],
      F = interp(B, C, ((cross?.245:fourDoors?.387:coupe?.694:compact?.637:.614)-header[2])/(roofEnd-header[2]));
    rod([s * .816, .973, -.567], [s * 1.01, 1.076, -.582], 0.019, black);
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
        s * (1.053 + x * r * (club?.091:.076)),
        1.091 + y * r * (club?.056:.043),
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

      tri(mirror[0][i], mirror[0][j], [s * 1.053, 1.091, -0.636], "#2c2525");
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
      tri(mirror[4][i], mirror[4][j], [s * 1.053, 1.091, -0.555], "#5d5056");
    }
    rod(A, B, 0.02, black);
    if(s>0)windowPane(E,A,B,F)
    else windowPane(A,E,F,B)
    const upperFrame=rigid.length
    const centreRail=interp(B,C,(.77-header[2])/(roofEnd-header[2]))
    centreRail[1]+=sedan?.049:cross?.044:compact?.043:coupe?.012:.019
    rod(B,centreRail,.032,black);rod(centreRail,C,.032,black)
    tri(B,centreRail,C,black)
    rod(C, D, sedan?.014:cross?.013:.023, black);
    rod(F, E, sedan?.029:cross?.033:0.047, cross?white:black);
    retain(upperFrame)
    // Wide swept C pillar and inset quarter light follow the arch shoulder.
    const upper=interp(C,F,cross?.139:sedan?.16:compact?.58:saloon?.13:club?.121:coupe?.16:.27),
      lower=club?[s*.69,1.069,1.642]:[s*.682,1.097,cross?1.314:sedan?1.267:compact?1.39:coupe?1.38:saloon?tail-.19:1.66];
    const sillTurn=[s*.705,1.097,1.116];
    if(fourDoors){
      const waist=[s*.755,club?.993:belt,.739]
      const divider=interp(F,upper,cross?.78:.54)
      if(s>0){
        windowPane(waist,E,F,divider)
        windowPane(lower,waist,divider,upper)
      }else{
        windowPane(E,waist,divider,F)
        windowPane(waist,lower,upper,divider)
      }
      
      rod(E,waist,.023,black)
      rod(waist,lower,.018,black)
      if(cross)rod(waist,divider,.014,black)
      else rod(interp(waist,lower,.59),interp(divider,upper,.59),.014,black)
      rod([s*.832,belt-.025,cross?.192:.302],E,.009,black)
    }else if(sedan){
      // Clip the trailing corner of the fixed quarter light into the sail.
      const corner=interp(upper,lower,.68)
      const foot=interp(E,lower,.855)
      if(s>0)windowPane(foot,E,F,upper)
      else windowPane(E,foot,upper,F)
      tri(foot,upper,corner,0x182835)
      tri(foot,corner,lower,white)
      rod(foot,corner,.012,black)
      
      rod(E,lower,.017,black)
    }else{
      quad(F,upper,lower,sillTurn,0x172832);
      tri(F,sillTurn,E,0x172832);
    }
    quad(upper,C,D,lower,white);
    const rail=[fourDoors?[s*.755,club?.993:belt,.739]:E,...(fourDoors||sedan?[]:[sillTurn]),lower,D];
    if(saloon||coupe){
      const end=[s*.727,.879,1.954]
      // Three distinct boot sections. The stamped central crown terminates
      // in a rolled lip above the lamp panel, clear of the backlight.
      const ledge=[s*(coupe?.762:.735),sedan?1.077:cross?1.103:1.082,1.866]
      const lip=[s*.721,ledge[1]-(cross?.026:.048),1.942]
      rail.push(ledge,lip,end)
      const crown=[0,ledge[1]+(sedan?.018:.009),1.889]
      const fold=[0,lip[1]+.006,1.973]
      const paint=sedan?0x154ab8:cross?0xc31c1a:white
      quad(D,ledge,crown,[0,glassBase,tail+.038],paint)
      quad(ledge,lip,fold,crown,paint)
      quad(lip,end,[0,.879,1.992],fold,paint)
      rod(D,ledge,.006,black)
      rod(ledge,lip,.006,black)
      rod(lip,end,.006,black)
    }
    if(compact){
      const base=[s*.727,.879,tail]
      // Return the clamshell from the rear glass to the lamp panel.
      // A narrow recessed extractor runs under the lower seal.
      const p=(x,y,z)=>[s*x,y,z]
      let last=[base,p(0,.879,tail+.038)]
      for(const [y,z,tone] of [[.928,1.982,white],[.95,1.966,black],
          [.969,1.987,0x383e42],[1.039,1.974,white],[glassBase,tail,black]]){
        const next=[p(.727,y,z),p(0,y,z+.038)]
        quad(...last,next[1],next[0],tone)
        // Close each course against its own straight hatch rail. A fan
        // to the upper corner overlaps where the extractor turns back.
        const rail=q=>p(.727,q[1],tail)
        if(last[0]!==base)tri(last[0],next[0],rail(last[0]),white)
        if(y!==glassBase)tri(rail(last[0]),next[0],rail(next[0]),white)
        last=next
      }
      // The leading edge runs beside the B pillar. A bevel and a
      // recessed throat return to the quarter, then a folded spine
      // joins the roof rail and the haunch at the tail.
      const rim=[p(.663,1.078,.881),p(.553,1.402,.957),
        p(.875,1.402,.957),p(1.025,1.077,.881)]
      const inner=rim.map(v=>interp(v,p(.793,1.241,.937),.136))
      const back=inner.map(v=>interp(v,p(.791,1.239,1.55),.182))
      const mid=[p(.654,1.081,1.414),p(.555,1.442,1.355),
        p(.776,1.416,1.348),p(1.024,1.085,1.473)]
      const aft=[D,C,p(.664,1.396,1.496),p(.878,1.054,1.883)]
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        quad(rim[i],rim[j],inner[j],inner[i],i===3?blue:white)
        quad(inner[i],inner[j],back[j],back[i],i===3?0x4a5358:0x171c22)
        quad(rim[j],rim[i],mid[i],mid[j],i===2?0x22313a:white)
        quad(mid[j],mid[i],aft[i],aft[j],white)
      }
      quad(...back,black)
      quad(...aft,white)
      for(const t of [.24,.49,.74]){
        const l=interp(back[0],back[1],t),r=interp(back[3],back[2],t)
        const edge=v=>[v[0],v[1]+.013,v[2]-.029]
        quad(l,r,edge(r),edge(l),alloy)
      }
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
    for(let j=1;j<rail.length;j++)rod(rail[j-1],rail[j],.013,black,true);
    rod(upper,sedan?interp(upper,lower,.68):lower,.013,black);
    // Door gaps and pulls use the actual sill-to-swage interpolation.
    const jamb=(lo,hi,t)=>[1,2,3].map(n=>interp(doors[lo][n],doors[hi][n],t))
    const shut=points=>{
      let last
      for(const [x,y,z] of points){
        const p=[x+s*.007,y,z]
        if(last)rod(last,p,.008,black,true)
        last=p
      }
    }
    shut(doors[0].slice(1,4))
    if(!fourDoors)shut(doors[1].slice(1,4))
    rod(A,E,.025,black)
    // Close scuttle and door shoulder to the independent glazing line.
    quad(A,E,[s*.696,lines[19].h,.62],[s*.696,lines[16].h,-.71],white)
    // Cowl is stitched to the actual last bonnet row below.

    const brace=Math.min(1.69,roofEnd-.05)
    rod([s * 0.53, roof-.056, brace], [-s * 0.288, 0.78, brace-.03], 0.024, alloy);
    const seatStart=rigid.length
    box(s * 0.39, 0.69, 0.61, 0.45, 0.69, 0.14, black, -0.12);
    // Taper the upper bolster into the integrated head restraint.
    const cushion=(x,y,z)=>[s*.39+x,y,z]
    const padEdge=[[-.194,.983],[-.14,1.158],[-.103,1.202],[.103,1.202],[.14,1.158],[.194,.983]]
    for(let i=1;i<padEdge.length;i++){
      const a=padEdge[i-1],b=padEdge[i]
      quad(cushion(...a,.584),cushion(...b,.584),cushion(...b,.748),cushion(...a,.748),0x252b33)
      for(const z of [.584,.748])tri(cushion(0,.987,z),cushion(...a,z),cushion(...b,z),black)
    }
    box(s * 0.39, 1.12, 0.757, 0.19, 0.035, 0.02, red);
    retain(seatStart)
    for (const z of [-1.16])
      box(0.8 * s, 0.2, z + 0.46, 0.31, 0.31, 0.031, red);
    const handle=(lo,hi,t,length)=>{
      const [a,b]=jamb(lo,hi,t)
      const [x,y,z]=interp(a,b,.735)
      const depth=lo?.095:.088
      box(x-s*(depth*.5-(coupe?.067:.045)),y,z,depth,.038,length,black)
      box(x+s*(coupe?.07:.048),y+.006,z,.007,.009,length*.79,alloy)
    }
    handle(0,1,cross?.553:fourDoors?.625:compact?.822:coupe?.83:.807,club?.132:.158)
    if(fourDoors)handle(1,2,.382,.126)
    if(coupe){
      // Splitter rises around the outer brake ducts into the wing.
      const rim=[[0,.152,-2.221],[.602,.152,-2.221],[.716,.214,-2.218],
        [.757,.373,-2.195],[.765,.447,-2.121],[.811,.523,-1.955]]
      const base=[[0,.165,-1.99],[.602,.165,-1.99],[.72,.16,-1.99],
        [.766,.176,-2.056],[.767,.263,-1.982],[.77,.398,-1.965]]
      const at=([x,y,z])=>[s*x,y,z]
      const edge=([x,y,z])=>[s*x,y-.024,z+.007]
      for(let j=1;j<rim.length;j++){
        quad(at(rim[j-1]),at(rim[j]),at(base[j]),at(base[j-1]),j<3?gold:white)
        quad(edge(rim[j-1]),edge(rim[j]),at(rim[j]),at(rim[j-1]),j<3?black:gold)
      }
    }
    // Mudflaps and their alloy retainers sit behind the rear tyres.
    box(s * 0.767, 0.263, 1.827, 0.302, 0.358, 0.032, 0x29252a, -0.14);
    box(s * 0.767, 0.196, 1.861, 0.282, 0.036, 0.014, red, -0.14);
    box(s * 0.767, 0.322, 1.841, 0.277, 0.018, 0.014, alloy, -0.14);

    // The pressed centre rises from the grille to a shallow scuttle.
    // Roll the bonnet into the independently authored shoulder.
    function skin(x, edge) {
      const [, rim, z] = edge;
      const t = (z + 2.06) / 1.35;
      // Broad cross-flow deck, wedge, low radiator panel and saloon pressings.
      const arc=sin(Math.PI*t)
      const crown=rim-arc*(club?.039:compact?.048:sedan?.067:coupe?.052:.058)-.065*t*t
      const flute=clamp((x-.19)/.14)*clamp((.475-x)/.106)
      const rib=arc*flute*(cross?.012:compact?-.028:coupe?.016:club?.01:0)
      const fold=clamp((x-.4)/.26);
      const y = mix(crown, rim, fold * fold * (3 - 2 * fold));
      return [s * x, y+rib, z];
    }
    for (const [a,b,color] of [
      [0,.19,coupe?black:white],[.19,.33,white],[.33,.369,compact?scarlet:white],
      [.369,.409,compact||coupe?gold:saloon?white:amber],[.409,.475,red],[.475,.58,white],
      [.58,.685,white],[.685,.696,0x35383c],
    ]) {
      for(const [edge,y,tone] of [[nose[0],.666,white],[nose.at(-1),.845,black]]){
        quad(skin(a,edge),skin(b,edge),[s*b,y,edge[2]],[s*a,y,edge[2]],tone);
      }
      const frame=x=>interp([0,sill[1],sill[2]],A,x/.696)
      quad(frame(a),frame(b),skin(b,nose.at(-1)),skin(a,nose.at(-1)),black)
      for(let i=1;i<nose.length;i++){
        const near=nose[i],far=nose[i-1];
        // Stamp the vents into the same four station edges as the paint.
        // Full sheets under raised blades would bleed through at grazing angles.
        const A=skin(a,near),B=skin(b,near),C=skin(b,far),D=skin(a,far)
        const bay=club?a===.19&&i>=7&&i<=10:
          compact?a===0&&i===2:
          coupe?a===0&&i>=5&&i<=8:
          cross?a<.33&&i>=4&&i<=6:false
        if(!bay){quad(A,B,C,D,color);continue}
        const left=a===0?(compact?.08:.16):cross?0:.055
        const right=cross&&a===0?1:cross?.88-(i-4)*.16:.94
        const p=interp(A,B,left),q=interp(A,B,right)
        const r=interp(D,C,right),t=interp(D,C,left)
        if(left)quad(A,p,t,D,color)
        if(right<1)quad(q,B,C,r,color)
        const lip=(a,b)=>{const k=interp(a,b,compact?.28:.37);k[1]+=coupe?.024:cross?.005:.013;return k}
        const u=lip(p,t),v=lip(q,r)
        quad(p,q,v,u,black)
        quad(u,v,r,t,coupe?0x30363b:color)
        if(left)tri(p,u,t,color)
        if(right<1)tri(q,r,v,color)
      }
    }
    // Taper the extractor into the crown, with a recessed dark throat.
    const vent=(x,y,z)=>[s*x,y,z];
    if(sedan){
      // Forward-facing charge-air scoop tapering into the scuttle.
      const front=vent(.193,1.003,-1.543),rear=vent(.151,1.001,-.906)
      quad(front,rear,[0,1.001,-.906],[0,1.003,-1.543],white)
      quad(front,rear,vent(.201,.939,-.906),vent(.246,.904,-1.543),white)
      quad(front,[0,1.003,-1.543],[0,.916,-1.543],vent(.238,.916,-1.543),black)
      box(s*.096,.998,-1.546,.191,.018,.02,white)
    }
  }
  function tri(a, b, c, col) {
    face([a, b, c], col);
  }
  // Measurements in the local front pressing, before the wing blend.
  // [upper mouth half-width, lower half-width, bumper projection, sweep]
  const [chin,skirt,reach,sweep]={
    awd:[.292,.32,.061,.081], compact:[.216,.341,.045,.127],
    coupe:[.455,.412,.113,.069], sedan:[.354,.254,.095,.152],
    cross:[.384,.401,.083,.134]
  }[carId]
  const bezel=0x191f26, reflector=0xc1d3dd
  // Polished reflector, recessed lens and shadowed reveal all share the
  // existing body draw. Break the lens into sky and road facing facets.
  function light(side,x,y,w,h,round,tilt,depth,tint){
    const outline=round?Array.from({length:12},(_,i)=>[cos(i*Math.PI/6),sin(i*Math.PI/6)]):
      [[-1,-.58],[-.89,-1],[.82,-1],[1,-.44],[1,.71],[.91,1],[-.91,1],[-1,.68]]
    function point(u,v,k,d){
      return [side*(x+w*u*k),y+(h*v+tilt*u)*k,-depth-d]
    }
    const ring=(k,d)=>outline.map(([u,v])=>point(u,v,k,d))
    let last=ring(1,-.078)
    for(const [k,d,tone] of [[1,.004,bezel],[.89,.007,alloy],[.77,-.018,black],[.64,-.012,reflector]]){
      const next=ring(k,d)
      for(let i=0;i<next.length;i++){
        const j=(i+1)%next.length
        quad(last[i],last[j],next[j],next[i],tone)
      }
      last=next
    }
    const bulb=point(0,-.13,1,.001)
    for(let i=0;i<last.length;i++)
      tri(last[i],last[(i+1)%last.length],bulb,outline[i][1]>0?0xadbeca:tint)
  }
  for(const side of [-1,1]){
    // Raised impact beam, rolled lower lip and corners that turn back into
    // the wing. The centre aperture has no skin behind the recessed fins.
    const r=(x,y,d)=>[side*x,y,-d]
    // Splitter height, sill radius and beam step follow each body.
    const sillY=club?.207:coupe?.15:compact?.228:sedan?.19:.165
    const lipY=club?.254:coupe?.191:compact?.263:sedan?.241:.201
    const floor=club?.291:coupe?.24:compact?.294:sedan?.272:.244
    const beam=club?.434:coupe?.471:compact?.46:sedan?.445:.488
    const brow=club?.523:coupe?.534:compact?.524:sedan?.529:.56
    const rows=[
      [sillY,skirt,2.06,black],[lipY,skirt+.023,2.06+reach*(coupe?1.1:sedan?.55:.8),coupe?gold:black],
      [floor,skirt,2.052+reach,white],[beam,chin,2.05+reach,white],
      [beam+.017,chin-.014,2.066+reach,club||compact?black:white],
      [brow-.019,.31,2.043+reach,club||compact?black:white],[brow,.31,2.054,white],
      [.654,.31,2.05,black],[.672,.31,2.06,white]
    ].map(([y,w,d,tone],row)=>({tone,p:[r(0,y,d),r(w,y,d),r(.709,y,2.06+(d-2.06)*(coupe?.83:sedan?.42:.62)),
        r(.769,y,2.06+(d-2.06)*(y>=beam&&y<brow?.68:.28)),r(.775,cross?apexEdge[row]:y,2.06)]}))
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1].p,b=rows[j].p
      for(let i=0;i<4;i++){
        if(i===0 && (j===3||j===7))continue
        if((cross||compact||coupe||club)&&j===3&&i===1){
          const edge=(u,v)=>interp(interp(a[1],a[2],u),interp(b[1],b[2],u),v)
          const vents=club?2:1
          for(let n=0;n<vents;n++){
            const l=n/vents,h=(n+1)/vents
            const panel=[edge(l,0),edge(h,0),edge(h,1),edge(l,1)]
            const opening=cross?[edge(.21,.125),edge(.94,.16),edge(.85,.86),edge(.29,.78)]:
              compact?[edge(.23,.22),edge(.88,.22),edge(.74,.73),edge(.32,.73)]:
              coupe?[edge(.08,.09),edge(.89,.09),edge(.96,.94),edge(.08,.94)]:
              [edge(l+.08,.12),edge(h-.055,.12),edge(h-.093,.87),edge(l+.07,.87)]
            const core=opening.map(([x,y,z])=>[x,y,z+(cross?.062:.041)])
            for(let q=0;q<4;q++){
              const k=(q+1)%4
              quad(panel[q],panel[k],opening[k],opening[q],white)
              quad(opening[q],opening[k],core[k],core[q],q===0?0x484854:bezel)
            }
            quad(...core,black)
          }
          continue
        }
        const tone=j===7&&i>1&&saloon?white:
          j===6&&(club||coupe)?black:j===2&&i===1&&!saloon?red:rows[j].tone
        quad(a[i],a[i+1],b[i+1],b[i],tone)
      }
    }
    const inlet=[...rows[2].p.slice(0,2),rows[3].p[1],rows[3].p[0]]
    const back=[r(0,floor+.012,2.047),r(skirt-.028,floor+.012,2.047),r(chin-.028,beam-.012,2.047),r(0,beam-.012,2.047)]
    for(let i=0;i<3;i++)quad(inlet[i],inlet[i+1],back[i+1],back[i],i===0?0x4a5057:bezel)
    quad(...back,black)
    for(let j=0;j<6;j++){
      const y=mix(floor+.019,beam-.033,j/5),w=mix(skirt,chin,j/5)-.032
      quad(r(0,y,2.05),r(w,y,2.05),r(w,y+.012,2.057),r(0,y+.012,2.057),cross?alloy:0x72808b)
    }
    // Cut the upper grille out of the skin. A painted surround carries
    // the lamp corners into the throat, with no coplanar backing sheet.
    const lower=club?.27:compact?.143:sedan?.222:coupe?.31:.247
    const upper=club?.292:compact?.235:sedan?.30:coupe?.31:.297
    const frame=club?alloy:coupe?bezel:white
    const lip=[r(0,brow+.006,2.072),r(lower,brow+.006,2.072),
      r(upper,.647,2.068),r(0,.647,2.068)]
    const throat=lip.map(([x,y,z])=>[x*.96,mix(y,.598,.12),z+.034])
    const border=[...rows[6].p.slice(0,2),rows[7].p[1],rows[7].p[0]]
    for(let i=0;i<3;i++){
      quad(border[i],border[i+1],lip[i+1],lip[i],frame)
      quad(lip[i],lip[i+1],throat[i+1],throat[i],i===0?0x454c54:black)
    }
    quad(...throat,0x0a1016)
    const slats=coupe?4:club?3:compact?1:2
    for(let j=1;j<=slats;j++){
      const t=j/(slats+1), y=mix(brow+.006,.647,t), w=mix(lower,upper,t)*.96
      quad(r(0,y,2.051),r(w,y,2.051),r(w,y+.007,2.055),r(0,y+.007,2.055),coupe?alloy:0x49525a)
    }
    if(club){
      for(const x of [.411,.608])light(side,x,.597,.095,.089,true,0,2.093,0xffedbc)
    }else{
      const tilt=sedan?.021:cross?.007:compact?.008:0
      light(side,.511,.595,compact?.162:.194,cross?.054:.058,false,tilt,2.094,compact?0xffcc74:0xfff5d2)
    }
    const deep=2.082+reach*.82
    if(sedan)light(side,.557,.36,.114,.097,true,0,deep,0xffeaba)
    else if(club)light(side,.59,.473,.092,.026,false,0,deep,0xffb842)
    box(side*.738,.578,-2.071,.045,.048,.022,0xff8921)
  }
  if(club)box(0,.602,-2.063,.024,.104,.023,alloy)
  box(0,.2,.09,.80,.091,3.91,black)
  // Crown the roof between the screen header and the hatch.
  for(const side of [-1,1]){
    const crownStart=rigid.length
    const roofAt=(x,z)=>{
      const t=clamp((z-header[2])/(roofEnd-header[2]))
      const bow=sedan?.049:compact?.052:coupe?.015:club?.013:.046
      return [side*x,mix(header[1],roof,t)+.031*(1-(x/.626)**2)+bow* Math.sin(Math.PI*t),z]
    }
    const edges=[0,.335,.371,.466,club?.625:sedan?.56:cross?.581:.575]
    // Seal the curved crown into the straight windscreen header.
    const edge=side*header[0]
    for(let i=1;i<edges.length;i++){
      const a=edges[i-1],b=edges[i]
      quad(roofAt(a,header[2]),roofAt(b,header[2]),[edge*b/edges.at(-1),header[1],header[2]],[edge*a/edges.at(-1),header[1],header[2]],black)
    }
    for(const [j,tone] of [compact?blue:cross?black:white,compact||coupe?gold:saloon?white:amber,compact?scarlet:red,white].entries()){
      const a=edges[j],b=edges[j+1]
      for(const [u,v] of [[header[2],.77],[.77,roofEnd+.006]])
        quad(roofAt(a,u),roofAt(b,u),roofAt(b,v),roofAt(a,v),tone)
    }
    retain(crownStart)
    if(cross){
      // Return both cheeks and the trailing edge into the roof skin.
      const a=[0,1.531,.264],b=[side*.195,1.524,.264]
      const c=[side*.157,1.438,.61],d=[0,1.448,.61]
      const foot=[side*.205,1.429,.264],lip=[side*.196,1.512,.264]
      quad(a,b,c,d,white)
      quad(b,lip,foot,c,white)
      quad(a,b,lip,[0,1.519,.264],white)
      quad([0,1.519,.264],lip,foot,[0,1.429,.264],black)
    }else if(compact){
      const h=header[1]+.049
      quad([side*.22,h-.052,.25],[side*.217,h+.06,.25],
           [side*.184,h+.025,.51],[side*.183,h-.026,.66],white)
      box(side*.109,h+.014,.255,.218,.083,.019,black)
      box(side*.111,h+.047,.444,.223,.018,.404,white,.102)
    }
  }
  // Closed rear aero sections in (aft, height) metres. Profiles run
  // clockwise looking in from +X. Both sides share the tail fitting.
  function section(x,width,profile,paint,edge=paint){
    const n=profile.length
    const side=k=>profile.map(([z,y])=>[x+k*width/2,y,z])
    const l=side(-1),r=side(1)
    for(let i=1;i<n-1;i++){
      tri(r[0],r[i],r[i+1],paint)
      tri(l[0],l[i+1],l[i],paint)
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      quad(l[i],l[j],r[j],r[i],i===2?edge:paint)
    }
  }
  // Rounded leading edge, cambered skin, narrow trailing return.
  function foil(span,z,y,chord,rise,paint,edge){
    section(0,span,[[z,y],[z+chord*.18,y+.019],[z+chord,y+rise],
      [z+chord,y+rise-.014],[z+chord*.28,y-.018]],paint,edge)
  }
  for(const side of [-1,1]){
    function web(x,w,shape,color){section(side*x,w,shape,color)}
    if(coupe){
      const x=.598
      // Buttress rises from the deck seam, with a second saddle for the aft plane.
      web(x,.042,[[1.682,1.072],[1.765,1.281],[1.94,1.307],[1.91,1.067]],white)
      web(.861,.027,[[1.681,1.267],[1.791,1.398],[2.102,1.473],[2.087,1.316],[1.822,1.244]],white)
      web(.86,.029,[[1.791,1.398],[1.819,1.424],[2.101,1.496],[2.102,1.473]],gold)
    }else if(cross){
      // Broad swept end cheeks carry the blade and land on the deck.
      web(.68,.055,[[1.685,1.06],[1.765,1.304],[1.811,1.356],
          [1.981,1.382],[1.924,1.065]],white)
    }else if(sedan){
      web(.619,.049,[[1.724,1.041],[1.838,1.252],[1.902,1.288],[1.992,1.3],[1.872,1.041]],white)
      web(.74,.018,[[1.796,1.246],[1.835,1.291],[2.004,1.337],[2.012,1.294]],white)
    }else if(compact){
      web(.528,.042,[[1.303,1.425],[1.388,1.538],[1.568,1.565],[1.42,1.427]],black)
      web(.796,.019,[[1.342,1.471],[1.366,1.553],[1.717,1.618],[1.685,1.533]],black)
    }else{
      web(.514,.048,[[1.478,1.425],[1.517,1.476],[1.659,1.507],[1.554,1.42]],black)
      web(.682,.017,[[1.492,1.438],[1.497,1.493],[1.746,1.563],[1.72,1.51]],red)
    }
  }
  if(compact)foil(1.59,1.344,1.529,.359,.068,black,blue)
  else if(coupe){
    foil(1.71,1.709,1.284,.231,.044,white,black)
    foil(1.71,1.912,1.368,.18,.086,white,red)
  }else if(cross){
    // A sealed lower plinth and open slot below the upper foil.
    section(0,1.354,[[1.846,1.063],[1.892,1.153],[1.936,1.16],
        [1.938,1.128],[1.911,1.028]],white)
    foil(1.398,1.784,1.326,.185,.038,ivory,white)
  }
  else if(sedan)foil(1.484,1.797,1.267,.212,.055,white,white)
  else foil(1.364,1.495,1.473,.239,.071,white,amber)
  const mast=Math.min(1.3,roofEnd-.13)
  rod([0, roof+.029, mast], [0, roof+.424, mast+.17], 0.009, black);
  // Loft a single wraparound tail skin. Each course has a centre,
  // plate recess, shoulder and corner return. Paint breaks share edges.
  // Carry the lamp and its gasket together around the corner return.
  // Work in body coordinates before the model-specific tail stretch.
  function wrapTail(g){
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)),q=clamp((x-.443)/.347)
      const inset=(club?.057:compact?.069:sedan?.061:cross?.065:.052)*q*q
      p.setZ(i,p.getZ(i)-inset)
      p.setY(i,p.getY(i)+(cross?.027:coupe?-.012:sedan?.011:0)*q)
    }
    g.computeVertexNormals()
    return g
  }
  function insetShell(x,y,z,w,h,d){
    // The negative-Z face is buried in the tail. Two facets follow
    // the bend without tessellating the invisible backing plate.
    const g=new T.BoxGeometry(w,h,d,w>.16?2:1)
    const back=g.groups[5]
    g.setIndex(Array.from(g.index.array.subarray(0,back.start)))
    g.clearGroups()
    return wrapTail(g.translate(x,y,z))
  }
  function tailBezel(x,y,z,w,h,d,c){
    add(insetShell(x,y,z,w,h,d),c)
  }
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
      tailBezel(side*.665,.678,2.05,.244,.332,.073,black)
      tailBezel(side*.665,.624,2.09,.19,.047,.012,gold)
      tailBezel(side*.665,.559,2.09,.19,.026,.012,ivory)
    }else{
      tailBezel(side*.608,.759,2.047,.364,.147,.071,black)
      tailBezel(side*.577,.707,2.084,.235,.017,.012,alloy)
    }
    box(side*.662,.405,2.115,.193,.037,.018,black)
    if(!club)for(let i=0;i<3;i++)box(side*(.17+.104*i),.237,2.049,.018,.119,.171,black)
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
    return [u*mix(hatchWidth,club?.625:sedan?.56:cross?.581:.572,t),mix(glassBase,roof,t),
      mix(tail,roofEnd,t)+.038*(1-u*u)+.038*t*(1-t)]
  }
  const sheet=new T.PlaneGeometry(2,1,10,5)
  const points=sheet.attributes.position
  for(let i=0;i<points.count;i++)
    points.setXYZ(i,...pane(points.getX(i),points.getY(i)+.5))
  sheet.computeVertexNormals()
  const glass=new T.Mesh(sheet,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{ridgeMap:{value:probe},sky:{value:new T.Color(cloud?0xaebdc7:0x87b3ce)}},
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
      uniform vec3 sky; uniform samplerCube ridgeMap;
      void main(){
        vec3 N=normalize(n),V=normalize(v);
        vec3 R=reflect(-V,N)*mat3(viewMatrix);
        float f=.04+.96*pow(1.-clamp(dot(N,V),0.,1.),5.);
        vec3 env=mix(textureCube(ridgeMap,R).rgb,sky,.11);
        vec2 d=abs(st-.5)-vec2(.43,.365);
        float seal=smoothstep(.052,.066,length(max(d,0.)));
        vec3 tint=mix(vec3(.008,.022,.03)+env*(.16+.78*f),vec3(.009,.012,.015),seal);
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
    lenses.push(x===0?new T.BoxGeometry(w,h,.018).translate(x,y,z):insetShell(x,y,z,w,h,.018))
  }
  lens(0,stopY,stopZ+.026,.505,.032)
  for(const side of [-1,1]){
    if(compact||club){
      for(let j=0;j<(club?3:2);j++)lens(side*.665,.683+j*(club?.055:.086),2.096,.194,club?.045:.066)
    }else if(sedan){
      for(const x of [.526,.685])lenses.push(wrapTail(new T.CylinderGeometry(.056,.056,.017,14).rotateX(Math.PI/2).translate(side*x,.767,2.094)))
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
    box(x,.46,.33,.45,.12,.46,black)
  }
  // Centreline stations follow each shell's glazing. Use a single
  // continuous tube per side, with common rings at the bends.
  const cockpitStart=rigid.length
  const hoopZ=.78
  const hoopY=mix(header[1],roof,(hoopZ-header[2])/(roofEnd-header[2]))-.052
  const hoopX=club?.55:.519
  function sideCage(s){
    const knee=[s*.66,sill[1]-.032,sill[2]+.086]
    const crown=[s*(header[0]-.044),header[1]-.051,header[2]+.043]
    const spine=[
      [s*.648,.22,-.507],knee,interp(knee,crown,.91),
      interp(crown,[s*hoopX,hoopY,hoopZ],.075),
      [s*hoopX,hoopY,hoopZ],[s*.656,.22,.84]
    ].map(p=>new T.Vector3(...p))
    const points=[]
    let last
    for(const [i,p] of spine.entries()){
      const along=new T.Vector3()
      for(const j of [i-1,i+1])if(spine[j])
        along.addScaledVector(spine[j].clone().sub(p).normalize(),j-i)
      along.normalize()
      const v=along.clone().cross(new T.Vector3(1,0,0)).normalize()
      const u=v.clone().cross(along)
      const rim=[]
      for(let k=0;k<6;k++){
        const a=k*Math.PI/3
        rim.push(p.clone().addScaledVector(u,.023*cos(a)).addScaledVector(v,.023*sin(a)).toArray())
      }
      if(last)for(let k=0;k<6;k++){
        const j=(k+1)%6
        points.push(last[k],last[j],rim[j],last[k],rim[j],rim[k])
      }
      last=rim
    }
    face(points,0x646b71)
    for(const z of [-.507,.84])box(s*.65,.217,z,.112,.034,.11,0x414955)
  }
  rod([-hoopX,hoopY,hoopZ],[hoopX,hoopY,hoopZ],.023,0x646b71,true)
  for(const side of [-1,1])sideCage(side)

  // Folded interior door skins. The upper return meets the painted
  // shoulder and the short doors break at their own B pillar.
  for(const s of [-1,1]){
    const end=cross?.192:fourDoors?.299:compact?.614:coupe?.823:.62
    const trim=compact?0x254491:club?0x812c24:coupe?0x936725:sedan?0x324a70:0x8d3026
    const rise=compact?.046:cross?.065:sedan?.088:coupe?.028:.061
    const card=(z,y,x=.701)=>[x*s,y,z]
    const top=z=>mix(sill[1],belt,clamp((z+.71)/1.33))
    function skin(a,b){
      const section=z=>[card(z,top(z),.696),card(z,top(z)-.018,.683),
        card(z,top(z)-rise,.683),card(z,top(z)-rise-.012),
        card(z,.458),card(z,.28,.748)]
      const l=section(a),r=section(b)
      const colors=[0x424750,black,trim,compact?0x293444:sedan?0x252e3b:0x303032,black]
      for(let i=0;i<5;i++)quad(l[i],r[i],r[i+1],l[i+1],colors[i])
    }
    skin(-.675,end)
    skin(end,.905)
    // Upper rear trim closes the view past the hoop on short shells.
    quad(card(.905,top(.905),.696),card(.956,.953,.578),
      card(.956,.48,.578),card(.905,.458),black)
    box(s*.699,.63,end,.028,.501,.017,black)
    // Recessed release lever and either webbing pull or moulded armrest.
    const latch=compact?-.24:coupe?-.14:fourDoors?-.235:-.165
    box(s*.691,.758,latch,.028,.064,.145,black)
    box(s*.673,.766,latch,.014,.017,.099,alloy)
    if(compact||coupe){
      const p=card(latch+.11,.745,.699),q=card(latch+.21,.59,.648),r=card(latch+.31,.745,.699)
      for(const [a,b] of [[p,q],[q,r]])
        quad(a,b,[b[0],b[1],b[2]+.034],[a[0],a[1],a[2]+.034],compact?blue:gold)
    }else{
      const a=card(latch+.076,.67,.703),b=card(latch+.144,.601,.654)
      const c=card(end-.079,sedan?.632:.601,.654)
      for(const [l,r] of [[a,b],[b,c]]){
        quad(l,r,[r[0],r[1]-.035,r[2]],[l[0],l[1]-.035,l[2]],black)
        quad(l,r,card(r[2],r[1]-.008),card(l[2],l[1]-.008),0x4b5056)
      }
    }
  }
  retain(cockpitStart)
  // Raked instrument pod and its foot share the dashboard, clear of the column.
  box(-.21873,1.11006,-.28376,.11224,.05856,.04453,black,-.22)
  rod([-.242,.896,-.401],[-.242,1.089,-.298],.013,black)
  // Dash sections run across the car. Heights describe the anti-glare
  // pad above the footwell, depths are measured back from the bulkhead.
  const stations = {
    awd: [[-.74,.85,-.42],[-.60,.85,-.40],[-.57,.92,-.39],[-.17,.92,-.39],[-.12,.87,-.39],[.16,.87,-.39],[.18,.83,-.41],[.72,.83,-.41]],
    compact: [[-.74,.79,-.45],[-.58,.82,-.41],[-.53,.89,-.40],[-.21,.89,-.40],[-.15,.82,-.41],[.02,.82,-.41],[.10,.767,-.432],[.71,.767,-.432]],
    coupe: [[-.74,.852,-.41],[-.61,.887,-.395],[-.54,.923,-.39],[.075,.923,-.389],[.157,.823,-.422],[.64,.823,-.422],[.73,.805,-.445]],
    sedan: [[-.74,.80,-.46],[-.59,.859,-.408],[-.51,.915,-.392],[-.39,.933,-.386],[-.25,.917,-.39],[-.12,.861,-.401],[.04,.884,-.392],[.21,.863,-.405],[.45,.838,-.423],[.72,.795,-.463]],
    cross: [[-.74,.835,-.432],[-.59,.846,-.409],[-.52,.909,-.393],[-.23,.909,-.393],[-.16,.849,-.399],[-.025,.918,-.39],[.098,.918,-.39],[.184,.841,-.416],[.72,.812,-.433]]
  }[carId]
  const pad=compact?0x242833:sedan?0x202735:0x202123
  const trim=club?0x912c20:compact?0x496799:coupe?0xb38841:sedan?0x475e81:0x984038
  const panel=compact?0x354055:coupe?0x333334:sedan?0x30394a:cross?0x41454a:0x2e2c2d
  let prev
  for(const [x,h,z] of stations){
    const roll=sedan?.044:compact?.014:cross?.031:.021
    const row=[[x,.762,-.70],[x,h,z-.074],[x,h-roll*.25,z-.018],
      [x,h-roll,z],[x,h-roll-.009,z],[x,.57,z-.04]]
    if(prev)for(let i=0;i<5;i++)
      quad(prev[i],prev[i+1],row[i+1],row[i],[pad,pad,0x404349,trim,panel][i])
    prev=row
  }
  // Ducts are inset behind the edge of the pad. Only the visible
  // faces of the blades are needed within the driver's head travel.
  function outlet(x,y,z,w,h,n,vertical=false){
    box(x,y,z,w,h,.07,black)
    for(let i=1;i<=n;i++){
      const d=i/(n+1)-.5
      const u=x+(vertical?d*w:0),v=y+(vertical?0:d*h)
      const a=vertical?.003:w*.46,b=vertical?h*.43:.003
      quad([u-a,v-b,z+.037],[u+a,v-b,z+.037],[u+a,v+b,z+.04],[u-a,v+b,z+.04],0x74808b)
    }
  }
  if(club){
    for(const x of [.006,.143])outlet(x,.782,-.405,.13,.09,4)
    box(.448,.742,-.434,.38,.099,.074,0x191b1e)
    box(.448,.76,-.393,.091,.016,.013,alloy)
  }else if(compact){
    // Exposed painted cross tube and a short vertical demister.
    rod([.045,.803,-.46],[.70,.803,-.46],.023,blue)
    for(const x of [.12,.56])box(x,.774,-.46,.036,.068,.064,black)
    outlet(.013,.728,-.405,.103,.15,5,true)
  }else if(coupe){
    outlet(-.028,.817,-.409,.168,.081,7,true)
    outlet(.253,.752,-.434,.151,.067,3)
    box(.491,.748,-.441,.267,.079,.067,0x232528)
    box(.49,.749,-.403,.199,.013,.011,alloy)
  }else if(sedan){
    for(const x of [.022,.149])outlet(x,.775,-.407,.12,.079,3)
    outlet(.567,.722,-.456,.118,.064,3)
  }else{
    outlet(.044,.815,-.404,.179,.094,4)
    box(.044,.816,-.361,.008,.093,.018,alloy)
    outlet(.51,.737,-.439,.154,.065,4)
  }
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
  // Sightline over the original analogue dial faces. The compact
  // has twin eyebrows, the saloon a continuous curved shroud.
  const brow=compact?[[-.18,.87],[-.151,.906],[-.09,.92],[-.031,.906],[0,.88],[.031,.906],[.09,.92],[.151,.906],[.18,.87]]:
    sedan?[[-.19,.875],[-.142,.915],[-.07,.933],[0,.939],[.07,.933],[.142,.915],[.19,.875]]:
    coupe?[[-.20,.902],[-.17,.931],[.178,.931],[.225,.894]]:
    cross?[[-.19,.863],[-.141,.921],[.141,.921],[.19,.863]]:
    [[-.19,.886],[-.174,.925],[.174,.925],[.19,.886]]
  box(-.368,.819,-.391,.36,.165,.046,black)
  for(let i=1;i<brow.length;i++){
    const point=(j,z,d)=>[brow[j][0]-.368,brow[j][1]+d,z]
    const a=point(i-1,-.332,0),b=point(i,-.332,0)
    quad(a,b,point(i,-.524,-.022),point(i-1,-.524,-.022),pad)
    quad(a,point(i-1,-.332,-.009),point(i,-.332,-.009),b,trim)
  }
  for(const side of [-1,1]){
    box(-.368+side*.186,.814,-.419,.012,.143,.143,pad)
    box(-.21873+side*.055,1.11006,-.26,.005,.055,.007,0x475563,-.22)
  }
  // Navigation screen is raked by -0.26 about X. Keep the bezel
  // behind the glass and tie it into the dash with a short pedestal.
  box(-.134,.991,-.366,.142,.144,.019,black,-.26)
  box(-.134,.889,-.4,.046,.093,.056,panel)
  if(!compact){
    rod([.29,.664,-.362],[.596,.664,-.362],.016,alloy)
    for(const x of [.29,.596])box(x,.664,-.413,.029,.04,.13,black)
  }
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
  const material = bodyFinish(probe,wet);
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
    box(s*.335,.176,-1.37,.085,.018,.8,black);
  }
  // Group whole components by forward extent once. Keep every straddling part.
  const cutoff=g=>{g.computeBoundingBox();return cabin.has(g)?Math.min(0,g.boundingBox.min.z):g.boundingBox.min.z}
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
    // Broaden the beam corners into the wing without stretching the central grille.
    const cheek=clamp((Math.abs(x)-.708)/.067)
    const width=club?.142:coupe?.149:compact?.125:sedan?.129:.135
    const turn=clamp((-z-1.64)/.35)*clamp((.988-Math.abs(x))/.20)
    // Wrap the cooling apertures around rounded front corners, tapering
    // the chin into the lower side pressing ahead of the wheel.
    const wrap=clamp((Math.abs(x)-.768)/.038)*clamp((-z-1.63)/.26)
    const wing=clamp((Math.abs(x)-.735)/.075)*clamp((.937-Math.abs(x))/.097)*
      clamp((y-.65)/.18)*clamp((z+2.06)/.22)
    skinPosition.setXYZ(i,x*(1+inset*spread)+Math.sign(x)*(width*turn*cheek+wrap*(coupe?.069:compact?.035:sedan?.027:.048)+wing*(club?.045:coupe?.049:compact?.026:.033)),
      y+rise*t*clamp((y-.195)/.475),
      z+.062*wrap+inset*(sweep*x*x+projection+clamp((.34-y)/.18)*(sedan?.054:compact?.043:club?.029:coupe?-.016:.012)))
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
  // Blend only close normals at coincident painted vertices. Sharp returns,
  // glass and the unpainted liner stay split. Run once at mesh creation.
  const seams=new Map()
  for(let i=0;i<normal.count;i++){
    const x=skinPosition.getX(i),y=skinPosition.getY(i),z=skinPosition.getZ(i)
    if(y<.48||y>1.1||Math.abs(z)<.69||shell.geometry.attributes.finish.getX(i)<.05||shell.geometry.attributes.finish.getZ(i)>.08)continue
    const key=(Math.round(x*10000)+15000)*2**30+Math.round(y*10000)*65536+Math.round(z*10000)
    if(!seams.has(key))seams.set(key,[])
    seams.get(key).push(i)
  }
  for(const ids of seams.values()){
    if(ids.length<2)continue
    const ns=ids.map(i=>new T.Vector3().fromBufferAttribute(normal,i))
    for(const [k,i] of ids.entries()){
      middle.setScalar(0)
      for(const n of ns)if(n.dot(ns[k])>.78)middle.add(n)
      if(middle.lengthSq()>.1){
        middle.normalize()
        normal.setXYZ(i,middle.x,middle.y,middle.z)
      }
    }
  }
  // Gently crowned door skins. Use the same normal field on both sides
  // of the livery seams, leaving the window frame and sill sharply creased.
  for(let i=0;i<normal.count;i++){
    const x=skinPosition.getX(i),y=skinPosition.getY(i),z=skinPosition.getZ(i)
    if(Math.abs(x)<.78||z<-.705||z>.625||y<.155||y>belt||Math.abs(normal.getX(i))<.85)continue
    if(shell.geometry.attributes.finish.getX(i)<.05||shell.geometry.attributes.finish.getZ(i)>.08)continue
    const a=(y-.38)*(sedan?.78:compact?.62:.51),b=(z+.04)*.13
    const k=Math.sign(normal.getX(i)*x)/Math.hypot(1,a,b)
    normal.setXYZ(i,k*Math.sign(x),k*a,k*b)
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
