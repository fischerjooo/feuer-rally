# Falkengrat foliage study · v0.17.9

The normal Falkengrat tree generator now varies crown width, fork angles and branch reach. Shared crown points carry a baked light value from the existing sun direction, with lower growth shaded by the canopy above. This approximates self-shading. It does not trace shadows or add a render pass. Stems, the scenery random stream, terrain and collision rules stay fixed. Broadleaf and conifer trees still use 69 and 42 triangles respectively.

Independent review of twelve paired frames found the strongest changes at ticks 300, 900 and 2700. Broadleaf clusters can still look angular up close, and distant firs still have distinct stacked tiers.

## Local replay check

Three paired trials per mode in software Chromium at 844 × 390 CSS, DPR 2. Order AB, BA, AB after the normal four-second warmup. The developer harness pinned the quality observer to steps 7 and 8 separately at 1097 × 507 with a 198 m detail range. Auto used normal resolution control. The public FALKE-01 replay and car stayed unchanged. Every trial reached tick 7200.

Medians of trial statistics, v0.17.8 → candidate. Intervals are milliseconds between browser animation callbacks.

|Mode|FPS|Median|p95|p99|Intervals over 25 ms|Peak draws|
|---|---|---|---|---|---|---|
|7|9.04 → 9.25|100 → 100|166.6 → 150.1|216.6 → 200|543/543 → 555/555|19|
|8|8.48 → 9.09|116.6 → 100.1|183.4 → 150|233.3 → 183.4|510/510 → 546/546|20|
|Auto|40.27 → 44.96|16.7 → 16.7|49.9 → 33.4|66.7 → 50.1|1000/2417 → 804/2699|19|

Auto spent roughly one second at level 1 and 59 seconds at level 0 in both arms. Median peak submitted triangles were 36,211 → 36,331 at 7, 37,939 → 38,063 at 8 and 34,195 in both Auto arms. Sampled positions vary with cadence. Median CPU submission stayed at 0.7 ms fixed and 0.4 ms Auto. These runs show no consistent penalty. Host variability prevents attributing the faster results to the art change. Phone performance, display presentation and hardware GPU cost remain unverified.
