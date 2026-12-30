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
