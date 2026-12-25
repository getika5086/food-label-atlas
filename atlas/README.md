# Food Label Atlas

Runs on Node 22 or later, with no packages to install.

1. `npm run extract`: read the USDA zip in the parent folder (about 20 seconds; only needed for a new USDA release)
2. `npm run build:data`: clean the data and write `data/`
3. `npm run milestone0`: answer the 62 test questions
4. `npm run findings`: calculate the findings
5. `npm test`
6. `npm run dev`: build the website and open it at http://localhost:4321

If a data change alters a test answer on purpose, check the new answers, then run `npm run milestone0 -- --accept`.

Private telemetry, including the trial run: see `telemetry/README.md`.

## The live site

https://food-label-atlas-atlas.vercel.app is built by Vercel from the `main` branch, with this folder as the root directory (settings in `vercel.json`). Every push to `main` updates it. The food data is in `data/`; nothing is fetched from USDA.

Before pushing, run `npm test` and check the site on localhost. For a new USDA release, run steps 1 to 5 above, then push.

The picture shown when a link is shared is `site/share.png`. After changing the headline, or if the build says it is out of date, run `npm run share` (needs Google Chrome) and commit the new image.
