# Engine qualification

The browser boots the bundled Rapier module before creating the scene. WebAssembly or WebGL failure offers retry. There is one simulator, no engine picker. Each course gets the same car factory in car.js. The initial state is restored from a stage snapshot. Records use a new namespace per stage and wet condition. No old times are imported or cleared.

## Reproduce

Run `npm run verify` from a clean checkout after installing dependencies as described in the README. On GitHub open **Actions → Validate → build** for test output. The screenshots artifact includes frame-gap measurements, browser identity, render size, payload bytes and actual browser driving captures. The tested-build artifact includes the HTML, site archive, revision and SHA-256 sums.

- `npm test` exercises the shipping car's load transfer and per-wheel contact forces, brush tire saturation, wet contact, brake interlocks, steering, impacts, camera and inputs. The terrain check samples 87,104 triangles against the Rapier floor. Test output includes four-wheel launch and braking telemetry.
- `node artifact.mjs` checks the unmodified release HTML in Chromium. It observes native WASM exports for the physics pipeline and rigid bodies, drives with touch, checks speed and distance and restarts. Frame gaps are report-only RAF observations on software Chromium, not measured presentation latency.
- `node pwa.js` checks scope, installability, immediate updates while driving and in the menu, single reload, offline startup and stage routing. Controller tests use simulated Gamepad API devices. The finish fixture seeds only the final six metres in a separate test bundle and checks the finish screen, best time and reload.
- `npm run routes` drives all four complete courses plus wet Falkengrat with controlled inputs at 120 Hz. The route driver is test-only. These are simulator finishes, not human lap times. `node --expose-gc reset.mjs` compares repeated resets at 120, 240 and 480 Hz on the same host and build. Cross-device bit-identical results are not assumed.

## Source map

Stage survey and cuts live in stage.js, falke.js and geology.js. Rigid.js (lowercase filename) owns the Rapier world. Spring, tire, differential, brake, steering and engine forces are in spring.js, tyre.js, diff.js, brake.js, rack.js and motor.js. View, camera and vehicle code are independent of the fixed physics clock. Engine.js (lowercase filename) synthesizes vehicle sounds. Calls.js contains synthetic speech generated offline by voice25.py using FFmpeg and CMU Flite RMS. No music is bundled.

The release workflow builds and tests the PR head and main revision separately. Pages checks the revision after deployment. Dispatch Validate with release on the green main revision to tag it and attach the verified build.

## Countdown rendering

The countdown reuses the presented scene while the car is stationary. Terrain prefetch, controller polling, audio and clock updates continue. Changing view, brake lights, transmission mode, stage instance or viewport invalidates the frame. The artifact check counts WebGL clears over four unchanged frames after restart and requires a redraw on switching to Driver. The reported RAF distribution excludes countdown callbacks. It does not measure display latency.

## Collider construction

On Falkengrat with internal edge correction enabled, consecutive hillside strips share a row on each side. Rows are local to one world build. Rail beams, posts and triangle order are unchanged. The boundary test walks every triangle in both representations, checks every coordinate and compares the rail and post buffers. The terrain ray test independently checks the cooked Rapier collider.

## Simultaneous controller input

During driving, the handbrake remains a continuous input and a simultaneous shift or camera press can still take effect. Pause retains priority. Menus keep their own Confirm and Back order. The controller replay tests a simultaneous handbrake and upshift under throttle. The pad tests cover combined steering, throttle, handbrake and an action, including release and menu transitions. A press and release entirely between Gamepad API samples cannot be reconstructed.

## v0.12.4 · Roadside grounding

Kesselpass and Saarijärvi use the bank cross-section for roadside trees and bake shade into existing slope vertex colors. The trees are scenery beyond the rail. No trunk colliders were added. Run `node --test footing.test.js` to compare seven offsets on both sides at every eligible station with the terrain collision strip. The lake causeway has no stands. Falkengrat retains its separate slope model.

## v0.12.5 · Front bodywork

The bonnet uses the front wing stations. Driver and Hood mounts, axle centres, tyre size and physics are unchanged. Run `node --test vehicle.test.js` to check forward sightlines and the front tyre envelope against body triangles, including the dashboard and belly pan. The fixture uses five rack settings, five suspension ray distances (0.40–0.73 m), and intact and damaged bodywork. The 0.40 m sample is a test case, not a hard suspension limit. More extreme impacts remain unqualified.

### v0.12.6 · Blind crests
At Falkengrat 3,251 m the next right starts only 16 m beyond the summit. Give closely paired crests up to 4.1 s in the existing hazard slot and voice queue. Late speech still yields to the turn. Test at 4/30/60/120 polls per second and 15–38 m/s with actual clip durations and a busy channel. Wet 120 Hz full-brake checks from 26 and 28 m/s after 58 reaction ticks reached turn-in at 8.09 and 8.88 m/s against the advisory 13.31 m/s. These are simulated approaches, not safe-speed guarantees. Braking physics, camera mounts and records are unchanged.

### v0.12.7 · Brake release
The existing EASE cue read the stopped reverse timer. Track forward service-pedal time on physics ticks and keep the 90 ms tap filter. At 3,490 m on wet Falkengrat (7.61% descent), a 23 m/s approach with 58 reaction ticks and sustained full braking locked all four wheels. A simulated driver releasing 24 ticks after EASE at 3,473.54 m reached turn-in with absolute wheel slip ratios 0.035–0.430. This is one controlled 120 Hz case with ABS off. No pedal input or tyre forces are overridden.

### v0.12.8 · Chassis air resistance
Apply horizontal quadratic drag once through the centre of mass, including in flight. The synthetic 0.84 kg/m coefficient corresponds to CdA 1.4 m² at 1.2 kg/m³. Previously each of four grounded wheels paid this term as brake torque. Rolling, soil and water resistance remain at the wheels. Expect different coast speeds and stage times. Existing personal records are retained.
On Falkengrat at 3,451 m, 23 m/s, 120 Hz, full braking on ticks 58–149 with ABS off, first rear slip magnitude below 0.15 after release moved from 1,008 to 725 ms wet and 592 to 458 ms dry. Times are sampled from the release tick. Synthetic tests cover the combined force envelope, release into steering and airborne drag in both directions. No automatic torque or pedal intervention.

### v0.12.9 · Downshift protection during lock
Apply the existing 7,100 rpm downshift limit to both shaft speed and projected free rolling at current forward speed. No changes to engine inertia, clutch torque, pedal response or reverse. In a synthetic 39 m/s wet third-gear approach from 3,110 m with braking on ticks 10–79 and down requests at 42 and 62, peak RPM after pedal release fell from 8,473 to 5,591. First simultaneous absolute wheel slip below 0.15 moved from tick 151 to tick 37 after release (120 Hz). This guards gear selection only. It cannot prevent every mechanical overrun in a gear already engaged.

### v0.12.10 · Sequential shift feedback
The speed display briefly reports the transmission outcome through an accessible status region. A quiet, rate-limited selector click uses the existing muted audio bus. An in-progress shift keeps its normal engagement sound. Run node shift.mjs for touch, keyboard, raw controller, cut, limit, reverse, rolling overrev and mute coverage with controlled physics ticks. The unmodified release entry is separately exercised by controller.mjs.

### v0.12.11 · Falkengrat road materials
On Balanced and Detail, the road and first 45 cm of verge use a procedural 512 × 256 RGBA atlas. Each longitudinal strip follows the surveyed wheel paths and shoulder, with sky tint sampled from the simulation’s standing water estimate. Baked grain relief is visual only. The mip chain costs about 0.67 MiB plus a 0.5 MiB source buffer. Low and Mobile retain the original road material and single sampler. No new meshes, collision shapes or physics parameters. Run node --test road87.test.js for deterministic texture, strip alignment and material composition checks. Compare Chase, Driver and Hood across 640 m and 3,470 m in dry and wet weather. Browser timing under software rendering cannot establish hardware frame rates.

### v0.12.12 · Falkengrat on phones
The default phone preset (Low) now uses the same surveyed material boundaries, wheel paths and pooled water response as Balanced. On Low the original mineral texture follows distance along the road and lateral offset, with wear baked into vertex colors. The optional quality=mobile baked shader preserves its previous colors and UVs. The detailed atlas remains exclusive to Balanced and Detail. Road triangles share position, light and water calculations within each two-metre span (30 unique samples across 84 emitted corners). UVs stay independent across the verge seam. Check wet Low and dry Mobile at 628 and 3,470 m in all three cameras. The road87 tests check the wear footprint and bounds along the full route.

### v0.12.13 · Falkengrat gravel contact
Each decorative chip is cut into its surveyed shoulder triangle, 45–140 cm beyond the road. Six surrounding faces carry baked contact shade and three form the stone, retaining the previous nine triangles including ground. The small relief is decorative. Collision rocks keep their matching 3D hulls. Three splayed grass blades reuse each tuft’s geometry budget and random sample count. Run node --test scree.test.js to check projected area, contact height, verge bounds and triangle count.

### 0.12.14 · Suspension contact at launch and recovery

Rapier indexes the static stage before chassis creation. Previously the first suspension rays queried an empty index, including after snapshot restore. The new test checks four loads on a level start, split road/shoulder contact under braking and a fresh restart. On steep grades a level spawn can still leave an axle at full droop. No extra grip or forced support is applied.

The renderer now samples hub travel and the contact plane together after integration. A local tire-profile approximation accounts for bank and camber within bump travel. Across nine 1 s braking approaches per weather at 16 m/s with ABS on Falkengrat (25, 2720 and 3470 m, centre and both edges), the 95th percentile mesh correction on loaded tires was 4.3 mm dry and 4.1 mm wet. This does not simulate tire carcass flex or finite-width physical collision.

### 0.12.15 · Confirmed recovery on grades

Recovery fits chassis pitch, bank and height to four terrain rays and the spring curve at rest. It checks chassis clearance and usable suspension travel before charging five seconds. A blocked spot permits up to six metres back along the road. If none is clear the pause menu stays open without charging. Ordinary driving, the out-of-bounds safeguard and stage starts retain their previous behavior.

The four-stage survey found support at each of 12,635 whole-metre positions before the finish. Wet Falkengrat tests cover grades near ±7.4%, banking, repeated confirmation and drive-away at 120, 240 and 480 Hz. A synthetic obstruction checks retreat and refusal. This is an initial pose estimate. Gravity and normal driver inputs apply immediately on resume.

### 0.12.16 · Loss of graphics during a timed stage

In Chromium with WebGL deliberately lost and throttle held, the 0.12.15 public build advanced from 15 m to 43 m in 1.62 s with no usable picture. The browser regression now interrupts a moving car, verifies that the clock stays frozen, blocks driving and recovery until redraw, and requires explicit resume. The update test covers a pending installation while graphics are unavailable. Permanent GPU failure still requires reloading the site.

For the 0.12.15 review, five seconds of driving on Chromium SwiftShader at 844 × 390 produced 87 sampled frame gaps with median 50 ms and p95 117 ms. The 1920 × 1080 dry run provided only 14 samples with median 300 ms. These different workloads cannot establish a hardware comparison. Physical Android performance, steering feel and speaker intelligibility remain unverified.

## 0.12.17 · Falkengrat light and shade

The renderer projects surveyed cutting rims into sun space as each terrain block is prepared. Nearby receivers use the highest occlusion, preserving cool ambient fill and a softer overcast response. One chassis sample modulates the vehicle finish. This is an approximation with a 48 m light path limit, not per-panel ray tracing. No physics or road geometry changes. Run `node --test sunlight.test.js` for projected light direction, penumbra, stream order and join coverage. For visual checks compare both sides of the cut at 2720 m and 3470 m in dry and wet conditions.

## 0.12.18 · Rolling resistance

A wheel with a sliver of support used to get the full 95 N road or 230 N shoulder resistance. Baseline rolling resistance now scales with individual normal force. At the nominal 2,746.8 N corner load, both calibrations stay unchanged. Water and loose material retain their own losses. These are synthetic effective coefficients, not measured tire data. Existing times are retained. Run `node --test rolling.test.js` for unloading, split shoulder coasting and bidirectional wheel spin-down at 120, 240 and 480 Hz.

Steering diagnostics on software Chromium found sizeable delays before keyboard and touch dispatch and between pad sampling and the next physics update. A full steering step at 12 m/s with no aligning moment reached half the requested rack angle in 58 ms at all three rates. No changes to rack rate, tire grip, clock or input scheduling. Render submission and the following animation callback cannot establish display latency.

## 0.12.19 · Driver instruments

The static dial insert shares the chassis, with separate moving needles. The speed scale reads magnitude in either direction up to 200 km/h. The tachometer has an 8,000 rpm scale, distinct from the 7,450 rpm engine torque cutoff. The digital pod remains primary where the hands obscure the lower dials. Run `node --test cluster.test.js instrument57.test.js sightline38.test.js` to check calibration, framing and hand clearance.

The experimental earlier controller poll did not establish a consistent response gain across both simulated layouts. Retain the existing timing and clock. Software-browser event and submission times cannot measure physical controller or display latency.

## Wet windshield · 0.12.20

Falkengrat’s wet Driver view uses a chassis-mounted automatic blade and one instanced droplet batch. The 30 Hz visual approximation uses forward speed for runoff and sweep dwell. It assumes fresh spray and does not change available grip or simulate fluid optics. Reduced motion skips the effect at scene creation. The test suite exercises both sweep directions, droplet bounds, airflow and actual display clearance. Check portrait and landscape at rest and under throttle, including when the blade passes behind the gear display. Desktop software rendering cannot establish physical Android frame rates.

## Terrain preparation · 0.12.21

The opaque aggregate tile uses one bulk pixel write. RGB values go directly into the final normalized buffer during terrain preparation. Tests preserve seeded placement, clamping and rounding. Compare cold scene preparation separately from first Driver shader and texture uploads and warm camera cycling. WebGL method timings describe CPU submission, not displayed frames.

## Contact-driven surface deposits · 0.12.22

The paint shader receives four exposure values in wheel order. The visual model integrates loaded travel and slip on gravel, with faster deposition on wet loose surfaces and gradual wash on wet pavement. It leaves handling, tire grip and scoring unchanged. Compare clean launch, gravel, recovery and restart in Chase. Rates are artistic approximations. Tests cover individual wheel contact, reverse, washing and convergence across 120, 240 and 480 Hz.

## Wet spray · 0.12.23

Replay wet Falkengrat in Chase at speed, then brake to a stop. Loaded moving wheels eject water in proportion to local film, speed, load and slip. Large drops descend first and fine mist spreads in the wake. The spray uses the existing particle batch and radial texture. Its lower edge follows the emission height as each plume expands, so the ground cuts through fewer sprites. This is an optical approximation with no effect on grip. Check Driver and Hood for unobstructed views and repeat in dry conditions. The trail tests cover emission, lateral spread, expiry and pool limits.

## Falkengrat skyline · 0.12.24

Inspect the descent around 3,710 m in Chase, Driver and Hood. Three layers of distant relief now separate high headwalls, glacial bowls and foothills. A generated 256 × 128 grayscale pattern modulates the rock faces and fades into valley haze. It uses 128 KiB of RGBA texels before mipmaps and 22.5 KiB of UV coordinates. The existing single distant mesh keeps its triangle count. These camera-relative peaks are scenery only. The terrain probe suite checks the separate drivable surface. Horizon tests check ring continuity, profile winding, weather consistency and neutral texture at the lower skirt.

## Falkengrat limestone · 0.12.25

Compare the parked view around 2,720 m and the descent at 3,710 m. Rock beds follow world elevation and fold along the survey. Rust tint varies around joints, and damp rock darkens more toward the drainage channel. The existing shoulder and cliff triangles share the terrain batch. The joint pattern uses a 128 × 128 RGBA texture (64 KiB before mipmaps on Balanced and Detail, packed into existing alpha on Low and Mobile). Distant ridges retain their existing texture size and use broken ledges to interrupt long vertical shading. These effects leave collision geometry and road grip unchanged. Run the fracture, horizon and road tests to check material selection and coordinate continuity.

### 0.12.26 · Falkengrat verges

Soil cover now blends into exposed limestone using the gradient on both sides of each bank vertex. Altitude and drainage vary the grass and soil together. The wet preset darkens both according to the shoulder film at the selected drying time. This is visual habitat shading. It adds no collision surfaces, plants, textures or draw passes. The joint texture still switches by triangle on steep cuts. Run `node --test woodland.test.js` to check the former one-metre boundary, grass roots and sampling budget. Inspect the right bank from 1,646 m and the shallow banks around 2,986 m in both weather settings.

### 0.12.27 · Directional collision damage

The chassis contact force in vehicle coordinates drives ten body zones. Separate hits add crush up to each zone’s limit. The front cooling penalty now depends on the inward longitudinal component. Existing suspension alignment damage still follows distance from each corner. A wheel-area strike uses the chassis proxy, with no separate tyre impact collider or puncture simulation.

Run `node --test scrape69.test.js vehicle.test.js` for the 1,120 kg guided rig at 8 m/s. A rebound at 10% speed implies 9,856 N·s and 35,482 J lost. Compare front, rear, door and wheel-area strikes at 120, 240 and 480 Hz. The rig constrains rotation to isolate contact response. Tests also cover sliding, separated impacts, bumper trim, combined front wheel clearance and restoring the shell. Body deformation is visual and leaves the rigid collision shape unchanged.

### 0.12.28 · Oblique contacts and rear wheel clearance

Run `node --test oblique.test.js vehicle.test.js`. Free Kesselpass strikes use the production rock, rail and terrain at 120, 240 and 480 Hz. At 30 m, a 0.75 rad approach at 10 m/s hits the front right. Rotating the starting chassis by π and reversing its velocity relative to the body puts the rear left into the rail. A second fixture hits a rock then a rail. The solver can retire a contact manifold before the force event. In that case the nearest point on the chassis for that collider pair approximates the strike. Unlocated events retain their energy and penalty without inventing a central dent.

The rear quarter frame follows the wheel tub. The tyre cylinder cleared the shell by 18.97 mm at minimum in 30 sampled rear poses including combined damage. This is a geometry check. Wheels still use suspension rays. At 20 m/s secondary contacts can vary with timestep, including the number of separate penalties.

### 0.12.29 · Brake balance

Cycle the brake button before a stage. Front share is 70%, the original (1.39 + 0.64 × 0.8) / 2.55, or 78%. All share the same 4,650 N·m nominal service torque before ABS and fade. The rear handbrake is independent. Run `node --test balance.test.js interlock61.test.js` for torque, ABS, yaw and reverse checks. Controller replay cycles all splits and verifies pause lockout.

A 120 Hz coast then brake sample on Falkengrat started at 25 m and 20 m/s, coasting for 19 ticks before 66% pedal without ABS. From pedal application to 0.3 m/s, integrated horizontal speed gave 20.40 / 19.98 / 19.76 m dry and 23.57 / 23.61 / 24.17 m wet in ascending front share order. Entry speeds were equal across setups within each surface (18.69 m/s dry and 18.96 wet). These are simulation comparisons, not measured vehicle data or universal setup advice.

### 0.12.30 · Rear differential

The synthetic rear clutch packs vary preload (5, 24 or 52 Nm) and drive/coast locking ramps. Stock retains the original calibration. Run `node --test diff*.test.js` for torque conservation, dissipation, reversal, wet split grip and lift-off at 120/240/480 Hz. At 120 Hz on the wet shoulder launch, Loose increased mean rear wheel speed difference from 1.98 to 6.80 rad/s. Mean lift-off yaw magnitude was 0.279, 0.273 and 0.264 rad/s for Loose, Stock and Tight. The ordering held across rates but the wheel speeds depend on timestep. Below clutch limits the settings can behave alike. These are simulation checks, not measured vehicle data.

Run `node route.mjs 'falke&weather=wet' Tight` or `node route.mjs falke Loose` for alternate stage checks. Omit the last argument for Stock.

### 0.12.31 · AWD handbrake

Run `node --test handDrive.test.js` for mirrored wet and dry entries at 120, 240 and 480 Hz. A simulated rear disconnect routes torque through the front axle, reflecting the same weights into clutch speed, inertia and work. A linear 150 ms return approximates hydraulic engagement. There is no direct yaw input.

At 12 m/s and 35% throttle in the wet, both rear wheels locked for 36–37 of 48 samples during a 400 ms pull, previously zero. Dry lock onset varies with timestep. A 550 ms dry pull produced 26, 19 and 16 locked samples at the three respective rates, sampled at 120 Hz. All recovered with countersteer. This is synthetic calibration without hardware or real-car validation.

### 0.12.32 · Rear lock convergence

During a handbrake pull and centre clutch return, the default car refreshes shaft torque, strut loads and rigid-body contact at 240 Hz. Normal driving and input stay at 120 Hz. Tire integration stays at 480 Hz. Run `node --test handDrive.test.js` for mirrored lock, recovery, elapsed time and timestep restoration.

At 12 m/s with 35% throttle the dry 550 ms pull changed from 26 to 19 locked samples, versus 16 at 480 Hz. The 400 ms pull changed from eight to one, versus zero. These are samples at 120 Hz, with both rear wheels near zero speed. The model remains timestep-sensitive. Local warm median active tick cost increased from about 0.18 to 0.33 ms. Browser presentation latency and controller sampling remain separate limitations.

### 0.12.33 · Rear glass and stop lamps

The formed pane follows the rear pillars. A directional sky gradient and Fresnel term approximate reflection without rendering a second scene. The painted shell uses roughness to soften the reflected horizon. The high stop and two outer clusters share one brake signal and one draw. The glass, wiper, seals and lamps follow the existing panel deformation field.

On the Falkengrat moving inspection at 1,653 m, wet 844×390 Low and dry 1280×720 Detail retained 15 and 16 Chase draws respectively. The final assembly adds 268 triangles and 17,928 geometry buffer bytes. Software Chromium frame times varied substantially. No hardware speedup is claimed. The hatch tests check pillar fit, weather, braking, camera visibility, deformation and restoration.

### 0.12.34 · Automatic graphics

The default controller targets 60 FPS. Coarse pointers, four or fewer logical cores or at most 4 GiB of reported memory start at 0.72 scale. Other devices start at 0.92. A fresh page or stage load estimates again. Rendering can step from 0.48 on smaller devices or 0.60 elsewhere up to 1.00 (1.20 at high pixel density), capped at 950,000 scene pixels. The HUD remains at CSS resolution. Optional URL quality limits remain available. Low tops out at 0.72, Balanced at 1.00 and Detail at the device ceiling.

Only the scene buffer, fine roadside detail range (82–175 m) and particle emission change while driving. Shader families, collision objects, primary shadows, road geometry and 120 Hz physics stay fixed. Two consecutive half-second windows below 54 FPS trigger one reduction. Each requires multiple late frames. Samples contribute up to 100 ms each. Six windows at 58 FPS or better allow a trial increase. A 0.4–0.75 s cooldown and longer waits after failed probes limit repeated allocations. On synthetic 30 Hz input the first reduction took 1 s. With continuous 60 Hz recovery the first increase took 3 s and 0.48 → 1.20 took 21.75 s.

Run `npm run benchmark` after installing Chromium. For comparison, put a clean v0.12.33 source checkout in a sibling directory and run `FRAMES=78 node quality.mjs ../baseline . . ../baseline`. CAMERA=0/1/2 selects Chase/Driver/Hood. SHOTS supplies an optional image prefix. Each run uses the same 1,646 m Falkengrat entry, three fixed simulation ticks per draw and measured RAF gaps. JSON includes the renderer, FPS, median/p95/p99 ms, final third, scale and detail transitions, draw counts, geometry, textures and browser-reported heap where available. Synthetic timing is reported separately. RAF timing measures browser cadence and does not measure display latency.

Two serial trials per version on Chromium SwiftShader, wet phone and dry desktop. The final 26 frames of each trial gave these results.

| Viewport | v0.12.33 FPS | Auto FPS | Prior p95 ms | Auto p95 ms |
| --- | --- | --- | --- | --- |
| 844×390 | 9.8 / 15.0 | 37.0 / 20.8 | 268 / 93 | 43 / 85 |
| 1280×720 | 6.0 / 3.5 | 5.8 / 6.8 | 316 / 457 | 266 / 233 |

Full-run results were mixed. In the slower Auto trial, desktop p99 reached 1,569 ms and phone averaged 7.2 FPS. Initial stalls remain a problem. Average draws stayed at 14.7 / 15.6 and desktop triangles fell from 39,019 to 38,263. Both versions reached the same station and speed per viewport. The two trials cannot establish a general speedup or phone performance. CI checks recovery, limits, buffer size, layout and simulation independence without a hardware-specific FPS threshold.

### 0.12.35 · Foreground cadence

Auto targets 60 FPS. It can use a slower reference only after 24 consistent foreground intervals in the menu or a stationary countdown with no new scene draw. The reference is bounded at 30 Hz. Visibility changes invalidate it. Five consecutive faster frames can restore the 60 Hz target. A quick resume without fresh evidence uses 60 Hz. A browser cap and consistent CPU contention can look alike, so the measurement is an estimate.

Run `node --test cadence.test.js resolution.test.js` and `node cadence.mjs` for preset bounds, visibility, immediate Start, stage changes and recovery. The browser fixture drives the app loop with synthetic timestamps and feeds simulated loaded intervals to the same observer. At 412 × 915 and DPR 2, simulated fixed 30 and 50 Hz recovered to 1.20 scale from 0.72, where 0.12.34 fell to 0.48. A 60 Hz simulation slowing to 30 above 0.60 scale spent 1,365 of 1,500 observations at 0.60 on both builds, then returned to 1.20 when load cleared. These are control responses, not hardware frame rates. The separate artifact test drives WebGL with real browser timing.

### 0.12.36 · Auto aggregate relief

On the lightweight Auto path, sustained headroom at level 4 prepares four rows per frame for 32 draws. At level 5 or higher the terrain uses a cached 128×128 RGBA tile. It returns to the original at level 3 or lower. Low and Mobile stay on their original map. The fixed-light relief uses neighboring aggregate heights and a roughness estimate, with a cooler, tighter response on wet Falkengrat. It preserves limestone alpha. There are no dynamic reflections or changes to traction.

For a matched high-budget mobile cost probe use `HEADROOM=1 FRAMES=72 node quality.mjs . ../baseline ../baseline .` with a clean v0.12.35 checkout. This forces the high budget before timing and measures actual browser frame gaps. Use normal benchmark mode for real adaptation. The live controller alone decides whether the feature activates.

At 844×390 CSS, 1012×468 framebuffer, a software Chromium test near 3470 m alternated maps in five-frame blocks and reversed order on replay. Across 160 samples per map and weather, median/p95/p99 gaps in ms were wet 115/243/418 → 117/227/361 and dry 140/357/419 → 144/393/636. Dry p95 changed direction with order, with 27 gaps above 250 ms per variant. Sustained dry trials also showed slow tails. Timing is noisy even on unchanged desktop controls. This is a bounded visual upgrade with unresolved tail risk. No hardware speedup established.

Peak 16 calls and 33,852 triangles were unchanged. Promotion retained one extra texture (64 KiB CPU, about 85 KiB GPU including mipmaps). A low → high → low → high exercise retained eight shader programs and reused that texture. Maximum observed preparation slice was 15.7 ms in one synthetic run and 0.8 ms on repeat. All six lower-budget dry/wet camera comparisons matched byte for byte.

### 0.12.37 · Bounded texture transitions

Auto crosses a cached half-strength aggregate map for three rendered frames in either direction. Both maps are prepared together in 32 slices. Level 4 holds the previous target. Low and Mobile bypass relief. The intermediate costs 64 KiB CPU and about 85 KiB GPU including mipmaps after first use. Lighting and physics are unchanged.

With a frozen pose at 3,470 m on Falkengrat, both endpoints matched 0.12.36 exactly across Chase, Driver and Hood in wet and dry conditions. Worst adjacent RGB RMS differences fell 45–47% across those six comparisons. Wet Hood went from 0.909 to 0.499 on the 0–255 scale.

Software Chromium at 844×390 CSS with three simulation ticks per draw, two runs per variant and weather, discarding eight warmup frames per run. Switching textures every seven frames at fixed 1012×468 reduced observed p95 gaps from 341 to 206 ms wet and 322 to 220 ms dry. With an accelerated Auto trace including resize and first use, wet median/p95/p99 gaps went from 112/253/490 to 116/315/487 ms, dry from 124/285/370 to 89/203/282 ms. Wet p95 remains a risk. The second upload took place on frames with 1.3–6.6 ms CPU draw submission. Peak calls and triangles on that trace stayed at 15 and 29,702 with nine shader programs. These noisy software trials support the visual change only. Use the headroom benchmark above for steady state, which skips the transition.

### 0.12.38 · wet wheel paths

Falkengrat uses the existing pooled-water mask at terrain preparation. Sealed paths return more skylight than porous gravel. This is a baked approximation. No new shader, texture, draw or physics change. The explicit Mobile path stays unchanged. All 18 dry Auto images matched across Chase, Driver and Hood at 40 and 3470 m through low, intermediate and high detail.

Chromium SwiftShader, 844×390 CSS, three 120 Hz ticks per submitted frame, two trials per arm with eight warmup frames omitted. Wet p95 frame gaps in ms for 0.12.37 → candidate were 283 → 193 during forced adaptive transitions, 170 → 114 on gravel and 132 → 160 on asphalt. Repeating asphalt with the candidate first and last yielded 298 → 178. The ordering sensitivity precludes a speed claim. Peak moving gravel counts stayed at 16 draws, 32,353 triangles, four textures and nine programs. Physical phone performance remains unverified.

### 0.12.39 · Falkengrat forest

Default stands share the existing flared trunks and habitat-dependent crowns. Tree positions, grass seeds, terrain visibility and physics stay unchanged. Fir triangles fall from 46 to 42 and broadleaf from 76 to 69. All 72 indexed versus flat image pairs matched across 40, 520 and 3470 m, three cameras, two detail states, wet and dry at 844×390 and 1280×720. Changed packing occasionally exposes one extra batch in static views.

SwiftShader moving Auto trials used two serial runs per build per size, with reversed order across sizes and 90 measured frames per run. Wet phone median/p95/p99 frame gaps in ms were 148/408/646 → 104/319/593. Dry desktop was 300/524/653 → 253/474/679. Both peaked at 14 draws. Submitted triangle peaks fell from 33,983 to 33,321 and 42,113 to 41,243. Frame tails vary and physical phone performance remains unverified.

## 0.12.40 · One-wheel rebound

The 120 Hz chassis now limits free extension by balancing the spring and anti-roll force against rebound damping. A separating wheel keeps spinning without tyre forces. Rendering uses the same calculation at the post-step pose. This remains a massless suspension approximation.

A local straight rig started at 12 m/s and coasted over mirrored cosine profiles sampled every 50 mm. At 120/240/480 Hz a 75 mm high, 1.6 m long bump gave 3.8–4.0 mm peak separation. A 160 mm deep, 1.2 m long rut gave 65.7–67.4 mm. Left and right landing impulses matched to 0.1 N·s. The first 50 ms after recontact measured 155–163 and 439–457 N·s respectively. Individual samples remain step-sensitive and the deep rut reaches the existing 11 kN ceiling. Changing the initial station by up to 75 mm at 120 Hz widened the rut impulse range to 439–470 N·s. The opposite wheel stays coupled through the bar, whose prior load is approximated during separation.

Run `node --test rebound.test.js` for free return, stored energy, detachment, visual timing, recontact and reset. Full-stage checks use the default driver. These synthetic checks do not establish real spring calibration or wheel-hop fidelity.

## 0.12.41 · Handbrake and rebound timing

The handbrake can switch a 120 Hz tick to two half steps. Suspension rays sample the pose reached over the preceding interval, so free travel and its rate now use that elapsed time. The upcoming step still determines force integration.

A 160 mm deep cosine rut under the right wheels with a nine-tick handbrake pulse previously gave 2.11 mm disagreement with the post-step hub. This fell to zero in the replay. Across switching 120 Hz and fixed 240/480 Hz, the first 50 ms of front-right landing impulse changed from 501/475/473 to 468/475/473 N·s. Peak roll in the switching run rose from 1.62° to 1.77°. The static anti-roll test checks equal transfers at the lighter spring limit. Individual force caps can still change the total supported load. An extreme 450 mm ditch caused a chassis impact at fixed 240 Hz on both builds, outside the ordinary bump cases. Full impact energy convergence remains unproven.

## v0.12.43 guardrail mapping

Both rail edges follow independent 3D lengths with one tile per two metres. The face, folded cap and post tests in boundary.test.js check scale and position. No material, draw or collider was added. In 844×390 wet Falkengrat Auto replays starting at 2,516 m, peak draws stayed at 16 and peak triangles at 37,783. SwiftShader frame intervals were noisy. Short runs showed p95 rising from 93 to 131 ms. A longer reverse-order repeat (410 samples per build) showed median/p95/p99 of 48/119/212 ms before and 41/105/169 ms after. Dry desktop p99 rose from 374 to 402 ms. These tests establish a visible correction without a consistent timing trend. Hardware performance remains unverified.

## Player benchmark

FALKE-01 runs dry Falkengrat with the normal Auto renderer, stock car and default assists. Four 15-second sections cover forest, gravel hairpin, crest and a loose turn with a timed handbrake pull. Each shows Chase, Driver and Hood for five seconds each. Scene cuts include reset and streaming work. Four seconds of warm-up precede sampling. The independent benchmark entry never calls the time-trial finish or save code.

At each animation callback the physics target is elapsed milliseconds × 120 / 1000, rounded down and capped at 7,200 ticks. Foreground loss, context loss, a measured viewport change or a gap over two seconds invalidates the result. Duration includes the final callback crossing 60 seconds. Repeatability is checked on the same build and host, without claiming bit equality across devices.

The local report includes actual drawing-buffer pixels, relative Auto scale, detail range, particle multiplier, draw and triangle peaks, sampled JS heap where available, and callback intervals. The budget counter allows up to 17 ms for timestamp rounding. The stricter long-frame count uses 25 ms. CPU + submit measures JS elapsed work including any blocking renderer calls and excludes the report display. GPU time and actual presentation are unavailable. The graph shows half-second peak intervals on a log scale. JSON includes settings transitions and the sampled timeline. No network submission.

## Graphics qualification roadmap

1. Establish the replay. Player Auto path implemented. Fixed-quality engineering comparisons still pending. Use three warmed 60-second trials per arm, identical resolution, cameras, weather and tick inputs. Retain both the original and last accepted baseline. Target 60 Hz, p95 within 5% of 16.67 ms and under 1% above 25 ms on supported hardware. Report 30 Hz separately for slower devices.
2. Instrumentation in progress. Next add renderer pass isolation and active particle counts. Physical phone, thermal and GPU timings remain unverified.
3–7. Profile stalls, spatial visibility, instancing, distance transitions and texture budgets in order.
8–14. Check lighting, road filtering, gravel materials, wear, road geometry, verge blending and contact shading.
15–21. Check depth, vegetation, roadside details, shadows, body materials, suspension and camera.
22–28. Check dust, gravel, marks, antialiasing, streaming, Auto and wet materials.
29–30. Measure optional effects separately, then repeat the full qualification. Existing features need evidence before sign-off.

### Graphics steps 1–2 · FALKE-01 developer reference

After the README setup run `node profile.mjs fixed`, then `node profile.mjs auto` separately. Each arm runs three fresh pages serially, each with four seconds of warm-up and 60 seconds measured. Keep the same browser, viewport, device scale, machine load and flags across revisions. Repeat in reverse order before attributing a performance change. Check the JSON under `reports/profile-<version>-<mode>/` before rerunning, as files are overwritten. Archive the Git SHA alongside the replay hash because the driver, physics and rendering live outside replay.js. Use clean checkouts. No profiler code or switches ship in the game.

The harness bundles the game locally with probes, runs its benchmark clock and verifies the endpoint across trials. Fixed holds 607×280, scale 0.72, 96 m detail and 0.55 particle budget. Auto uses the shipping controller. For draw isolation run `node profile.mjs no-submit` or `node profile.mjs no-trails` at the fixed settings. The first skips WebGL scene submission. The second hides only the particle batch. Both retain simulation and scene preparation. For image comparisons append `--stills` to fixed or no-trails in separate runs. These use 100 ms clock increments and assert the capture tick at 2.5, 7.5 and 12.5 seconds in each section (Chase, Driver, Hood). Compare those PNGs only against the same capture clock.

#### v0.12.44 baseline

Game revision `8a69f4d9710094d306527da6e7e008a58719cc6c`, Chromium 141.0.7390.37 with software WebGL, 844×390 CSS pixels, touch emulation and DPR 2. Each row reports callback intervals in ms and the 95th percentile of CPU spans in ms. Counts over 25 ms exceed 1.5 times the 60 Hz budget.

|Arm|Samples|Hz|Median|p95|p99|>25 ms|Physics + policy|Scene prep|Submit|Draws p95|Triangles p95|Active particles p95|
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|fixed|806|13.4|66.6|166.6|233.4|799|11.5|5.5|3.4|15|32262|5|
|fixed|745|12.4|66.7|166.6|283.4|741|14.6|5.2|2.9|15|33026|4|
|fixed|599|10.0|83.3|233.3|350.1|596|19.8|6.4|3|15|32262|4|
|auto|868|14.5|50|166.7|266.6|816|15.9|4.7|3.3|15|32545|3|
|auto|1128|18.8|33.4|133.3|333.3|909|11.8|4.7|2.6|15|31366|4|
|auto|1104|18.4|50|116.7|233.3|980|9.1|4|2.2|15|32166|4|
|no-submit|3396|56.6|16.7|16.8|50|58|4.2|2.8|0|0|0|4|
|no-submit|3328|55.5|16.7|16.8|50|58|4.9|2.6|0|0|0|4|
|no-submit|3322|55.4|16.7|16.8|50|56|4.8|3|0|0|0|4|

Replay SHA-256 `9051b15aaf7d55203c9fe48a090aa6d4b1bcce0ee403f25956b6813392e79904`. All nine runs ended at tick 7,200 and station 2496.447 m.
Auto ended at 405×187. Fixed reached 21 geometries and six textures in trial one. Sampled JS heap readings across the trials were coarse (188–199 MB). This excludes a reliable accounting of GPU memory. Optional WebGL2 elapsed queries poll up to eight outstanding samples and discard disjoint or unresolved results. GPU timing was unavailable here.

Each gap precedes the work on its row. Compare it with the **previous** row. Skipping submission brought p95 to 16.8 ms, yet one 417 ms gap followed 397 ms in the physics and policy span. Auto's longest interval was 1,017 ms. Investigate long main-thread tasks and section changes separately from sustained rendering load. Submission CPU time cannot establish GPU cost or presentation latency. These results miss the frame budget and do not establish phone performance or thermal behavior.

### 0.12.45 · Upper Auto probe

At DPR ≥1.3 Auto can try 1.30× after ten stable half-second windows at level 6 following cooldown. It keeps the 950,000-pixel ceiling and existing particle budget. The extra decorative draw range uses existing geometry. At the Falkengrat start in a controlled 844×390 touch viewport, Chase changed from 35,885 to 36,905 triangles at the same 14 calls. Driver and Hood also added 1,020 triangles each with unchanged call counts. Holding resolution constant showed a small distant verge difference. Other courses without this batch gained resolution only. A sustained slowdown returns to level 6, or level 5 for severe overload.

Three warmed FALKE-01 software Chromium trials per arm reached the same endpoint as the reference above. Fixed interval p95 was 183.3 / 133.4 / 150 ms and p99 was 316.6 / 250 / 233.2 ms. Auto p95 was 66.7 / 100 / 83.3 ms and p99 was 116.7 / 133.3 / 133.3 ms. Auto measured only levels 0–1 on this host. Host variability rules out attributing a speedup to the new tier. Scripted cadence tests exercise promotion, fallback and recovery at measured 30/50/60 Hz ceilings. Real high-tier frame cost and sustained device performance require another on-device benchmark.

### 0.12.46 · Streaming across known destinations

FALKE-01 supplies the next section's station to the ordinary terrain queue. One spare 8 m construction slice per rendered frame is available after the current neighbourhood. Up to five extra mobile or seven desktop strips can be retained. Unanticipated jumps still finish visible strips synchronously. The simulation, visibility radii, replay clock, inputs and sampling remain unchanged.

Three warmed trials per arm on software Chromium 141 at 844×390 CSS pixels and DPR 2 compared 0.12.45 with the candidate. Fixed held 607×280. Boundaries below cover ±500 ms around each transition, grouping each callback gap with the previous frame's work. All samples are included.

|Mode|Median stream at nine cuts, ms|Median submit at cuts, ms|Boundary gap p95 / p99, ms|Other gap p95 / p99, ms|
|---|---|---|---|---|
|Fixed before|138.4|8.3|283.3 / 466.7|150 / 266.7|
|Fixed after|2.9|4.8|100 / 150|83.4 / 150|
|Auto before|75.2|5.6|150 / 233.3|83.4 / 150|
|Auto after|2.2|4.6|99.9 / 149.9|66.7 / 133.3|

The stream measurement brackets stream(r.s) in view.js. Reset plus the first simulation tick still peaked at 178 ms on Auto. Host load varied, so steady-state gains cannot be attributed to prefetch. All 12 fixed replay PNG pairs matched byte for byte. Peak completed terrain attribute storage in that separate capture rose from 4,154,628 to 5,985,267 bytes, excluding in-progress allocations and GPU copies. No hardware timing claim.

### 0.12.47 • Hatchback body

The tail regression projects axis-aligned rear faces onto shared planes and rejects positive-area overlap. It allows adjoining panel edges. This checks a specific cause of depth fighting, not arbitrary sloped surfaces or every possible collision pose. The existing wheel sweeps, damaged alignment and camera tests still apply. Dry and wet moving inspection included eight forced Auto levels with alternating brake states, plus Chase, Driver and Hood checks.

At 1,646 m the revised car removed 130 triangles and 13,260 geometry bytes with unchanged draw counts (15 wet Low, 16 dry Detail). FALKE-01 in software Chromium, 844×390 CSS, DPR 2, three warmed runs per arm. Medians of trial statistics in ms follow.

| Mode | Version | RAF/s | p50 | p95 | p99 |
|---|---|---:|---:|---:|---:|
| Fixed 607×280 | .46 | 18.3 | 50 | 116.6 | 150.1 |
| Fixed 607×280 | .47 | 19.5 | 50 | 100 | 133.4 |
| Auto | .46 | 18.6 | 49.9 | 116.6 | 200 |
| Auto | .47 | 24.7 | 33.4 | 83.3 | 133.3 |

Fixed trials alternated AB, BA, AB with only the vehicle source substituted. All six ended at 2,496.447 m. Peak triangles fell from 36,027 to 35,897. An earlier unpaired fixed comparison against archived .46 gave worse p95 (83.4 to 116.7 ms). Auto had one .47 p99 of 333.3 ms. Timings vary substantially with host load. These runs establish a geometry saving, not a hardware speedup.

### 0.12.48 • Driver view

The seated camera rotates locally around the existing eye anchor. A radial 16% dead zone, neutral latch, bounded yaw (55°) and pitch (13° up, 19° down) keep it independent of steering and pedals. Reduced motion halves the angles. Controller tests cover canonical Android Junglecat and standard layouts, simultaneous input, raw signed-trigger separation, reset and disconnect. Camera tests cover 30/60/120 Hz return and orientation. The browser replay sweeps the packaged Driver view on both simulated layouts. Physical stick mapping varies by browser and remains unverified.

### 0.12.49 • Open verges and valley relief

The same 12 m survey spans select rendered and physical guardrails. Beam ends taper into the ground. The 27×27 world grid extends the visible banks and reuses the aggregate map. Its 1,352 triangles are scenery beyond the finite road and collision banks. Tests cover grid overlap and backtracking, four stages with two deliberate exits each, and preventing recovery from awarding a missed split or finish.

FALKE-01 against 0.12.48, three warmed 60 s trials per arm in alternating order, Chromium SwiftShader, touch viewport 844×390 DPR 2. The revised grid draws behind nearby surfaces and interpolates aerial perspective across its vertices. Medians across trials, frame intervals in ms.

| Mode | RAF/s | p50 | p95 | p99 | Frames per trial |
|---|---:|---:|---:|---:|---|
| Fixed 1097×507 level 7 before | 11.81 | 83.3 | 116.7 | 133.4 | 711, 675, 709 |
| Fixed after | 11.19 | 83.4 | 116.7 | 133.3 | 644, 672, 683 |
| Auto before | 50.52 | 16.7 | 33.4 | 50.0 | 2762, 3032, 3153 |
| Auto after | 50.14 | 16.7 | 33.4 | 49.9 | 2717, 3009, 3251 |

Peak fixed triangles fell from 37,931 to 34,227, calls increased from 15 to 16 and textures stayed at eight. All trials ended at 2,496.447 m. Auto used levels 0–1 in both arms. Frames over 25 ms totalled 1,663 of 8,947 on Auto before and 1,618 of 8,977 after. Fixed throughput fell 5.2% despite similar tails. These are callback measurements on shared software rendering. GPU timing, phone thermals and sustained 60 FPS remain unverified.

## 0.12.50 · Grove spacing and Finnish causeway

Open-verge trees now follow the local terrain between 14.52 and 18.24 m from the centreline. On Saarijärvi, 18 wooded islets replace the uniform offshore line of cones. These are distant scenery, outside the 13 m recovery boundary. No new render pass or collision proxy. The grove tests bound trunk placement and verify the crown roots lie inside the hexagonal island tops.

FALKE-01 on Chromium SwiftShader, 844×390 CSS pixels at DPR 2, alternating order, three warmed 60 s trials per arm. Medians of trial summaries, all ending at 2,496.447 m.

| Mode | RAF FPS | p50 ms | p95 ms | p99 ms | Frame counts |
|---|---:|---:|---:|---:|---|
| Fixed 1097×507 level 7 before | 11.63 | 83.3 | 116.7 | 149.9 | 640, 698, 701 |
| Fixed after | 11.02 | 83.4 | 116.7 | 133.4 | 655, 662, 697 |
| Auto before | 50.60 | 16.7 | 33.4 | 50 | 3134, 3037, 2875 |
| Auto after | 49.04 | 16.7 | 33.4 | 50 | 2943, 3125, 2888 |

Peak calls and textures held at 16 and 8 fixed, 16 and 6 Auto. Fixed triangles peaked at 34,227 before and 34,287 after. Auto peaked at 32,087 in both, levels 0–1. Auto intervals above 25 ms rose from 1,549/9,046 to 1,651/8,956. Median throughput declined in both modes, but paired directions varied. This is a visual change with no demonstrated speedup. Physical device timing remains unverified.

Separate causeway inspection used 692×319, 199 intervals per run in before/after/after/before order, advancing ten fixed ticks per image through 785.62–1,110.26 m with three cameras and Driver pans. All four p50s were 33.4 ms and p95s were 66.6–66.7 ms. This controlled view sweep measures rendering cost separately from real-time FALKE-01.

## 0.12.51 · Valley cache and mountain relief

The moving grid retains both sample arrays and reuses interior lighting on overlap. A one-cell move samples 27 new points. A 302-position comparison against 0.12.50 matched positions, UVs and packed colours exactly, including reversals and jumps. In three alternating Node trials of 300 crossings, median grid preparation fell from 0.125 to 0.070 ms. This isolated saving is a small fraction of a frame. Falkengrat now maps eroded bedding by elevation and bakes cooler shaded flutes into the existing 256×128 texture. Some diagonal grooves remain apparent.

FALKE-01, Chromium SwiftShader at 844×390 CSS pixels and DPR 2. Three warmed 60 s runs per arm in alternating order. All finished at 2,496.447 m. Median trial results follow.

| Mode | RAF FPS | p50 ms | p95 ms | p99 ms | Frames |
|---|---:|---:|---:|---:|---|
| Fixed 1097×507 level 7 before | 11.19 | 83.4 | 116.7 | 150 | 672, 671, 673 |
| Fixed after | 11.23 | 83.4 | 116.7 | 133.4 | 675, 691, 667 |
| Auto before | 51.94 | 16.7 | 33.4 | 49.9 | 3051, 3117, 3135 |
| Auto after | 49.97 | 16.7 | 33.4 | 50 | 2867, 2999, 3191 |

Both fixed arms peaked at 16 calls, 34,287 triangles and eight textures. Auto used levels 0–1 and peaked at 16 calls, 32,087 triangles and six textures in both arms. Auto intervals above 25 ms rose from 1,331/9,303 to 1,545/9,057. Two Auto pairs slowed and one improved. These shared-host results establish neither a whole-game speedup nor physical Android performance.

## Wet tyre sound · 0.12.52

Run `node --test waterAudio.test.js` and `node spray.mjs`. The latter feeds four seconds of wet Falkengrat acceleration at 120 physics ticks/s to paired Chromium offline mixes at 48 kHz. Only spray differs between the mixes. Compare the last second before muting, dry resume after 125 ms and final silence. The outside and Driver difference signals measured 0.01235 and 0.00766 RMS locally. These are digital levels, not a loudness calibration.

One filtered source shares the existing noise buffer and effects bus, created on first wet contact. Its amplitude follows the square root of summed longitudinal water drag power with a ceiling near 13 kW. Lateral spray during sideways slides is outside this approximation. The simulation forces are unchanged. The silent benchmark cannot establish audio cost or speaker quality.

## Lateral wet scrub · 0.12.53

The existing skid envelope saturates at high combined slip. For wet sliding, the same rubber filter now brightens with dissipated lateral power, using the opposing part of tyre side force times sideways patch velocity. The solver already limits that force under braking. The effect fades below 0.6 mm film and saturates at 30 kW across four contacts. These are mix parameters. No forces or grip limits change.

Run `node spray.mjs` for a wet launch followed by a short steering and handbrake input. Paired 48 kHz Driver mixes retain the same longitudinal spray, engine and grit. Locally the difference signal measured 15.7% of baseline RMS during the slide and 0.8% near recovery. This checks signal contrast, not perceived loudness, road re-entry or speaker intelligibility. The added cue reuses the existing noise filter and gain.

## Gravel scatter · 0.12.54

In Chase, watch the rear wheels during the FALKE-01 dust slide. A loaded contact emits irregular fragments in the direction of tread slip. Fines spread with lateral shear and drift in the wake. The effect uses the existing particle pool, texture and draw. Fragment height uses gravity and the original contact plane, so steep slopes can separate a chip from its approximate shadow. Particles do not affect grip or collisions.

Serial 60-second replays on Chromium 141 with SwiftShader, 844 × 390 CSS at DPR 2, compared 0.12.53 and this change. Three fixed level-7 runs per build (1097 × 507) in AB/BA/AB order gave median-of-run frame intervals p50/p95/p99 of 83.4/133.3/150 ms and 83.4/116.7/150 ms respectively. Peak particle quads increased from 20 to 22. Both peaked at 16 calls, 34,287 triangles and eight textures. Two Auto runs each in BA/AB order gave 47.92/47.86 versus 46.51/50.24 RAF FPS, both at 33.4 ms p95 and about 50 ms p99. All runs ended at the same distance. This comparison establishes no hardware speedup. A separate matched wet slide produced identical images at all 15 sampled frames.

## Auto verge cover · 0.12.55

On eligible high-density screens Auto can probe level 8 after 16 stable half-second windows beyond the level 7 cooldown. It keeps 1.30× scale, 198 m detail and the same particle limit. Two slow windows trigger a retreat. Severe pressure falls directly to level 5. An unsuccessful probe delays the next attempt. Manual modes keep their bounds. The benchmark JSON records level changes even when scale stays flat.

One mesh reuses the terrain material. A 48-row circular buffer places clumps on the outer shoulder triangles, fading them out between 31 and 46 metres in either direction. Returning through a section restores the same plants. Geometry and its position reference take 211,680 bytes of typed arrays, plus a small row table. Lower tiers do not build this mesh before the first promotion. After demotion the mesh fades out and stays allocated for reuse. No vegetation contacts or handling changes. The clumps remain angular at close range and repeated spacing can show on straights.

FALKE-01, Chromium 141 SwiftShader, 844 × 390 CSS at DPR 2. Three warmed 60 s trials per arm in AB/BA/AB order, forced levels 7 and 8 respectively at 1097 × 507. Median run results:

| Version | RAF FPS | p50 / p95 / p99 ms | Prepare p50 / p95 ms | Peak calls / triangles / textures | Intervals |
|---|---:|---|---|---|---|
| 0.12.54 | 10.99 | 83.4 / 116.8 / 133.4 | 0.4 / 3.1 | 16 / 34,287 / 8 | 666, 650, 660 |
| 0.12.55 | 10.94 | 83.4 / 116.7 / 133.4 | 0.5 / 3.7 | 17 / 36,303 / 8 | 660, 657, 650 |

Auto in BA/AB order measured 45.74 and 34.96 FPS before, 45.11 and 34.78 after. Corresponding p95 intervals were 33.4 and 50.1 ms before, 33.4 and 50.0 ms after. Neither software run pair reached the new tier naturally. The forced comparison measures extra work, not handset GPU headroom. Test the real device with Benchmark and Copy JSON, checking level 8 transitions and sustained cadence. The terrain suite checks 10,888 additional shoulder points against the collision floor. The resolution suite exercises promotion, demotion and retry at 30, 50 and 60 Hz.

## Verge habitats and timing controls · 0.12.56

Level 8 uses clustered broad and narrow plants with bare breaks. Bank, elevation and grade approximate drainage for established vegetation. Rain affects lighting. Each clump uses six triangles instead of seven, bringing the ring from 2,016 to 1,728 triangles. The placement and fade still use the existing shoulder triangles and distance limits. The inner verge at some bends can still look overly regular.

FALKE-01, Chromium 141 SwiftShader, 844 × 390 CSS, DPR 2, serial 60 s runs. Forced level 8 at 1097 × 507, three trials per arm in BA/AB/BA order. Median run p50/p95/p99 intervals were 100/166.6/200 ms on 0.12.55 and 100/150/200 ms on the candidate. Peak calls stayed at 17 and triangles fell from 36,303 to 36,015. Preparation p95 rose from 4.2 to 4.6 ms. Lower-tier appearance and simulation were outside the change.

The initial four Auto pairs all ran slower on the candidate, despite staying below level 8. To check reproducibility, run the same instrumented bundle and URL under two output labels in AB/BA order, with no other benchmark running. Across four identical-build controls the RAF rates were 34.95, 37.22, 28.89 and 33.26 FPS. Both within-pair p95 differences were zero, although p95 moved from 50 to 66.7 ms between pairs. Host load varied. For this setup, investigate a median paired loss around 14% or a repeated one-frame p95 increase (about 16.7 ms including rounding). Smaller consistent changes still merit scrutiny. Two control pairs cannot establish a statistical noise bound or a universal acceptance threshold.

A further BA/AB comparison counted mesh creation and row fills in each build. Auto rates were 43.42/49.00 and 50.29/51.45 FPS in run order. All four had 33.4 ms p95 and zero mesh calls. Forcing level 8 produced 604 candidate and 606 baseline calls, p95 133.3 and 133.4 ms, and identical simulation endpoints. This rules out direct grass generation in the instrumented Auto runs. The earlier variance remains unexplained. No hardware performance improvement is inferred.

### 0.12.57 · Falkengrat ridge material

The distant mountain strip now uses similar horizontal and vertical texel spacing on the upper ranges. Forked gullies and cross-cut beds are baked at construction into the existing 256 × 128 texture. The foreground road and collision surfaces are unchanged. Check Chase at tick 3900 and Hood at 6900 in FALKE-01 for long vertical streaks. The nearest foothills still show some repeating bands.

Chromium SwiftShader, 844 × 390 CSS, DPR 2, serial 60 s trials against 0.12.56. Three fixed level 8 pairs (1097 × 507, baseline first, candidate first, baseline first) gave median run p50/p95/p99 of 83.4/116.7/133.4 ms before and 83.4/116.7/150 ms after. Peak draws, triangles and textures stayed at 17, 36,015 and 8. One pair worsened at p95. Auto in opposite orders yielded 42.51 vs 46.12 and 48.42 vs 48.59 RAF FPS (baseline vs candidate), p95 within 0.1 ms. All ten endpoints matched. Isolated candidate intervals reached 300 ms fixed and 183 ms Auto. No consistent slowdown or speedup established. Phone performance at level 8 is unverified.

### 0.12.58 · Engine sound

Run node motorAudio.mjs and DRY=1 node motorAudio.mjs for 48 kHz Chromium renders of an actual launch, upshift, lift and braked downshift, plus isolated cut and stall probes. At 4,000 RPM in third at 18 m/s the 133.3 Hz firing component measured 0.0712 under power and 0.0428 on overrun at opposite shaft torque (±360 Nm). A spoken note reduced the component to 39.3% of its normal amplitude. Peak including speech was 0.445 against full scale 1. The wet trace measured 0.080 RMS under acceleration outside versus 0.051 in Driver. The turbo is an acoustic estimate only. These are signal measurements without a listening panel or handset playback test.

Local FALKE-01 comparison with the mixer explicitly activated in both developer builds, Chromium SwiftShader at 844 × 390 CSS and DPR 2. Three serial alternating 60 s level 8 pairs had median run p50/p95/p99 of 83.4/133.3/150 ms before and 83.4/133.3/150.1 after. One pair worsened at p95 and one improved. Two Auto pairs at 49.85 vs 48.36 and 48.27 vs 51.62 RAF FPS held p95 at 33.4 ms throughout. No consistent frame pacing change established.

### 0.12.59 · Gravel shear and wet grip

The rolling gravel noise band now responds to estimated dissipative work at each loaded contact. Film dampens the contribution. The sound represents all four tyres and does not diagnose front lock. No force equations changed.

Falkengrat, ABS off, 120 Hz input, 120/240/480 Hz chassis. For matched pairs, reset at 60 m (asphalt) or 710 m (gravel) at 16 m/s, coast 0.6 s and enable wetness only at entry. At 120 Hz, entry speeds were 12.56 and 12.29 m/s. Braking fully to below 0.3 m/s took 7.52 vs 10.39 m on dry vs wet asphalt and 9.65 vs 11.36 m on gravel. Across rates the largest stop distance spread was under 0.06 m. A 0.4 s steering pulse at 72% with 55% brake for the first 0.3 s reduced peak absolute yaw response on wet gravel to 0.11 rad/s from 0.41 dry for positive steering. These synthetic coefficient checks are local to the two sections.

Run node spray.mjs for the separate 0.45 s gravel turn. Releasing the brake progressively after 0.15 s reduced mean absolute front longitudinal slip over the last 0.15 s from 0.997 to 0.136 in the wet. RMS difference from disabling the shear layer over 0.35–0.45 s fell from 0.0117 to 0.0058. A local 15 Hz mixer update check preserved this ordering. Human audibility remains unverified.

FALKE-01 with sound enabled in Chromium SwiftShader at 844 × 390 CSS, DPR 2. Three alternating fixed level 8 pairs vs 0.12.58 gave median run intervals of 83.4/116.8/133.4 vs 83.4/133.3/150 ms (p50/p95/p99). Two pairs held p95 and one worsened. Median run throughput fell 10.94 to 10.79 RAF FPS. Auto yielded 39.24 vs 49.29 and 43.46 vs 46.44 RAF FPS in opposite orders. No handset performance inference.

### 0.12.60 · Falkengrat woodland

Three overlapping broadleaf crowns use staggered rings and shaded undersides. Each tree still uses 69 triangles and 249 scenery samples. The trunk, roadside clearances at ground level, other stage generators and physics are unchanged. The nearest canopy can still look angular from below.

FALKE-01, Chromium SwiftShader, 844 × 390 CSS, DPR 2. Three paired 60 s fixed level 8 replays at 1097 × 507 against 0.12.59 gave p95 frame intervals of 166.7 → 150.1, 133.4 → 150.0 and 133.3 → 116.8 ms. Peak work stayed at 17 draws, 36,015 triangles and eight textures. Auto reached only level 1 on this host. Both Auto pairs retained 16.7/33.4/50 ms p50/p95/p99 with 16 draws and 32,087 triangles. Average RAF cadence fell from 49.55 to 47.06 and 50.50 to 49.00 FPS. One peak rose from 83.4 to 200 ms. Those small consistent throughput losses warrant monitoring despite the larger identical-build variance. No device or speed gain is established.

### 0.12.61 · Short-course mountain ranges

Kesselpass, Saarijärvi and Sierra Roja now have two continuous ridge belts with baked slope lighting and a 256 × 128 relief texture (~171 KiB including mipmaps). Each skyline uses one draw and 800 triangles, down from 3,200 on Sierra and unchanged on the others. Camera-relative scenery only. Falkengrat retains its own geometry.

Chromium SwiftShader at 844 × 390 CSS, DPR 2. Each trial combined 20 seconds per short course following a four-second warmup per course. Start at 601 m and 14 m/s with policy(2.8,6), 120 Hz physics and camera changes every 800 ticks through tick 2880. In three serial AB/BA/AB pairs at 1097 × 507, median trial p50/p95/p99 intervals were 116.6/150.1/200 ms before and 83.3/116.7/183.3 ms after. Peak calls stayed at 21 and peak triangles fell from 46,172 to 43,772. Separate Auto pairs averaged 46.88 → 49.15 and 45.88 → 52.79 RAF FPS across stages. Kesselpass alone showed a p95 increase from 33.4 to 50 ms once, then 33.4 to 33.3 ms. No measured GPU time or hardware generalization. These tests exclude startup and render different numbers of frames along identical routes.

A previous 200 ms Auto interval on Falkengrat followed Chase tick 157 at level 0. Six instrumented starts through 3.5 s peaked at 66.7–116.7 ms, with at most 8.2 ms in terrain streaming. No consistent causal link to the active terrain strip or a resize. The original stall remains unexplained. No scheduling change.

### 0.12.62 · Sierra and Kesselpass outcrop mapping

At 608 and 614 m, pan Driver toward the guarded cut. The old mapping collapsed on horizontal caps and on walls parallel to its projection. The new mapping chooses the largest projected triangle area and shades the existing vertices by elevation and position. It retains at least 1/√3 of face area in projected metres. Hard corners can still show a change of grain direction. Forward driving differences are subtle. A separate joint-pattern treatment was rejected after two fixed-quality p95 increases of about 33 ms.

Local Chromium SwiftShader, touch 844×390, DPR 2. Start each course at 601 m and 14 m/s, warm for 4 s, measure 30 s per course at 120 physics ticks/s, cycling Chase, Driver and Hood. Three serial paired trials per mode against 0.12.61. These targeted outcrop runs are separate from FALKE-01.

| Mode | Baseline → candidate RAF FPS by pair | p95 interval ms by pair | p99 interval ms by pair |
|---|---|---|---|
| Fixed 8, 1097×507 | 11.84→12.60, 12.09→12.04, 12.26→11.61 | 133→117, 117→117, 117→133 | 167→150, 150→150, 150→217 |
| Auto | 52.19→45.80, 53.56→52.47, 49.55→48.14 | 33→33 throughout | 50→67, 34→50, 50→50 |

Fixed peaked at 21 draws, about 41.2k triangles and 8 textures. Auto peaked at 20 draws, about 39.4k triangles and 6 textures. The geometry, shader and texture budgets are unchanged. All three Auto rates declined, with a median paired loss around 2.8%. Monitor the two slower Auto tails on hardware. These trials do not establish performance parity or handset FPS.

### 0.12.63 · Broken outcrop profiles

Compare Sierra Roja and Kesselpass from the Driver side windows at 608 and 614 m and on the approach in Chase and Hood. The upper three courses taper with a shared local dip and uneven erosion. This breaks up the repeated cap, especially on Kesselpass. Sierra still has angular fins. Each decorative outcrop retains its buried course and 28 faces behind the rail. Terrain and obstacle physics are unchanged.

Local vertical probes against the rendered bank triangles found at least one buried vertex in each of 89 Kesselpass cases and 291 Sierra cases (97 placements at three sampled yaw offsets). The regression checks course order, original root dimensions and width bounds across both banks.

Same 60 s combined targeted replay and SwiftShader setup as 0.12.62. Three pairs per mode with alternating order. Fixed level 8 peaked at 21 draws, about 41.2k triangles and 8 textures. Auto peaked at 20 draws, about 39.4k triangles and 6 textures. No extra passes.

| Mode | 0.12.62 → 0.12.63 RAF FPS by pair | p95 interval ms by pair | p99 interval ms by pair |
|---|---|---|---|
| Fixed | 12.01→12.75, 11.98→12.90, 11.77→12.09 | 117→117, 133→117, 133→117 | 167→150, 150→150, 167→150 |
| Auto | 54.22→52.51, 53.42→51.41, 53.26→53.94 | 33→33 throughout | 33→50, 50→50, 50→33 |

Auto lost about 3.2% at the median of paired percentage changes. The p99 direction varied. This is a visual change within the existing work budget. Hardware performance remains unverified.

## 0.13.0 · Instruments and route signs

Speed, gear and rev lights use one shared instrument texture. Driver adds a 128 px navigator refreshed every two metres. One indexed roadside batch samples a 1024 × 512 atlas. The window extends 40 m behind and 160 m ahead. Signs are non-blocking course furniture, and don't change shoulder collisions. All surveyed turns have a board 24–55 m before entry. The board gives a fixed grade, with no dynamic braking advice. The spoken co-driver still uses speed and distance. An A-pillar or a bend can obscure a sign at close range. The stage clock and splits remain internal until the finish.

Three alternating pairs against 0.12.63 in software Chromium at 844 × 390 CSS pixels, DPR 2. Each trial combines 30 s each of Kesselpass and Falkengrat from 25 m after 4 s warm-up per section, switching among Chase, Driver and Hood. Same fixed tick inputs, 4080 ticks per section. Timing covers the rendered scene, excluding the old DOM instruments. This local stress test differs from FALKE-01.

| Mode | RAF FPS by pair | p95 interval ms by pair | p99 interval ms by pair |
|---|---|---|---|
| Fixed 8 | 10.53→10.45, 10.07→10.42, 10.32→9.91 | 133→133, 150→133, 133→150 | 183→183, 200→183, 167→217 |
| Auto | 48.92→45.17, 46.48→48.25, 43.28→45.31 | 33 throughout | 50→50, 67→50, 67→67 |

Fixed peak draws rose from 19 to 21, textures from 8 to 10. Auto peak draws rose from 17 to 19, textures from 6 to 8. Frame tails varied, especially the third fixed run. No consistent speed gain or loss was established. Real phone performance and physical controller play remain unverified for this build.

## 0.13.1 · Advance board contrast

One board per surveyed bend, 24–59 m before entry. Taller panels separate the light arrow field from a dark grade field. The atlas dimensions and mesh counts are unchanged. Wet and dry 832 × 384 approaches at minimum Auto (399 × 184), without audio, covered all three cameras at Falkengrat 485, 590 and 752 m. At roughly 80 km/h, 75 m gives about 3.4 seconds to entry. The hairpin colour is easier to identify than its letters at 90 m. Passing boards may cross a pillar.

Wet Falkengrat from 365 m, 4 s warmup then 30 s rotating through all three cameras, baseline/candidate/candidate/baseline in software Chromium. Auto RAF averages 42.7/47.2/47.1/49.7, p95 33.4 ms throughout and p99 66.7/50/50/50 ms. Fixed level 8 averages 11.0/11.1/11.1/10.5, p95 133–134 ms and p99 150/150/150/200 ms. Peaks unchanged at 20 draws and 9 textures Auto, 21 and 11 fixed. No inferred handset speedup.

## 0.13.2 · Menu calibration

The parked car uses the running stage scene and ordinary renderer. The menu first measures unloaded callback cadence for 32 frames. It then accepts 0.30 s windows of sustained load, stepping down after two slow windows and probing upwards after three stable windows (five near the top). Driving retains its slower promotion policy. Reduced motion freezes the orbit but still renders to measure cost. Benchmark mode bypasses the preview and its local hint.

Synthetic 60 Hz coarse pointer, DPR 2, starts at level 2 and first reaches 8 after 7.7 s of sampling. Sustained 30 Hz work against a 60 Hz target reaches level 0 in 1.4 s. Independently measured 30/50 Hz callback ceilings remain supported. See resolution.test.js and cadence.mjs for handoff, cache and slowdown tests.

Local software Chromium, 832 × 384 touch, wet Falkengrat, 5 s menu then throttle to 6 m, baseline/preview/preview/baseline, each fresh page plus repeat. Ready observed at 2.13–3.25 s fresh and 1.77–2.14 s repeat before, 1.76–2.33 s and 1.60–1.64 s with preview. The old static menu had 17 ms p95 and 17–33 ms p99 callbacks. Rendering continuously costs more, 33–50 ms p95 and 67–83 ms p99. Start retained the measured 399 × 184 instead of 599 × 276. Synchronous Start took 10–16 ms versus 11–55 ms, maximum post-start intervals 100–200 versus 100–233 ms. Rounded JS heap readings were 131 MB in both. Small sample, no GPU timing, battery, long-run or handset conclusion. Timings precede a resize-only framing fix.

## 0.14.0 · Rally menu

Play uses the same live scene on the car, stage and setup screens. Switching routes or weather loads the selected stage shell. Setup and settings reuse the production controls. The one AWD car is 1,120 kg with five forward ratios. Quick start is available on the title screen.

The controller replay navigates with a simulated Junglecat, including stick focus and returning from Setup. The offline workflow checks keyboard Enter through the full sequence and an updated shell, then changes stages without network access. The gallery exercises touch and mouse navigation, bounds and hit-testing at 320 × 568, 390 × 844, 844 × 390 and 1280 × 720, with a separate 568 × 320 vertical swipe from a stage button. Physical phone and controller validation remains outstanding.

## Five-car garage · 0.15.0

The catalogue loads one vehicle per document. The in-stage Cam action, controller button and right-stick Driver look remain. The settings menu has no camera configuration. The reduced-motion system preference still stops orbiting. The parked preview uses terrain-supported suspension geometry without ticking the race.

| Car | Class | kg | Wheelbase m | Peak Nm | Test ID |
|---|---|---:|---:|---:|---|
| Rally AWD | Box hatch | 1120 | 2.550 | 335 | awd |
| Mistral 16 | Mid-engine compact | 1020 | 2.445 | 293 | compact |
| Vector GT | Fastback | 1220 | 2.225 | 401 | coupe |
| Boreal RS | Two-door saloon | 1250 | 2.635 | 382 | sedan |
| Apex XR | Competition sedan | 1270 | 2.595 | 390 | cross |

These original models share cockpit hardware, tyre radius and track. Individual rear axle positions match the fitted wheel openings, steering geometry and chassis lengths. Each uses a synthetic mass distribution, inertia estimate, torque curve, transmission, centre and axle differential tune, tyre response and spring/damper calibration. A compact rearward mass bias represents engine location. Collision shapes approximate the bodies. Best times are separate by car. The original keys remain specific to Rally AWD. Benchmark uses that model irrespective of garage preference.

Run `node fleet.mjs` after building for all five offline selections, three moving views, pause, quit and reload. For the extended physical check use `CAR=compact npm run routes` and `CAR=compact node --test vehicle.test.js hatch.test.js tail.test.js`, repeating with the other test IDs. An early sedan calibration bottomed out three times in Finland. Revised damping and spring support cleared those landings. The final four additional models each finished all five scripted conditions without impacts or escape attempts. The driver limits speed, so these times do not measure competitive pace. Software browser captures cannot qualify phone thermals or physical controller feel.

## Front bodywork · 0.15.1

Six inspection angles per car and 832 × 384 offline stage runs informed the new nose shoulder, cooling apertures and flare finish. The first loft intersected the Driver sightline on three models. The final blend begins ahead of the scoop and keeps the current mounts. Test all five with `for c in awd compact coupe sedan cross; do CAR=$c node --test vehicle.test.js hatch.test.js || exit 1; done`. Check the low central bonnet, tyre envelope through steering and jounce, damaged bumper, glazing and forward rays. The outer splitter on the short coupe is narrower to stay inside the front clip width budget.

FALKE-01, unchanged Rally AWD. Local Chromium SwiftShader at 844 × 390 CSS and DPR 2, warm-up then 60 seconds per trial. Three runs per arm, baseline Auto then fixed, candidate fixed then Auto. Median of trial summaries below. GPU timings unavailable.

| Build | Mode | RAF FPS | p50 / p95 / p99 interval, ms | Peak draws / triangles |
|---|---|---:|---|---|
| 0.15.0 | Fixed 607 × 280 | 21.5 | 49.9 / 83.3 / 116.6 | 19 / 34,503 |
| 0.15.1 | Fixed 607 × 280 | 20.7 | 50 / 83.3 / 100 | 19 / 34,563 |
| 0.15.0 | Auto | 42.9 | 16.7 / 33.4 / 66.6 | 19 / 33,929 |
| 0.15.1 | Auto | 35.4 | 33.2 / 50 / 66.7 | 19 / 33,989 |

The earlier Auto runs were faster. Two immediate unmodified 0.15.0 controls then returned 37.2 and 36.1 FPS with p95 50 ms and p99 66.7 and 83.2 ms. The host also slowed on the unchanged build. A small regression remains possible. Peak work rose 60 triangles with no additional draws or textures. All runs reached the same tick 7200 endpoint. The largest fixed spikes were at different ticks (2199, 853, 1015 before and 903, 1873, 2891 after). The 567 ms baseline gap followed about 5 ms of measured physics, preparation and submission. Neither a recurring mesh stall nor a hardware speed gain is established. Actual handset performance needs separate testing.

### 0.15.2 · Body profiles and reflected light

The outer return now rolls down outside the steering envelope. The inner tub stays tall for full compression. Tires, suspension and chassis dimensions are unchanged. The side-profile gap is the vertical distance from the tire crown to the visible lip, using level-road corner loads and static spring equilibrium. The minimum is a separate sampled shell-to-wheel clearance through travel, steering and panel deformation. All dimensions below are millimetres, front / rear.

| Car | Nominal lip gap | Minimum sampled |
|---|---:|---:|
| Rally AWD | 66.6 / 68.8 | 19.0 / 19.0 |
| Mistral 16 | 69.7 / 40.9 | 11.1 / 19.4 |
| Vector GT | 72.6 / 84.5 | 13.6 / 19.6 |
| Boreal RS | 59.1 / 70.2 | 12.5 / 19.7 |
| Apex XR | 71.9 / 84.9 | 13.6 / 19.7 |

Run `for c in awd compact coupe sedan cross; do CAR=$c node --test vehicle.test.js windshield.test.js hatch.test.js tail.test.js; done`. This samples nine front rack positions, five travel positions and three damage states. Intermediate poses and arbitrary crash deformations remain unproven.

A 32 × 32 six-face mipmapped reflection probe (about 32 KiB RGBA8 including mips) samples stage sky, ground and ridge geometry once during scene construction. It omits nearby moving objects. Paint uses an angle-dependent clear coat with roughness responding to rain and deposited dirt. The tire and floor contact shade still uses the existing batch.

Three warmed alternating FALKE-01 runs per build and mode in software Chromium, 844 × 390 CSS. Medians of trial statistics follow. These are callback intervals. Hardware GPU timing and handset thermals remain unverified.

| Build | Mode | RAF FPS | Frame median / p95 / p99 ms | Peak draws / triangles |
|---|---|---:|---:|---:|
| 0.15.1 | Fixed 607 × 280 | 20.3 | 33.4 / 100 / 166.7 | 19 / 34,563 |
| 0.15.2 | Fixed 607 × 280 | 21.4 | 49.9 / 83.3 / 116.6 | 19 / 34,725 |
| 0.15.1 | Auto | 44.3 | 16.7 / 33.4 / 50.1 | 19 / 33,989 |
| 0.15.2 | Auto | 44.1 | 16.7 / 33.4 / 50.1 | 19 / 34,151 |

Fixed cadence varied considerably. The median frame interval worsened in one fixed pair. The worst individual Auto interval rose from 133.4 to 166.6 ms. No speed gain is claimed. All twelve runs reached the same replay endpoint. Inspect the rotating menu car and Chase, Driver and Hood views for each selection. The front wheel housings still impose a common raised shoulder.

## 0.16.1 · Falkengrat canopy lighting

On the highest Auto tier and Detail, sunlight follows a projected approximation of each roadside crown. The road and banks use existing vertex colors. Three samples across the car modulate a single body tint. This trades detailed moving shadows for a small CPU budget. It does not cast a new shadow from the car or model individual branches. Existing instruments are separate. There is no depth target, shadow shader, additional draw or physics change. Color changes fade over about half a second. Cached samples belong to the terrain strip and expire with it.

Qualification used local software Chromium and FALKE-01 with the v0.16.0 control. Three warmed 60-second runs per arm alternated order. The development harness pinned level 8, 1097 × 507, then ran ordinary Auto separately. Median trial p95/p99 intervals in milliseconds were 150/183.4 versus 133.5/166.7 at fixed quality, and 33.4/50 versus 33.4/50.1 on Auto. Auto stayed below the new effect. Its median throughput changed from 44.46 to 42.71 RAF FPS and its worst interval from 183.3 to 150 ms. These variable host results do not establish a speedup or phone performance. Fixed comparisons preceded the final nearest-first strip scheduling change. A separate 24-switch level 7/8 replay after that change measured 150.1 ms p99 versus 166.6 ms control. The largest measured canopy preparation cost was 4.8 ms. Four level-2 captures matched the control byte for byte.

For an isolated comparison, run the developer profile with the fixed override in profile.mjs set to steps[8] and the corresponding width, height and tier expectations set to 1097, 507 and level 8 (198 m, 1.35, 1.3). Keep the normal fixed profile at level 2 for regression checks. The wet visual fixture uses the same tick schedule with the weather input forced wet and is excluded from the public benchmark. Run node --test canopyLight.test.js to check projection and exact byte restoration.
