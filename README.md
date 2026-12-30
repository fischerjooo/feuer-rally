# Feuer Rally

A single-stage browser rally prototype. Download **Feuer-Rally.html** and open it in Chrome with WebGL 2 enabled. All graphics and synthesized engine and tyre effects run locally. No server, accounts or streamed assets required. Landscape recommended on phones.

## Kesselpass · 2.023 km

Clear two timed splits and the flying finish. The amber map marks the gates, red marks your position. Pace notes show the direction and metres until entry. A 5 is fast, 2 is tight and HP means hairpin. Slow before turning, especially on gravel between 405 and 1160 m. Try entering the hairpins at about 35–40 km/h. Tap the steering buttons for smaller corrections. A barrier impact adds two seconds and kills speed. Recover realigns the car at the current distance for five seconds. Best time is local to this browser and file where storage is available.

| Action | Keyboard | Touch |
|---|---|---|
| Drive and brake | W/S or ↑/↓ | Gas and Brake |
| Steer | A/D or ←/→ | Left and right |
| Handbrake | Space | Slide |
| Shift in manual | Q/E | Automatic |
| Camera | C | CAM |
| Recover | R | ↺ +5 |
| Pause or restart | Escape then menu | Ⅱ then menu |

## Development

Node 22+, npm ci, npm test, npm run build. For browser checks run npx playwright install chromium --only-shell then node replay.js on Linux. The standalone HTML is generated from index.html and app.js. CI checks the committed build against a fresh bundle.

stage.js integrates hand-authored variable curvature into a metre-spaced centreline. The independent planar chassis uses a fixed 120 Hz bicycle approximation, saturated front and rear tyre forces, load transfer, drag, gradient, banking and grip changes. Collision uses a lateral envelope along the local road segment. view.js builds the mesh and follows chassis heading and position with approximate body pitch and roll. The simulation has no reverse, detailed suspension travel, damage, clutch, or individual wheel contact model. The camera inside the car is a simplified driver view. This is a prototype for handling tests.

Rally & Chill v1.13.270 informed the low-poly palette and timed stage concept. Its source checkout had no explicit reuse license. All stage, car, scenery, interface and handling code here is newly implemented. No imported game assets, recordings, music or idle systems. Three.js is bundled with its MIT notice.
