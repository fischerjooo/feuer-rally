# Mistral 16 · mid-engine hatch study

## Reference and interpretation

The [FIA Group B listing](https://historicdb.fia.com/car/peugeot-205-turbo-16-17746) establishes the 205 Turbo 16 family and homologation 262. For the Evolution 2 body, [museum photographs in L'Argus](https://www.largus.fr/actualite-automobile/peugeot-205-turbo-16-evo-2-cest-du-brutal-10269402.html) show the broad sloped clamshell and two distinct intake regions behind the door. [Turin museum coverage](https://www.motorionline.com/peugeot-205-turbo-16-esemplare-esposto-mauto-foto/) provides a second check on the lower feed. The [GT7 1986 Evolution 2 gallery](https://gtdb.io/gt7/car/205-turbo-16-evolution-2-86/) shows how the dark roof-edge wing and pale hatch surround frame the rear glass at a distance. Only original geometry and materials are used.

## Shape and constraints

Our axle centres remain 2.445 m apart. Against the [published 2.540 m reference](https://ccdiscussion.com/t/1985-peugeot-205-turbo-16-evolution-2/46319), this is about 4% shorter. The game's shoulders and tyre envelope are also relatively broad. The roof break moved forward 115 mm (4.7% of wheelbase) and down 41 mm. With the fitted tail, the side edge of the rear glass now slopes about 50° from vertical, previously 40°. The rear aero mounts and blade were refitted together.

The upper feed has a bevel, three recessed vanes and a return into the pillar. The lower opening replaces the side skin ahead of the rear tyre. Both are visual cooling details. Engine, physical grip, tyre size and travel stay unchanged. The outer duct still looks glassy in profile and the rear haunch remains quite flat.

Run `CAR=compact node --test vehicle.test.js hatch.test.js` for the bilateral intake, glass, wing and swept-tyre probes. Use `CAR=compact npm run routes` for stage qualification. Paired timing uses an instrumented test-only vehicle override on both versions of the four-section replay. Public FALKE-01 continues to use Rally AWD.
