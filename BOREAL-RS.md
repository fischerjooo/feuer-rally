# Boreal RS · two-door saloon study

## Reference

The [1997 WRC97 gallery](https://girardo.com/car/1997-subaru-impreza-wrc97-3/) shows a single long door beneath a shallow crown, a distinct fixed quarter window and a painted sail panel flowing into a short boot. The [Safari restoration](https://girardo.com/car/1997-subaru-impreza-wrc97-4/) is useful for identifying the variant. The extra guards and Safari ride height were excluded. The [WRC 10 publisher captures](https://store.steampowered.com/app/1654720/WRC_10_Subaru_Impreza_WRC_1997/) show the prominence of the scoop and wide cooling aperture from low angles. Our original blue and gold car retains broader shoulders, more angular lamp recesses and a flatter scoop. No reference assets are included.

## Body and fit

In the body jig the screen header rises 55 mm and moves forward 43 mm. The rear roof rail moves back 41 mm and up 42 mm. The fixed glass gains a clipped corner and the B pillar meets the door shut line. The rear window now lands 80 mm farther aft. The roof span between the two headers increases from 35% to 38% of the unchanged 2.635 m wheelbase. The shoulder pressing rolls inward over the rear wheels. The new 1.484 m blade sits on slimmer swept supports. The wheels and chassis retain their physical positions.

The first shoulder revision exposed the dark liner. A transverse inset of 25 mm at the rear liner crown restores coverage without changing the tyre envelope. Bilateral rays check cover. The independent opening perturbation, full steering, damaged alignment and suspension sweep tests still apply. Run `CAR=sedan node --test vehicle.test.js hatch.test.js tail.test.js` for these checks and `CAR=sedan npm run routes` for the course simulations. The internal sedan identifier denotes the two-door Boreal. The public FALKE-01 benchmark keeps its standard Rally AWD.
