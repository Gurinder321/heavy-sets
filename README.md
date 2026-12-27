# Heavy sets

A phone-first workout tracker: a Mentzer-style four-day program at two sets per exercise, with rest and tempo timers, exercise swaps, plate loading and progress charts.

The app is one static file, `index.html`, with no build step. `api/data.js` is a small Vercel function that saves the log.

## Saving to Redis on Vercel

1. In the Vercel project, add an **Upstash for Redis** database from **Storage** and connect it to this project. That sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
2. Add an environment variable named `APP_PASSCODE` with 8 or more letters and numbers.
3. Redeploy, open the app, tap **Save to your database** and enter the passcode.

Without this, workouts are saved in that browser only. Every set is saved on the phone first, then synced. Inside Claude, the same file uses Claude's own storage.
