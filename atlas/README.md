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
