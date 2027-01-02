# Vector GT · short rally coupe

## Visual references

- [Audi Tradition, Italy 1985](https://www.audi.com/en/images/detail/audi-sport-quattro-s1-e2-131039) and [Audi rally history](https://www.audi.com/en/sport/motorsport/motorsport-history/05-quattro-rallying/) show a broad, low snowplough nose below rectangular headlights. The study uses the rally E2, excluding later hillclimb aero.
- [Petersen museum E2](https://petersen.org/pages/petersen-vehicle/1985-audi-sport-quattro-s1-e2) shows a nearly level roof over the short door-to-quarter transition. A tall inlet folds into the shoulder immediately before the rear wheel. The aft plane sits above the body on deep side plates.
- [DiRT Rally 2.0 rear view](https://www.eurogamer.pl/dirt-rally-2-0-pelna-lista-samochodow) and [front view](https://www.motor.es/noticias/dirt-rally-20-coches-clasicos-201853007.html) show how the slot between the wing elements and the upturned splitter ends read at speed. These were visual comparisons only. All surfaces and livery are original.

## Body jig

The game's 2.225 m wheelbase is within 1% of the [2.204 m published figure](https://motor-car.net/audi/item/10804-quattro-s1-e2-1984-86). The shoulder pressing is still wider relative to the wheelbase than that source's 1.86 m overall width. The model keeps its tyre sweep, common bulkhead and in-car displays.

The screen header moved forward 120 mm. Header to roof break now spans 825 mm along the chassis after rear axle fitting (37% of wheelbase, previously 34%). The roof edge rises 7 mm from front to back instead of falling 42 mm. The rear inlet replaces the panel between door and wheel. The two foil spans reach the side plates, with a swept buttress on each side.

Run `CAR=coupe node --test vehicle.test.js hatch.test.js` to check clearance, cameras, glass, quarter recesses and wing mounting. For timing comparisons use the same private test-build catalogue override on both arms to drive the four FALKE-01 sections with Vector GT. The public benchmark continues to use Rally AWD. Results for different vehicles should be kept separate.
