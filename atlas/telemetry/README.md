# Private telemetry

```
visitor's browser ──(events)──▶ Google Apps Script ──▶ your Google Sheet
                                                             │
your Mac: telemetry/dashboard.mjs ◀──(reads with your key)───┘
          http://localhost:8791, with an Excel download
```

## Trial run (nothing to set up)

1. Start the website: `npm run dev`
2. In a second terminal, start the dashboard: `npm run telemetry`
3. Open http://localhost:4321/?test=on and click around. A yellow badge shows that your visit is being recorded.
4. Open http://localhost:8791/?view=test to see it. **Sample data** shows a full dashboard with made-up numbers.

In VS Code, open **Run and Debug**, choose **Trial run: website and telemetry**, and press F5.

Local test visits stay on this Mac, in `telemetry/data/local.jsonl`. Without `?test=on`, localhost records nothing.

## Daily use

- `npm run telemetry` opens the dashboard. Once the sheet is connected, it fetches new rows every 2 minutes while you use it.
- **Download Excel** saves the dates and filters on screen: one row per day, one sheet per table, then the event list.
- `npm run telemetry:excel` saves all time to `telemetry/data/`. Add `-- test` or `-- sample` for the other views.
- To leave out your own visits on the live site, open it once in each browser you use with `?me=on`.

## Connect the Google Sheet (once, about 10 minutes, before launch)

1. `npm run telemetry:init` makes your key and `telemetry/collector.private.gs`. Don't share that file.
2. Create a sheet at https://sheets.new and name it "Food Label Atlas telemetry". Keep it private.
3. In the sheet, open **Extensions > Apps Script**. Replace what is there with all of `collector.private.gs`, then save.
4. Choose the function `setup` and press **Run**. Google asks you to approve it, because it is your own script.
5. **Deploy > New deployment > Web app**. Execute as **Me**. Who has access: **Anyone**. Copy the address that ends in `/exec`.
6. `npm run telemetry:connect -- "https://script.google.com/macros/s/.../exec"`, then `npm run site`.
7. Test the whole path: http://localhost:4321/?test=sheet. The visit appears under **My test visits**.

"Anyone" lets visitors' browsers add events. Reading needs your key.

After changing `schema.mjs` or the blocked words in `lib/usage.mjs`, run `telemetry:init` again, paste the new file, and use **Deploy > Manage deployments > Edit > New version**. If columns changed, start a new sheet.

## Good to know

- The rules on what may be recorded are in `lib/usage.mjs` and `schema.mjs`. The platform list is in `lib/platforms.mjs`.
- Apps Script never sees IP addresses, so there is no state or city. Country comes from the browser's time zone.
- Nothing is recorded for Do Not Track, Global Privacy Control or European time zones.
- Events older than 90 days are deleted from the sheet and this Mac. Daily totals stay.
- `config.json`, `collector.private.gs` and `data/` are private and in `.gitignore`.
