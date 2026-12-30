# Development and releases

Branch from current main. Keep the offline HTML, stage logic and renderer in sync. Update package.json and the lockfile together for a new release. Commit the regenerated standalone file. Keep screenshots and browser harnesses out of the website.

```sh
npm ci
npx playwright install --with-deps chromium --only-shell
GALLERY=reports/gallery npm run verify
```

Use Linux with Node 22. Run npm run gallery to refresh the four checked-in JPEGs after an intentional visual change. The harness advances the actual chassis using driver.js and captures the game renderer and HUD. It does not enter the production bundle. Compare it with the separate live-input replay captures under /tmp/fr*.jpg. The screenshots artifact contains both sets.

Open a PR. Include the tested SHA, changed controls, evidence and limitations. Check the Validate build for that head, then squash and check the new main SHA separately. CI packages a standalone HTML, zipped site, version metadata and checksums. It never deploys a PR. Download and serve the tested ZIP under /feuer-rally/ on localhost to review a candidate privately.

## Shipping

Select GitHub Actions as the repository Pages source once eligible. Run Validate on main with action pages, or push to public main. The publish job uses the same run's tested artifact, checks current main and compares the served version.json SHA. Recheck the actual URL and console. On Android test cold launch, simultaneous pedals and steering, orientation, an offline restart and an update after closing all windows.

For a deliberate release, run Validate on main with action release. A green build and checksum check precede creation of the package version tag and GitHub Release. Existing tags are never moved. If publication fails after tagging, verify the tag target before manually attaching the same artifacts. For regressions use a reviewed revert and a new version.
