# Feuer Rally

[Play Kesselpass](https://fischerjooo.github.io/feuer-rally/) · [Play Saarijärvi](https://fischerjooo.github.io/feuer-rally/?stage=saarijarvi) · [Play Sierra Roja](https://fischerjooo.github.io/feuer-rally/?stage=sierra) · [Download the game](Feuer-Rally.html) · [Gallery](#gallery) · [Android installation](#installable-edition) · [Validation](../../actions/workflows/check.yml)

A three-stage browser rally prototype. Download **Feuer-Rally.html** and open it in Chrome with WebGL 2 enabled. All graphics and synthesized engine and tyre effects run locally. No server, accounts or streamed assets required. Landscape recommended on phones.

## Gallery

[Compare the same four corners in v0.9.1 and v0.10.0](gallery/cuttings.jpg) · Earlier on the left, revised geology, tyre tracks and cockpit on the right.

[Compare v0.7.0 and v0.8.0](gallery/woodland.jpg) · Layered rock, forest shade and gravel edges. [Boathouses on the Finnish causeway](gallery/shore.jpg) mark the approach to the right bend.

[Compare v0.6.0 and v0.7.0](gallery/terrain.jpg) · Matching turns and camera positions across all three stages. Gravel dust follows speed and lateral slip in chase view.

| Chase · opening sweep | Driver view · gravel approach |
| --- | --- |
| ![Car turning right on tarmac](gallery/chase.jpg) | ![Driver view at the third bend](gallery/driver.jpg) |
| **First hairpin · 580 m** | **Landscape touch controls · 983 m** |
| ![Left turn on gravel](gallery/switchback.jpg) | ![Second hairpin with gas, brake and steering](gallery/mobile.jpg) |
| **Saarijärvi · birch woods** | **Paved causeway · 866 m** |
| ![Gravel bend under a sunset sky](gallery/birch.jpg) | ![Hood view across the lake](gallery/causeway.jpg) |
| **Sierra Roja · hairpin approach** | **Summit ridge · hood view** |
| ![Red rock cutting](gallery/canyon.jpg) | ![Spanish ridge](gallery/ridge.jpg) |

[Sierra Roja · right 3 into left 2](gallery/switch.jpg) · Controlled 97 km/h approach at 1,105 m.

[Linked bends at 1,919 m](gallery/linked.jpg) · Driver view with a controlled 86 km/h approach.

Captured in Chromium from the game renderer with a repeatable simulated drive. [How to reproduce the run](CONTRIBUTING.md) · [Test notes](QUALITY.md)

## Choose a stage

Tap either destination. **T** and **Shift+T** select the next and previous stages. **Y / Triangle** cycles forward in the menu. While paused, select it twice to abandon the run or resume to cancel. Switching loads the other course with default camera and gearbox. Each stage keeps its own local best.

- **SS 01 · Kesselpass, Austria · 2.023 km** — brake early for the alpine hairpins. Gravel runs from 405 to 1160 m.
- **SS 02 · Saarijärvi, Finland · 2.351 km** — link fast bends over rolling gravel. The causeway turns paved at 820 m. Settle the car before the return to gravel at 990 m and the tightening right-left beyond the lake.

- **SS 03 · Sierra Roja, Spain · 2.818 km** — climb through red rock cuttings on gravel from 430 to 1,810 m. Brake before the 853 m left hairpin. Watch the linked right 3 into left 2 before the summit and the paved descent. Red and white edges trace the inside of strongly banked paved bends. Ease off the brake as the warning clears.

## Driving

Clear two timed splits and the flying finish. The amber map marks the gates, red marks your position. Pace notes show the direction and metres until entry. A 5 is fast, 2 is tight and HP means hairpin. The top arrow is your current bend. A second arrow previews the next one. LIFT means ease off the gas for that arrow. CREST and GRAVEL flag the road ahead. A red BRAKE note suggests when to slow for the bend based on speed, surface and slope. Teal EASE means release brake pressure as you approach corner speed. You control the pedals. Full Brake overrides Gas. Ease off the brake as you turn to regain steering grip. Try entering the hairpins at about 35–40 km/h. Tap the steering buttons for smaller corrections. A barrier impact adds two seconds and kills speed. Recover realigns the car at the current distance for five seconds. Best time is local to this browser and file where storage is available.

| Action | Keyboard | Touch |
|---|---|---|
| Drive and brake | W/S or ↑/↓ | Gas and Brake |
| Steer | A/D or ←/→ | Left and right |
| Handbrake | Space | Handbrake |
| Shift in manual | Q/E | Automatic |
| Camera | C | CAM |
| Recover | R | ↺ +5 |
| Pause or restart | Escape then menu | Ⅱ then menu |

## Development

Use Node 22 or later. Run `npm ci`, `npm test` and `npm run build`. For browser checks run npx playwright install chromium --only-shell then node replay.js on Linux. The standalone HTML is generated from index.html and app.js. CI checks the committed build against a fresh bundle.

stage.js integrates hand-authored variable curvature into a metre-spaced centreline. The independent planar chassis uses a fixed 120 Hz bicycle approximation, saturated front and rear tyre forces, load transfer, drag, gradient, banking and grip changes. Collision uses a lateral envelope along the local road segment. view.js builds the mesh and follows chassis heading and position with approximate body pitch and roll. Four tyre samples follow the road and ruts. Damped suspension controls body movement and effective grip. Tyres stay grounded and the simplified model omits airborne motion, reverse, damage and clutch. Road ruts and bumps approximate chassis movement. Loose sections reduce traction and shoulder boulders carry impact penalties. This is a prototype for handling tests.

With the project owner’s permission, vehicle.js adapts Rally & Chill’s procedural Club body profile, arch loft, window hard points and bevelled mirror rings from dist/celica.js. Its driver eye heights, raked steering column and wheel dimensions follow dist/cockpit.js. The chassis mounts, instruments, tail, wing and paint detailing are specific to Feuer Rally. No recordings, music, idle systems or external livery textures were imported. Three.js is bundled with its MIT notice.

## Installable edition

Pages requires a public repository on the current plan. Until enabled, use the downloadable HTML above.

The build also emits site/ for GitHub Pages. Use the GitHub Actions source for Pages. Main builds test the stage and the scoped service worker, then package only the game site. Publication runs on public main pushes or a deliberate manual main run after Pages is enabled. The original single-file edition remains independent.

Run node pwa.js to exercise the manifest, Chromium installability, a waiting update during a race, and an offline restart at /feuer-rally/. Append --play for the eight-size browser replay. From v0.5.1, tap **Update now**, press U or use D-pad Up when a downloaded update is ready. During a stage or pause the same control queues installation after the finish. Press again to cancel. Checks run on resume, reconnect and every five minutes while visible. Older versions need all game windows closed once after downloading the update. An update never forces an in-stage reload.

On Android, open the published HTTPS site in Chrome and choose Add to Home screen → Install. The downloaded single file does not provide PWA installation.

## Controller and cameras

Use the fullscreen button beside the menu version or press **F** where browser fullscreen is available. The timer also shows the build version. Driver sits behind the moving steering wheel and gauges. Hood rides above the painted bonnet. Both mounts follow the suspended car. Each launch starts in Chase.

With the game focused, release both triggers and press a face button once to wake Chrome’s controller support. Wait for the controller guide, then press Start. Touch pedals return on disconnect. Standard mappings are preferred. Fallbacks cover selected Android, 8BitDo, Xbox and Sony layouts. Raw mappings vary by device and firmware. Unrecognized devices keep touch controls.

**Android or Razer controller still showing touch pedals?** Choose the stage first. In the menu, tap **Test gamepad** and press a face button. If prompted, squeeze and release the right trigger, then the left, steer left and centre. Wait for **Connected**, tap **Done**, then start. A raw device must demonstrate both pedals and steering. Test it again after changing stages, reloading or reconnecting. The test reads local inputs only.

- **No device exposed** means the browser hasn't provided a gamepad. Open the [HTTPS game](https://fischerjooo.github.io/feuer-rally/) directly in Chrome, focus it, reconnect and press a button. Android launcher navigation alone does not establish gamepad access.
- **Keyboard / D-pad** shows driving keys delivered separately. Arrow keys steer, accelerate and brake. Space operates the handbrake.
- **Unsupported** or a stuck test step means the game can't yet confirm this layout. Touch remains available. For troubleshooting, note the controller name, mapping, axis/button counts and which numbers change on each trigger.

- Left stick steers. RT/R2 accelerates, LT/L2 brakes and B/Circle pulls the handbrake.
- A/Cross starts or resumes. Menu/Options pauses or resumes. Back/Create restarts while paused.
- X/Square toggles manual gears in the menu and recovers on track (+5 s). LB/L1 downshifts and RB/R1 upshifts in manual.
- Y/Triangle, C or CAM cycles Chase → Driver → Hood.

[Driver cockpit](gallery/cabin.jpg) · [Hood](gallery/hood.jpg) · [Driver at the crest](gallery/crest.jpg)
