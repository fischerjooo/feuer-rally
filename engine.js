// Four-cylinder firing frequency and filtered tyre noise. No samples.
let ctx, motor, level, noise;
export function ignition() {
  if (!window.AudioContext) return;
  if (ctx) {
    ctx.resume();
    return;
  }
  ctx = new AudioContext();
  motor = ctx.createOscillator();
  motor.type = "sawtooth";
  level = ctx.createGain();
  level.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.frequency.value = 390;
  motor.connect(filter).connect(level).connect(ctx.destination);
  motor.start();
  const source = ctx.createBufferSource(),
    buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  source.buffer = buf;
  source.loop = true;
  noise = ctx.createGain();
  noise.gain.value = 0;
  source.connect(noise).connect(ctx.destination);
  source.start();
}
export function sound(revs = 0, throttle = false, skid = 0) {
  if (!ctx) return;
  motor.frequency.setTargetAtTime(33 + 174 * revs, ctx.currentTime, 0.055);
  level.gain.setTargetAtTime(
    revs ? (throttle ? 0.085 : 0.033) : 0,
    ctx.currentTime,
    0.04,
  );
  noise.gain.setTargetAtTime(
    Math.min(0.068, skid * 0.009),
    ctx.currentTime,
    0.03,
  );
}
