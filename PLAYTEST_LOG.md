# Kesselpass · v0.2.0 release candidate

From 4870517. Standard controller takeover, three additional views, side gauge, revised car and gravel cutting. The same deterministic driver finished 2,023 m in 118.025 s with zero impacts. Six simulation tests include rock penalties and loose-surface drag. Synthetic 844×390 input exercised manual gears, partial throttle, camera edges, touch restoration and blur. The gallery shows the actual renderer at fixed stage distances.

Run node bench.mjs with an absolute path to the previous standalone HTML. A short Chromium SwiftShader comparison at 844×390 (42 sampled frames each) gave load 1632 → 1195 ms, median frame gap 83 → 117 ms, p95 167 → 233 ms and approximate JS heap 21.7 → 26 MB. Single noisy run during build work. Frame pacing and heap regressed in this sample. No hardware performance or speedup claim.

Next priority is profiling gravel geometry and camera rendering on Android before expanding the stage roster. Hardware controller behavior, Android thermal performance and full human-driven stage times remain unverified.

## v0.2.1 · Gravel and cockpit

Use `node bench.mjs 90a6cdfe15a1f9f0286341af1d52ff414cc1ac27` with the baseline commit available locally. Chromium SwiftShader, 844×390 chase, uncapped wall-clock intervals at full width, fixed simulation steps through 504–579 m, seven warm-up frames then 48 gaps. Test order ABBAAB. All six traces ended at 578.825 m with no impacts. Comparing medians of three runs per revision, with unchanged 20,398 average submitted triangles:

| Metric | v0.2.0 | v0.2.1 |
|---|---:|---:|
| Average draws | 53 | 8 |
| JS heap after GC, MB | 4.31 | 3.71 |
| Browser backing stores, MB | 17.86 | 9.81 |
| Script initialization, ms | 1218 | 1449 |
| Median frame gap, ms | 156 | 201 |
| p95 gap, ms | 532 | 340 |
| FPS | 4.79 | 4.60 |

Batched rigid body, independently lit brake lamps, compact static attributes and stable HUD nodes. Per-run median gaps were 148/156/230 vs 226/81/201 ms. Fewer draws and lower memory are repeatable. Tail gaps improved in this sample but typical gaps and initialization regressed. No speedup claim or physical Android or GPU memory measurement.

Matched gallery review at 743 m shows the wheel rim and hub clear of the dashboard. Wear fades along the physical rut centres at 504 m. Steering, grip, finish, hazards and adaptive scale rules unchanged. Next priority is isolating fill and geometry costs on representative devices before adding another full stage.

## v0.3.0 · Saarijärvi and rendering isolation

Run `node bench.mjs e9c9e10 --profile` with Chromium SwiftShader. Two passes in reverse order, 48 measured rAF intervals per case, same 12 physics steps per frame using the steering and braking trace. Kesselpass gravel from 504 m ended at 578.82 m without collisions in every camera and resolution.

| Case | Median gap, ms · first / second |
| --- | --- |
| Gravel chase 844×390 | 235.5 / 158.7 |
| Same drive without rendering | 16.7 / 16.7 |
| Wheel view | 141.3 / 125.0 |
| Chase 516×238 | 57.7 / 58.2 |
| Opening tarmac 844×390 | 171.1 / 164.2 |

Simulation alone met the browser refresh interval. Rendering dominates here. Smaller viewports also change HUD layout and this software renderer has large run variance. No reliable device speedup established. Retained adaptive resolution and full detail.

SS 02 brings 15 bends, undulating narrower gravel, a paved lake crossing and separate personal bests. Two deterministic clean drives gave 41.567 / 83.967 / 121.767 s, versus 42.617 / 83.217 / 118.025 s on unchanged SS 01. These are simulated times, not human records. Gallery replay drives each car to the finish approach and hands the last metres back to the browser race loop. Browser checks cover touch and keyboard switching, synthetic gamepad confirmation, paused cancellation and offline navigation. Next priority is validating late braking and crest visibility on hardware, including sustained Android frame times.
