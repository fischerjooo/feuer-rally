import {heat} from './tread.js'
import {carId} from './catalogue.js'
// Local SI experiment. Synthetic coefficients, not measured compound data.
export const radius = 0.375
// Wheel inertia, longitudinal and cornering stiffness per unit normal load.
const [wheelInertia,longitudinal,lateral]={
 awd:[1.65,13,9],compact:[1.47,12.4,8.65],coupe:[1.84,13.4,9.25],
 sedan:[1.72,12.85,8.85],cross:[1.78,13.55,9.5]
}[carId]
export const inertia=wheelInertia
export function brush(omega, u, v, load, mu, camber = 0, lag = null) {
  const denom = Math.max(2, Math.abs(u)),
    ratio = (radius * omega - u) / denom,
    angle = Math.atan2(v, denom);
  const limit = load * mu * Math.pow(2750 / Math.max(750, load), 0.1);
  const k = lag ? ratio + lag.ax * (lag.k - ratio) : ratio,
    a = lag ? angle + lag.ay * (lag.a - angle) : angle;
  const x = load * longitudinal * k,
    y = -load * (lateral * a + 0.65 * camber);
  const q = Math.hypot(x, y),
    t = limit ? Math.min(1, q / (3 * limit)) : 0;
  const scale = q ? (limit * t * (3 - 3 * t + t * t)) / q : 0;
  const fx = x * scale,
    fy = y * scale;
  return {
    k,
    a,
    ratio,
    angle,
    limit,
    fx,
    fy,
    mz: 0.055 * fy * (1 - t) * Math.tanh(u / 2),
    saturated: t >= 0.95,
  };
}
// Implicit reaction torque. Brake friction may hold zero but cannot reverse spin.
export function tyre(w, dt, u, v, load, mu, camber, drive, brake, airflow=u) {
  // Integrate wheel momentum and strain at 480 Hz, return mean impulse density.
  const n = w.micro ? Math.max(1,Math.round(dt*480)) : 1;
  let fx=0,fy=0,mz=0;
  for(let i=0;i<n;i++){
    wheelStep(w,dt/n,u,v,load,w.tread?mu*w.tread.scale:mu,camber,drive,brake);
    if(w.tread)heat(w.tread,dt/n,w.fx*(w.omega*radius-u)-w.fy*v,airflow,load,w.film);
    fx+=w.fx;fy+=w.fy;mz+=w.mz;
  }
  if(w.micro){w.endFx=w.fx;w.fx=fx/n;w.fy=fy/n;w.mz=mz/n;}
}
function wheelStep(w, dt, u, v, load, mu, camber, drive, brake){
  const step = dt / inertia,
    free = w.omega + drive * step;
  // First-order contact-patch strain, integrated in travelled metres.
  // Regularize creep and release strain immediately at contact loss.
  const ds = dt * Math.max(2, Math.abs(u));
  const lag =
    w.relax && load > 0
      ? {
          k: w.k ?? 0,
          a: w.a ?? 0,
          ax: w.relax === "lat" ? 0 : Math.exp(-ds / (0.24 + (w.sink||0))),
          ay: w.relax === "long" ? 0 : Math.exp(-ds / 0.36),
        }
      : null;
  function residual(omega) {
    return (
      omega -
      free +
      step * radius * brush(omega, u, v, load, mu, camber, lag).fx
    );
  }
  const atZero = residual(0),
    sign = -Math.sign(atZero);
  let omega = 0;
  if (Math.abs(atZero) > step * brake) {
    let a = 0,
      b = -atZero;
    for (let i = 0; i < 22; i++) {
      const m = (a + b) / 2;
      if (sign * residual(m) + step * brake > 0) b = m;
      else a = m;
    }
    omega = (a + b) / 2;
  }
  Object.assign(w, brush(omega, u, v, load, mu, camber, lag), {
    omega,
    drive,
    brake,
    camber,
  });
  if (!load) w.k = w.a = 0;
  w.spin = (w.spin || 0) + omega * dt;
}
// Effective rolling offset from work displacing loose material. No mesh edits.
export function gravel(load, loose) {
 const depth=0.018*Math.min(1.6,Math.sqrt(load/2750))*loose
 return {sink:depth, drag:load*depth/radius, mu:.76-.14*loose}
}
