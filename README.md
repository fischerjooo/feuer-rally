# Feuer Rally · 0.17.12

[Drive now](https://fischerjooo.github.io/feuer-rally/) · [Download the standalone build](https://github.com/fischerjooo/feuer-rally/releases/tag/v0.17.12) · [Validation](QUALITY.md)

During hard slides the chassis now samples changing tyre loads twice per 120 Hz driver tick when a loaded on-course tyre slides sideways faster than 2 m/s. During handbrake disconnect or re-engagement under that load, it samples four times. This costs extra CPU during slides and keeps the same tyre coefficients, steering response curve and race clock. Run `node --test handDrive.test.js` to check the wet countersteer trace against a 480 Hz reference.

Overturned or high-centred cars return to a supported road position after three seconds. Sustained drive against an obstruction also starts recovery. Release the pedal or reverse to cancel a blocked drive attempt. Recovery costs five seconds and keeps damage. The surveyed world edge still returns the car immediately. Falkengrat has shallower drainage channels to reduce chassis grounding.

Touch steering now releases even when the finger lifts outside the button or the browser loses pointer capture. Run `node touch.mjs` after building to check simultaneous steering and throttle, interruptions and steering return. For the WebKit event simulation, install Playwright WebKit and run `WEBKIT=1 node touch.mjs`.

Falkengrat trees now have varied branch spacing and shared vertex lighting. See the [forest replay comparison](FOREST.md).

Apex XR gains new four-door glazing, shoulder panels, cooling ducts and a swept, two-stage rear wing. See the [Apex body study](APEX-XR.md).

Boreal RS gains a reprofiled two-door cabin, a wider rear quarter window and a swept deck wing. See the [saloon study](BOREAL-RS.md).

Mistral 16 gains a reshaped engine cover, recessed upper and lower air feeds and a roof-edge wing. See the [mid-engine hatch study](MISTRAL-16.md).

Vector GT now has a taller cabin, recessed quarter intakes, folded splitter and a reworked twin-plane wing. See the [rally coupe study](VECTOR-GT.md).

Rally AWD has a shorter roof, raked hatch, refitted spoiler and vented front bumper. Wheel positions, suspension, handling and records stay unchanged. See the [bodywork study](RALLY-AWD.md).

Lower mountain slopes now show broken forest belts and valley grassland. These are baked landscape details outside the driving surface. They introduce no new obstacles.

The five cars now have individually shaped rear wings and mounting hardware. Vector GT uses a twin-plane assembly with dark deck feet, and Apex XR uses open bracing. Vehicle dynamics and stage records are unchanged.

Car, stage and weather previews now switch in place. You can keep browsing while the previous scene stays visible. Press Start during preparation to launch the selected pairing when ready. Changing the selection cancels that start.

Each car now has its own body sections defining the bonnet, beltline and shoulders. The wheel openings and inner liners fit below them. The suspension, tyre travel, camera mounts and handling are unchanged.

At the highest Auto tier, Saarijärvi and Kesselpass use the stage sun direction and conifer crown heights to shade road, verges and vehicle paint together. The soft shadows use existing terrain vertices and three samples along the car. Fine branches and individual reflections are outside this approximation.

In Driver view, the roll cage follows each windscreen pillar and continues to the floor. The inner doors now have fitted panels, latches and pull straps or armrests. Looking sideways keeps the roof and rear of the cabin visible.

Driver view now uses a different dashboard and gauge hood for each car, from the exposed cross tube of Mistral to the wraparound pad of Boreal. The digital speed and gear display keeps its original mount position. Its support now clears the left edge of the navigation screen.

Each car now has its own radiator opening and chin profile. Mistral and Vector use side cooling ducts, Boreal keeps its round auxiliary lamps, and Apex has lower bonnet vents. Wheel travel, camera mounts and handling are unchanged.

Kesselpass and Saarijärvi now share daylight smoothly across exposed hillside triangles, including at terrain chunk boundaries. The lighting correction is baked into the existing vertex colors during stage construction.
Kesselpass now keeps nearby switchbacks visible across the ravine. Folded chevrons share the terrain batch that supports them. The graded fill beyond the 15 m bank is scenery only. Wheel support and off-road recovery are unchanged.

The five bodies now have fitted rear lamp clusters, revised front arches and distinct bonnet pressings. The two saloons and the coupé use shaped rear decks. Mistral has a recessed side intake.

The four stages share atmospheric lighting across road edges, distant slopes and trees. Sunlit ridge faces and shaded gullies are baked into the existing terrain meshes. Projected canopy shade remains specific to Falkengrat at the highest detail level.

An experimental rally time trial built with Rapier 3D WebAssembly and Three.js. Start with **Falkengrat**, a 5.44 km Austrian mountain stage. Switch between dry and wet conditions there, or race Kesselpass, Saarijärvi and Sierra Roja. Every stage uses the same rigid-body engine. Times start fresh with this physics generation.
Read speed in km/h and the amber gear on the rear panel in Chase, the dash in Driver or the bonnet pod in Hood. The small Driver navigator shows the next stretch of road and stage progress. Roadside arrows mark upcoming bends. HP means hairpin, 2 is tight and 5 is fast. Listen for the co-driver as you approach. Check splits and total time at the finish.


The engine synthesizes four firing pulses per two revolutions. Listen for the drop in intake sound on lift-off, the brief torque cut on shifts and softer exhaust in Driver view. The turbo hiss estimates stored airflow from engine speed and load. Press M to mute.

On wet Falkengrat, listen for spray as your tyres cross water-filled ruts. The sound follows tyre contact and water resistance, even under braking. Listen for a brighter scrub as loaded tyres slide sideways on wet ground. On gravel, a deeper scrape follows tyre slip under braking, wheelspin and cornering. It fades as grip returns.

## Choose a run

**Play** opens one rally screen with all five cars and four stages. Pick either to change the live preview. **Start stage** uses both highlighted choices. **Setup** is optional. Use left and right to choose a column, up and down to browse, and Back to return. **Quick start** launches the current course immediately. **Settings** controls sound. The orbit respects device reduced motion. Change view while driving with Cam, C or the controller camera button.

Choose a different model to load its preview. The highlighted car has its own best times by stage and conditions. Rally AWD retains your existing records. FALKE-01 always uses Rally AWD. The five designs use illustrative engineering parameters and original liveries.

| Car | Body | Wheelbase | Mass |
|---|---|---:|---:|
| Rally AWD | Upright five-door hatch | 2.550 m | 1,120 kg |
| Vector GT | Short-wheelbase coupe | 2.225 m | 1,220 kg |
| Boreal RS | Two-door saloon | 2.635 m | 1,250 kg |
| Apex XR | Four-door sedan | 2.595 m | 1,270 kg |
| Mistral 16 | Mid-engine compact | 2.445 m | 1,020 kg |


Use the D-pad or left stick to move, A to confirm and B to go back. Start launches directly. Keyboard controls are arrows, Enter and Escape. You can also tap each choice. To leave an unfinished run, pause, choose Main menu and confirm Quit stage. No incomplete time is recorded.

## Test your device

Choose **Benchmark** on the main menu. Keep the game in the foreground and hold the same orientation for four seconds of warm-up and a one-minute automatic drive. Choose fullscreen during warm-up if desired. No steering is needed. Exit or press B on a controller to return. The run cannot save a race time.

Share a screenshot of the result or choose **Copy JSON** for the detailed local report. Nothing is uploaded automatically. Include the build, replay ID and viewport when comparing runs. The orange line shows peak frame intervals per half second against the 16.7 ms reference. Cyan shows Auto scale. FPS measures browser animation callbacks, not display presentation. See [measurement limits](QUALITY.md#player-benchmark).

Dust and mud build up on the body from gravel contact and wheel slip. Wet asphalt gradually rinses it off. Restarting cleans the car. Recovery keeps the dirt.

In wet Falkengrat races, Driver view has an automatic windshield wiper. It pauses longer at low speed. Enable reduced motion on your device before loading to keep the glass clear.

![Falkengrat Chase](gallery/chase.jpg)

| Driver | Hood |
| --- | --- |
| ![Driver](gallery/driver.jpg) | ![Hood](gallery/hood.jpg) |

## Drive

| Action | Keyboard | Controller |
| --- | --- | --- |
| Drive and steer | WASD or arrows | RT, LT and left stick |
| Look around in Driver view | — | Right stick, release to centre |
| Handbrake | Space | B / Circle |
| Manual down / up | Q / E | LB / RB |
| Camera | C | Y / Triangle |
| Pause | Esc | Start |
| Recovery menu | R | X / Square |
| Fullscreen if available | F | On-screen button |

Before starting, select **Brakes** to cycle the front and rear torque split. Stock is 74.6% front. Try 70% for more rotation under braking or 78% for more stability at the risk of front lock. Your selection stays on this device and locks for the run. All three setups share the same stage and weather best.

Before starting, cycle **Rear diff** from Stock to Loose or Tight. Loose helps the car turn on lift-off but allows more wheelspin on uneven grip. Tight resists rotation. The setting persists locally, locks at launch and shares the stage and weather best.

Pull the handbrake to disconnect rear drive while keeping power at the front. Rear drive returns progressively over 150 ms after release. Tire grip and weight transfer determine when the rear wheels lock.

Hold the brake after stopping to reverse. Release the handbrake first. Recovery costs five seconds. Select manual gears or ABS before a run. A brief amber message explains a blocked paddle request. Overrev risk means slow down before retrying. Use the D-pad or stick to move through menus, A to confirm and B to go back. Press a controller button with the page focused to expose the device to the browser. Camera and pause buttons return with the touch pedals on disconnect.

On Android Chrome open the play link, then choose **Install app** or **Add to Home screen**. Allow one successful online load before playing offline. Choose **Update now** (U on keyboard or D-pad Up while driving) to reload immediately, even during a run. An unfinished time is discarded. Completed records, settings and stage selection stay intact. For a single-file download, open Feuer-Rally.html in a WebAssembly and WebGL 2 capable browser. Installation and automatic updates require the hosted game.

## Build

Use Node 22. Run `npm ci`, `npx playwright install --with-deps chromium --only-shell`, then `npm run verify`. For development, `npm run build` creates the standalone file and the Pages directory. Serve `site/` from localhost, for example with `python3 -m http.server 8080 -d site`. Commit source, tests and reviewed gallery stills. CI packages the generated HTML and site archive from the tested revision.

The menu previews your car on the selected stage. Auto measures that scene while you choose a stage. Start whenever you like. The same quality carries into the race and adapts as you drive. One local quality hint expires after seven days and applies only to matching screen and device settings. Benchmark starts independently.

The physics coefficients are approximations. Graphics adjust automatically toward 60 FPS. The game lowers scene resolution, distant vegetation detail and particle emission under sustained load, then raises them when performance recovers. After sustained stable frame pacing on high-density screens, Auto can try 1.30× scale and 198 m of roadside detail within a 950,000-pixel cap. In driving, if pacing stays stable for another eight seconds after cooldown, level 8 fills out the nearest verge with grass and low scrub at the same resolution. It backs off under load. Touch controls stay at screen resolution. Run `npm run benchmark` for the [rendering comparison](QUALITY.md#01234--automatic-graphics). Large startup allocations and slow software graphics can cause frame stalls. Real Android, Razer hardware and sustained 60 FPS remain unverified. Records are local and unranked.

### Open verges

Open stretches let you drive across the shoulder and onto the surveyed banks. Guardrails protect exposed bends, drops and bridge approaches. The distant hills are scenery. Beyond 13 m from the route centre or after a fall more than 9 m below road height, the car returns to the last safe road position with a five-second penalty. A settled rollover, unsupported wheels on a stranded chassis or a blocked drive attempt triggers recovery after three seconds. Release the drive input or change direction to cancel a blocked attempt. Pause → Recover remains available. Finish within the road or shoulder.
