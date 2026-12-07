# Lizzy: AI Personal Tutor (MERN)

Lizzy is a spoken, adaptive tutor: onboarding quiz, roadmap from your own notes, voice lessons with a lip-synced avatar, tests, a self-adjusting planner and a permanent student record.

## Run it
1. Install MongoDB locally (or use Atlas) and Node 20+.
2. `cp server/.env.example server/.env`, then set `AI_API_KEY` and `JWT_SECRET`. (An old `.env` with `ANTHROPIC_API_KEY` still works.)
3. `npm --prefix server install && npm --prefix client install`
4. Terminal 1: `npm --prefix server run dev`. Terminal 2: `npm --prefix client run dev`.
5. Open http://localhost:5173
6. Tests: `npm test`

## Notes
- **Voice:** uses your browser's speech engine. Lizzy only picks female voices (names are checked) and falls back to a higher pitch if none is installed. Use Chrome or Edge for the best voices and for microphone input.
- **Lip sync:** `client/src/avatar/lipSync.js` turns the words being spoken into mouth shapes, resyncing on each word boundary the browser reports.
- **Avatar art:** `client/public/avatar/lizzy.png`. Replace it with another transparent PNG and adjust the `MOUTH` and `EYES` coordinates in `client/src/components/Avatar.jsx`.
- **Student record:** page `/app/records`, API `GET /api/records` and `/api/records/export.csv`. Regenerating a roadmap keeps progress for topics with the same name.
- **Email verification** is off by default (`REQUIRE_EMAIL_VERIFICATION=false`).
- **Cost protection:** AI endpoints are limited to 60 requests per user per 15 minutes.
