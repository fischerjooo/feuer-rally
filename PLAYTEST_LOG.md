# Feuer Rally playtest history

## Kesselpass · v0.2.0 release candidate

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

## v0.3.1 · Brake authority and crest visibility

At 54 km/h from steady initial velocity, full Brake alone versus Gas plus Brake used to stop in 10.65 vs 25.84 m at Kesselpass 50 m and 13.73 vs 21.80 m at 490 m. At Saarijärvi 12 m and 850 m the pairs were 13.88 vs 24.63 and 11.40 vs 30.40 m. Full Brake now matches the shorter distance in all four tests. Partial pedal travel uses a fraction of available longitudinal grip. Handbrake yaw and combined lateral grip remain independent of the advisory. Clean trace finishes remain 118.025 and 121.767 s.

Matched chase, hood and wheel captures at SS 01 96/518 m and SS 02 302/1212 m show a clearer road without the continuous gravel caption. The 518 m comparison set speed to 23 m/s after the same approach to exercise the hairpin warning. Surface changes display for 24 m. The existing note adds BRAKE before a bend using nominal radius, speed, a 0.48 s reaction allowance and four-metre grade and surface samples. It cannot guarantee a line or account for a skid. Camera pitch follows a longer local grade with a bounded downward correction toward the far side of crests. No change to collision geometry.

Run `node bench.mjs HEAD --pixels` on this revision. Report-only SwiftShader replay at fixed 844×390 CSS, chase at 504–578.82 m. Each of six runs measures 48 frame gaps and continues the same simulated drive to a clean finish. Each averaged 8 draws and 20,398 triangles. Pixel ratio changes are injected in the test bundle only.

| Framebuffer | Min–max ms | Median ms | p95 ms | >50 ms |
|---|---|---|---|---|
| 844×390 | 81.6–452.1 | 154.3 | 295.2 | 48/48 |
| 590×273 | 87.0–605.0 | 246.0 | 517.7 | 48/48 |
| 590×273 | 51.3–702.0 | 155.1 | 334.6 | 48/48 |
| 844×390 | 108.9–1449.4 | 351.7 | 877.7 | 48/48 |
| 844×390 | 153.2–611.4 | 307.3 | 550.8 | 48/48 |
| 590×273 | 29.7–164.5 | 62.5 | 120.3 | 40/48 |

Gaps varied widely even at the same resolution. No claim of hardware acceleration or Android performance. Next check is human reaction time on linked bends where the second note follows close behind the first. Test on a physical phone before changing adaptive quality.

## v0.3.2 · Reading linked bends

At 24 m/s the previous display showed a following arrow but withheld braking advice until the current turn ended. On the 1,968 m left in Finland that left only 28 m (1.17 s). The shared pace note now previews LIFT at 52 m (2.17 s), then BRAKE at 30 m if speed stays high. The current arrow stays first. A small release margin holds advice through handoff and small pedal fluctuations. Crest and gravel warnings use the same space and yield to primary braking advice. The driver stays in control.

Controlled one-metre sweeps at 86.4 km/h first advise lifting 57, 69, 61 and 52 m before the 188, 1,149, 1,429 and 1,968 m entries respectively. All four stay quiet at 32.4 km/h. Half-metre ordering checks exercise both courses at 9, 24 and 32 m/s including final straight and recovery. Same-position Chromium captures at 24 m/s covered Finnish chase and hood and Austrian wheel and dash views. The driver-view gallery test sets three approach speeds at 1,919 m and checks the actual rendered text. Controlled speeds are test inputs, not record times.

No handling, road or renderer changes. A Node microbenchmark sampled each metre of Kesselpass 100 times per repeat at 24 m/s. Median of three per-call averages was 0.061 µs for the old lookup plus braking check and 0.130 µs for the new guidance calculation. This excludes DOM, rendering and device latency. No physical phone or reaction-time evidence. Next priority is a contrasting third course with stage-specific surface and hazard notes.

## v0.4.0 · Sierra Roja, Spain

Original 2.818 km climb and descent with 18 bends, dry rock cuttings, olive scrub and two summit crests. The stage crosses onto red gravel at 430 m, then back to paved road at 1,810 m. Drivers get a widening line through tight turns. The centreline never comes within 57 m of another sample separated by at least 90 m in the two-metre survey. The menu links directly to both other stages. Switching while paused requires confirming the same destination. Each stage uses its own best-time key.

Repeatable 120 Hz driver splits 58.533 / 116.750 / 164.383 s with zero contacts and 1.96 m peak offset. Recovery after split one preserved the split and finished in 171.700 s including five seconds penalty and lost speed. Existing Alpine and Finnish traces still finish cleanly. Tested synthetic controller selection through all stages, touch and keyboard, offline reload and switching back to Austria. The 1,105 m driver-view test uses a controlled 27 m/s approach. Only the upcoming left 2 gets the red BRAKE treatment while the current right 3 remains white, so no extra panel was needed.

Run `node bench.mjs HEAD --stages` at this revision. Same 844×390 CSS and framebuffer, chase camera, 504 m start, 48 measured frame gaps on each stage in forward then reverse order. SwiftShader medians and p95 in ms:

| Stage | Median | p95 | Mean draws | Mean triangles |
| --- | --- | --- | --- | --- |
| Kesselpass | 145 / 174 | 302 / 332 | 8 | 20,398 |
| Saarijärvi | 73 / 166 | 163 / 250 | 10 | 21,388 |
| Sierra Roja | 126 / 221 | 293 / 377 | 8 | 18,047 |

All gaps exceeded 50 ms. Other validation began during the return pass. These samples characterize software rendering under variable load, with no claim of real Android speed or relative ranking. Physical gamepad feel and driver comprehension remain untested. Next priority is downhill braking confidence at the second split, including clearer reading of cambers and the gravel exit.

## v0.4.1 — Sierra Roja descent

At the 2,339 m right 2 the previous calculation missed gravity during 0.48 s of reaction. From a constant 72/90/108 km/h approach the first BRAKE now appears 29.2/49.9/74.3 m out instead of 26.5/46.9/71.3 m (0.1 m scan). No speed intervention. The normal force now limits longitudinal and lateral grip together. Grade and crossfall act in car axes. Effective axle stiffness follows tyre force with reduced load sensitivity, preventing brake-induced uphill yaw in the matched test.

- 72 km/h straight full stops on 13% uphill, level and 13% downhill pavement took 17.65/19.52/22.22 m, versus 31.69 m downhill on gravel. On mirrored 6% crossfalls the downhill stop moved from 18 cm uphill to 6 cm downhill. Simplified bicycle model, no hardware calibration.
- Paved Sierra turns use shaded crossfall and wider alternating inside edge paint on steep banks. No new HUD elements. Reviewer spotted an existing stretched speed gauge in short keyboard windows. Restrict the upper position to touch/narrow windows and check height at 844×390. Gallery replays the actual physics through 2,310 and 2,348 m and also checks the 72 km/h cue.
- Run node bench.mjs 41f7832 --descent for the 2,290 m chase trace at 844×390 and ratio 1. ABBA software Chromium before the gauge CSS correction gave median gaps 359/245/178/370 ms and p95 929/459/254/910 ms. Every run had 48/48 gaps over 50 ms, nine calls and 20,785 triangles on average, zero impacts. Shared compute load varied widely. No hardware speed inference.
- Next test pedal release and modulation through tight bends on real controllers. Independent simulation found that staying on full brake past the cue can stop the car short. This is early preparation advice. Physical Android and controller feel remain unverified.

## v0.4.2 — Brake release and rear grip

The existing pace note turns teal and reads EASE while braking toward corner speed, using current longitudinal deceleration and a 260 ms lookahead. Advice ends on pedal release. It never operates a pedal. A linked arrow retains its own target. Steering response and the service brake remain unchanged. Previously holding Gas with the handbrake could accelerate through the slide. Rear lock now builds over a 35 ms time constant and releases over 95 ms, progressively coupling drive and restoring rear lateral force.

- At 23 m/s, 30 Hz cue sampling, 480 ms reaction to BRAKE and 200 ms reaction to EASE, scripted entries at 554 m in Austria, 1559 m in Finland and 2339 / 853 m in Spain reached 31.2 / 45.4 / 50.2 / 34.3 km/h. Ignoring release and continuing to hold stopped 6.7 / 9.7 / 2.1 / 4.7 m short. These are controlled approaches. An unsteered 26 m/s Finnish approach from the preceding curve can still leave the road.
- With Gas held, 350 ms handbrake and countersteer, the absolute lateral acceleration change on the first release tick fell from 1.04–1.98 to 0.04–0.23 m/s². Peak yaw increased. On the Spanish paved right, final offset grew from 0.14 to 0.84 m. Earlier correction matters. Separate feedback-steered traces through those four bends (45% brake tapered over 0.9 s or lever held from 2 to 5 m past entry) cleared each exit without impact, maximum offset 1.04 m.
- Independent reviewer found the compact cockpit and touch chase cue clear. A second 20 m/s run reached 13.73 m/s against nominal 13.28. Releasing within 50 ms can retrigger BRAKE two frames later if still too fast. Next priority is cue stability under feathering and low frame rates. Physical pedals, Android and human learning remain untested.
- node bench.mjs 43043e0 --descent at 844×390 ratio 1, ABBA software Chromium. Median gaps 160/213/342/254 ms, p95 241/430/576/510 ms. Candidate samples were slower on average, all 48 gaps per run exceeded 50 ms. Nine calls and 20,785 triangles remained unchanged. Alternating 120k simulation steps with 30k guidance samples took 258–498 ms before and 239–429 ms after on shared compute. No reliable hardware performance conclusion.

## v0.5.0 · Road contact and pedal timing

[Matched chase views](gallery/ride.jpg) show Sierra Roja and compact Kesselpass, v0.4.2 above and this build below. The tyre stance change is subtle. The most visible difference is in motion over ruts. The chassis follows four damped supports sampled from road height, bank and rut geometry at 120 Hz. Steering turns the front tyres. Mean load affects grip. There is no scripted vertical oscillation. On a flat surface the car settles, and a controlled 8 cm bump at 16 m/s produced 46 mm peak deflection. Kesselpass gravel load p5–95 was 90–109% of nominal on a clean simulated 118.08 s run. This is a bounded contact model without wheel flight.

Sierra at 2310 m and 20 m/s previously flashed EASE for one frame during a tapped brake sequence at 10, 30 and 60 Hz but skipped it at 15 Hz. Fixed-step pedal duration and a short target-specific release margin now keep that trace on BRAKE. Sustained braking still prompts release. Independent simulation across 5–60 Hz and 50–300 ms response delays found 4 retriggers in 20 before, zero after. At 200 ms the car entered at 12.88–13.20 m/s against 13.28 nominal. Compact browser replay covers both paths. All three simulated stages remain finishable.

Run node bench.mjs fec823f --ruts for the paired Sierra trace. Software Chromium at 844×390, ratio 1, baseline/candidate/candidate/baseline median gaps were 139/194/124/232 ms, p95 263/343/316/404 ms. All 48 gaps per sample exceeded 50 ms. Draw calls rose 8 to 9 and triangles 17518 to 17650. Clean finish 164.50 to 164.54 s. No reliable speed gain or hardware performance conclusion.

Assessment: release timing improved, ride response credible within the simple model. Next test two tyres crossing onto the shoulder. Surface grip still changes at the vehicle center. Physical Android, hardware controller feel and human cue comprehension remain unverified.

## v0.5.1 · Opt-in updates

A waiting worker reports its own cached release to the game. No network version poll is trusted as an install signal. The 844×390 Chromium replay showed Update now at the top right in the stage menu and a cancellable after-finish option between the pedals during play. Pause retains the queue. Touch and U were exercised, with D-pad Up mapped through the same edge handler. The independent review caught a start-versus-activation race. Starts now lock during activation and controller changes recheck the stage before reloading.

The local two-build browser fixture uses real worker installation and integrity checks, a synthetic next version, a second tab with standalone media emulation, one requested reload retaining Sierra and a saved best, and offline restart. The finish queue and delayed activation race are unit tested. No driving physics or scene changes. Physical installation, actual controller hardware and a live subsequent release are unverified. Existing v0.5.0 tabs still need closing once. Next priority is a car model with real cabin and bonnet camera mounts.

## v0.6.0 · One chassis, five viewpoints

[Matched v0.5.1 left and v0.6.0 right](gallery/mounts.jpg) · Chase, Driver, Dash, Hood, Wheel. The Club profile, arch curves, window points and mirror rings come from the owner's Rally & Chill procedural model. Driver eye height and column geometry follow its cockpit. A new Three.js shell and instruments replace the camera-attached parts and CSS cabin. Each eye is a fixed child of the moving chassis with limited head correction over crests. Both supplied images informed the white hatch, contrasting tail flashes, high wing and visible rear cage. Track geology, vegetation, dust and lighting still fall short of those references. Neither reference is bundled.

Review identified an oversized left pillar, the first Dash resembling Hood and a cropped Wheel rim. Thinner posts and revised eye positions preserve road visibility and expose the dash and moving gauges. Wheel still frames the lower edge tightly. Tests cover forward and lower cabin rays under translation, roll, pitch and steering, five-view cycles by touch, keyboard and synthetic pad, recoveries and three clean simulated finishes. Eight browser sizes include 320×568 and 844×390. The menu and timer use the bundled version. Fullscreen follows browser state and is omitted where unsupported.

Matched Sierra Roja 810 m chase, 844×390 at 1×, node bench.mjs 7ae98e9 --ruts. Baseline/candidate/candidate/baseline software Chromium median gaps 158/229/375/355 ms and p95 548/346/593/658 ms. Every sample exceeded 50 ms. Draws 9→12 and triangles 17,650→22,469. Post-GC heap about 4.11→4.21 MB and external memory 9.44→9.74 MB. Finish unchanged at 164.54 s with zero hits. The detail costs geometry and memory. No speed claim or physical Android, controller or human comfort rating. Next priority is roadside depth and surface art with a measured rendering budget.

## v0.7.0 · Road and terrain

[Matched frames, v0.6.0 left and v0.7.0 right](gallery/terrain.jpg). Sierra Roja at 843 m, Kesselpass at 983 m, Saarijärvi at 302 and 866 m, Kesselpass Wheel at 743 m. Original layered rock strata, variable shoulders, mineral grain, continuous banked rails, clustered crowns, grass triangles and chassis contact shading. A 12-instance chase plume depends on gravel, speed and lateral slip. Each puff samples its trailing road station. No change to grip, collision, cameras or records.

Independent review caught a hidden far shore on the first draft. Moving the ridge ring outward restored the Finnish sightline. Final 17-pair still review rated art 8.3/10 and driving readability 8.4/10. Next priority is warmer, more distinct Sierra rock and shoulder contrast plus less regular conifers. The stylized trees and analytical dust remain far from photographic detail.

Local checks included 29 tests, deterministic finishes, controller, offline update and eight viewport driving replays. A separate 844×390 animation-frame run used the deterministic driver at 120 Hz physics through 1,790–1,828 m in Chase and Driver. Both cleared the 1,810 m transition without impact and showed BRAKE on approach. Low software frame rates skip parts of the plume fade. No physical phone or controller measurement.

Matched node bench.mjs e2340d9 --ruts on Sierra Roja, chase 844×390 at 1×, baseline/candidate/candidate/baseline. Median gaps 240/253/149/284 ms, p95 432/467/190/576 ms, all 48 intervals per run above 50 ms. An earlier pair also showed worse candidate tails. Software Chromium timing is inconclusive. This workload advances 100 ms of physics per render and does not measure real-time particle motion. All finished at 164.542 s with zero hits. Draws 12 → 14, triangles 22,469 → 25,454, collected JS heap about 4.21 → 4.31 MB and backing storage 9.74 → 11.19 MB. Standalone gzip -9 grew from 144,297 to 145,591 bytes. Keep physical Android frame pacing and memory open.

## v0.8.0 · Ironstone and forest light

[Same position and lens, v0.7.0 left and v0.8.0 right](gallery/woodland.jpg). Sierra’s red strata follow the rock section and wheel tracks separate from darker broken shoulders. Open uneven branch tiers replace identical closed cones. Tree locations project soft shade along the sun vector into shared terrain vertices at build time. [Timber boathouses](gallery/shore.jpg) mark the Finnish return to gravel. An 844×390 animation-frame driver replay crossed the causeway in Chase and Driver with no impact and the right 3 braking cue readable beside the buildings. Handling, cameras, controls and record keys unchanged.

Independent engineering review caught negative tree tint wrapping to bright red in byte packing. Clamped channels and corrected interpolation. The 17 matched still pairs scored 8.5/10 for art, 8.6 for readability and 7.6 for landmarks. The extra shoreline shot and motion run were developer checks. Next investigate exposed sky below the Finnish bank at 302 m and distinct approach landmarks for similar-looking bends.

Fixed 844×390 chase, software Chromium, node bench.mjs 5ec2e0b with --woods and --ruts. Each line gives v0.7 / candidate / candidate / v0.7, 48 measured intervals per run. All exceeded 50 ms and all simulated finishes had zero impacts.

| Start | Median ms | p95 ms | Draws | Triangles old → new | Backing MB | JS heap MB |
|---|---|---|---|---|---|---|
| Kesselpass 146 m | 226/195/206/226 | 403/496/304/325 | 15 | 29749 → 27661 | 9.69 → 9.03 | 4.12 → 4.36 |
| Saarijärvi 302 m | 246/286/121/102 | 449/532/204/248 | 16 | 26899 → 24921 | 9.15 → 8.15 | 4.22 → 4.52 |
| Sierra Roja 810 m | 104/157/144/138 | 152/294/216/254 | 14 | 25454 → 26111 | 11.19 → 11.98 | 4.31 → 4.37 |

The forest geometry savings do not establish a frame-rate gain. Sierra’s higher median gaps warrant profiling the extra strata before expanding detail. Standalone gzip -9 via stdin grew by about 0.7 KB. No physical phone or controller test.

## v0.9.0 · Three views and controller compatibility

[Matched v0.8.0 left and v0.9.0 right](gallery/cockpit.jpg). Chase → Driver → Hood only. The seated mount moved 159 mm rearward for a visible moving rim and both gauges. There is no persisted camera field to convert. Records are independent. The tail gains a wiper, heated glass traces, rear duct slats and recessed exhaust faces.

The earlier poll rejected all nonstandard devices. Polling now tolerates delayed exposure and sparse slots. Events and focus changes invalidate old edges. Supported raw layouts supplement preferred standard devices. Independent review reproduced false pedals after stick centering and incorrect Start/Back indices on raw Xbox. Android-style fallback now uses button pedals only. The 11-button Xbox layout waits for both signed axes to release and uses buttons 7/6 for Start/Back. Unknown devices retain touch. Synthetic Chromium replay includes Android-like acceleration, disconnect, keyboard, touch and gamepad camera cycles. The reported handset and controller remain untested.

Procedural chip facets share the existing texture. A shallow shoulder ripple affects tyre contact up to 34 mm, with deeper drainage banks outside barriers. The Finnish valley floor closes the sky gap at 302 m. No extra collision objects. 37 tests including clean stage finishes and the mounted sightlines. Software Chromium 844×390 at 1×, bench.mjs 30cabb9 --woods and --ruts. Baseline / candidate / candidate / baseline.

| Scene | Median gap ms | p95 ms | Calls | Triangles | Backing MB |
|---|---|---|---|---|---|
| Alpine | 249/262/248/153 | 522/514/450/226 | 15 → 15 | 27661 → 29703 | 9.03 → 9.29 |
| Finnish | 120/116/252/144 | 172/158/470/269 | 16 → 17 | 24921 → 27848 | 8.15 → 9.05 |
| Sierra | 231/266/194/111 | 364/409/285/172 | 14 → 14 | 26111 → 26399 | 11.98 → 12.01 |

All intervals exceeded 50 ms, all deterministic finishes had zero impacts. No speedup claim. Next measure distance-based bank simplification and physical Android controller compatibility before broadening the fallback profiles.

## 0.9.1 · Sony trigger discovery

A sparse raw DualSense fixture with L2 released and R2 at +1, −1, +0.5 gave zero throttle throughout on 557ed0a. The same three polls now give 0%, 0%, 75% and zero brake. Discovery at opposite stops on the six-axis layout permits a later paired release. A centered layout stays on buttons even after a stick corner. Short layouts retain the existing paired-rest path. The connection hint now suggests releasing the triggers.

41 local tests passed. Independent review caught false arming after a single off-center axis moved to a corner. The regression now stays neutral. The mobile Chromium controller replay covers delayed exposure, fallback touch controls, raw Android, standard inputs, blur and reconnect. These are synthetic profiles. Neither the player's hardware nor both triggers held at initial discovery is established by the fixture. No renderer or physics changes. Next compare layered banks, gravel and vehicle materials against the 0.9.0 matched frame and geometry measurements before adding scene cost.

## 0.10.0 · Cuttings and controller discovery

[Matched captures](gallery/cuttings.jpg) use the same camera, stage and driver trace on 0.9.1 (left) and 0.10.0 (right). Both private racing references informed the mineral layers, warm hillside light, tyre lines and lower-panel dust. The rock courses replace 36-face scenery blocks with 28 faces in the existing terrain batches. The existing road samples still drive the tyre grooves, and the existing collision rocks remain separate. New vegetation shading, mudflaps, hubs and dash louvers use existing materials. No camera, physics or record change.

Independent visual sample 8/10 before final colour and spacing adjustments. The reviewer found clearer sightlines but mechanical repetition. Restored warm strata and varied spur spacing and silhouette. The angular crowns and simplified lighting still fall short of the references. Surface film is baked and the moving plume is unchanged.

Fixed 844×390 chase, ratio 1, Chromium software WebGL. Run node bench.mjs 6556b6e --woods and --ruts. Each row is baseline, work, work, baseline. Intervals are milliseconds, memory is browser backing storage in decimal MB. The driving harness advances 100 ms per sample so this measures rendering cost, not real-time driving speed.

| Stage | Median | p95 | Calls | Mean triangles | Storage |
|---|---|---|---|---|---|
| Alpine 146 m | 261/319/269/186 | 472/716/1244/288 | 15 | 29703 → 29923 | 9.29 → 9.11 |
| Finland 302 m | 182/125/183/282 | 368/201/261/1015 | 17 | 27848 → 28312 | 9.05 → 9.08 |
| Sierra 810 m | 125/199/147/272 | 429/317/336/439 | 14 | 26399 → 26626 | 12.01 → 11.77 |

All 48 sampled intervals per run exceeded 50 ms. All twelve traces finished without impact. Heap 4.39–4.62 MB after GC. Alpine tails worsened, other samples mixed. No physical mobile or speed claim. Rendering benchmarks preceded the optional controller test UI. Next profile alpine overdraw before adding more vegetation.

### Android gamepad check

The player reports a Bluetooth Razer navigating Android while touch pedals stay visible. The old Rally & Chill path accepts only standard mappings. [Chromium Android GamepadMappings](https://github.com/chromium/chromium/blob/main/device/gamepad/android/java/src/org/chromium/device/gamepad/GamepadMappings.java) can emit canonical pedals and steering with a nonstandard mapping. The menu test distinguishes missing API, blocked API, empty slots, unsupported devices, keyboard events and active inputs. The in-memory check requires actual travel on buttons 7 and 6 plus steering on axis 0, with neutral between steps. Standard layouts take precedence. Independent review identified mixed console names bypassing verification, now covered by regression tests. No device ID is persisted or transmitted. Synthetic inputs cannot identify the player's actual mapping. Physical confirmation pending.

## 0.10.1 · Direct controller access

The reported Android layout was already exposed with a blank mapping, six axes and 17 buttons. In 0.10.0 a compatible raw controller could still be excluded until every guided test step passed. The screen had advanced past right trigger release and was waiting for left brake. It contained no held input at capture, so the physical brake index is unverified.

Prefer browser standard devices. Accept complete four- or six-axis, 16- or 17-button canonical banks directly, using axis 0 for steering and buttons 6/7 for pedals. No controller ID is required for that path. Known exceptional layouts keep their existing handling. Counts alone cannot guarantee every device follows this convention. Keep stick-only motion separate from pedals. Incomplete or ambiguous devices retain touch, with optional diagnostics. Menu direction presses highlight choices and A confirms. Independent review caught the old D-pad Up update shortcut interfering with menu navigation. The on-track queue shortcut is unchanged.

46 local tests including the reported layout, an anonymous controller, held inputs, sparse discovery, disconnect and stick-corner protection. Browser regression covers menu selection, deliberate update activation, starting without a test sequence, throttle, handbrake, gear changes, camera selection and touch restoration. Synthetic Gamepad API only. Retest physical Bluetooth in Chrome and installed mode. No changes to rendering, records or physics in this hotfix.

## v0.11.0 — Shoulder recovery, contact response and controller menus

- Reproduced full gas from rest at Kesselpass 1,000 m, 0.7 m outside the right road edge. Previously zero travel in two seconds without any contact. Speed-dependent shoulder resistance now gives 2.20 m in two seconds at full gas with neutral steering. Existing uphill load and high-speed drag remain.
- Normal impulse with limited tangential friction, yaw inertia and damped wheel travel replaces forced alignment and the fixed speed cut. At 20 m/s straight into a rail the initial rebound is 5.2 m/s, against rock 2.8 m/s. At 80° from normal both retain over 17 m/s along the original heading. These are planar model tests, not measurements from a real car. One +2 s incident window, separate deliberate +5 s recovery.
- Tested all three stages from a sideways 12 m/s strike, backing away and recovering at unchanged route distance. Rendered Chromium with a test-only starting pose at 1,000 m exercised touch on Kesselpass, synthetic raw controller on Sierra and keyboard on Saarijärvi. All three launched with steering, reversed after impact and recovered with 7 s total penalties. No physical Android or controller verification.
- Automatic controller detection replaces the test menu. Menu stick movement latches until centered. D-pad, stage-switch cancellation and paused resume share focus handling. Independent review found held B could carry handbrake into resume. Clear cached input and require neutral again on every start or resume.

## v0.11.1 · Short inputs between frames

In a controlled Chromium replay, v0.11.0 lost both a 72 ms throttle tap and a 71 ms steering press when both edges arrived before the next frame. The isolated candidate applied nine 120 Hz ticks each for measured 78 ms and 73 ms presses and released both. The same touch and keyboard transition queue now feeds individual physics ticks. Timing, handling parameters, stage files and record keys are unchanged. Input shorter than a tick or entirely outside the 500 ms catch-up window may still be missed.

Run node controls.js for a browser replay covering a zero-step frame, countdown, three-finger throttle, steering and brake, individual release, shared pedal ownership, cancellation, lost capture, held keys, pause and resume, one engine oscillator and synthetic controller takeover and disconnect. The replay controls frame boundaries. The separate controller and PWA runs use normal animation frames. Physical Android latency and Bluetooth hardware remain unverified.
