# Heavy sets

A phone-first workout tracker: a Mentzer-style four-day program at two sets per exercise, with rest and tempo timers, exercise swaps, plate loading and progress charts.

It is one static file, `index.html`, with no build step. Open it in a browser or serve the folder.

## Where data lives

- On a normal website, workouts are saved in that browser only (localStorage). There is no account or sync, so export a backup from Settings.
- Inside Claude, the same file uses synced storage and can ask Claude directly.
