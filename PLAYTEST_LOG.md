# Kesselpass · v0.2.0 release candidate

From 4870517. Standard controller takeover, three additional views, side gauge, revised car and gravel cutting. The same deterministic driver finished 2,023 m in 118.025 s with zero impacts. Six simulation tests include rock penalties and loose-surface drag. Synthetic 844×390 input exercised manual gears, partial throttle, camera edges, touch restoration and blur. The gallery shows the actual renderer at fixed stage distances.

Run node bench.mjs with an absolute path to the previous standalone HTML. A short Chromium SwiftShader comparison at 844×390 (42 sampled frames each) gave load 1632 → 1195 ms, median frame gap 83 → 117 ms, p95 167 → 233 ms and approximate JS heap 21.7 → 26 MB. Single noisy run during build work. Frame pacing and heap regressed in this sample. No hardware performance or speedup claim.

Next priority is profiling gravel geometry and camera rendering on Android before expanding the stage roster. Hardware controller behavior, Android thermal performance and full human-driven stage times remain unverified.
