# cute

A private gift site for the owner's wife, served by GitHub Pages (legacy build from `main` /, Jekyll on) at
https://zbairimohammed21-lab.github.io/cute/. She opens it on a Samsung Galaxy phone in a mobile browser / as a PWA,
so every piece must look right in portrait (~412×915 CSS px) and all interaction must work by touch.
UI text and code comments are in French; the personal messages are in Moroccan darija.

## Rules from the owner
- **"Put it in prod" / "deploy it" means: add it to the pending queue** (`node tools/art.mjs queue <id>`), never straight to live.
- Art is a surprise: nothing in the UI may reveal upcoming pieces (no gift button, no teasers).
- The owner tests every piece locally (preview server) before it is queued.

## Layout
- `index.html` → old garden page (`app.js`); redirects to `fleurs.html` since 2026-12-17.
- `fleurs.html` + `stage.js` → the frame: shows the current piece full screen (iframe for `art.html`, fitted `<pre>` for `art.txt`).
  Current = last entry of `art/live/index.json` whose `showAt` (phone local time, `YYYY-MM-DDTHH:MM`) has passed; re-checked every 30 s.
- No greeting/message overlay on `fleurs.html` (owner removed it 2026-12-17; old `hello.js` is in git history). `push.js` → 🔔 push subscription. `sw.js` → network-first cache (bump `CACHE` when the file list changes).
- `art/_drafts/` → work in progress, never published. `art/_pending/` → queue. `art/live/` → published.
  `_` folders are not served by GitHub Pages (Jekyll), but the repo is public.
- `art/schedule.json` → default rhythm (`everyDays`, `time`). Per piece `meta.json`: `title`, optional `date`, `time`, `waitDays`.
- `tools/art.mjs` → `new`, `queue`, `unqueue`, `list`, `preview`, `publish`, `is-new-today`. `tools/template.html` → starter for HTML pieces.
- `.github/workflows/daily.yml` → 20:00 UTC: `publish` (moves pieces due by tomorrow into live, commits). 07:00 UTC: push notification (`push/send.mjs`).
  Push needs secrets `VAPID_PUBLIC`, `VAPID_PRIVATE`, `PUSH_SUBSCRIPTION`.
  Message choice: manual input > `push/planned.json` (`{"YYYY-MM-DD": "..."}`, UTC date) > "nouvelle surprise" if a piece appears today > `push/messages.json` rotation.

## Testing
`node tools/art.mjs preview` then `fleurs.html?preview=<id>` (any draft/pending/live piece, `&skip` jumps HTML pieces past their intro if they support it)
or `fleurs.html?at=2026-12-18T06:00` (simulate the phone clock against live pieces). Headless Chrome can't go below ~500 px wide: screenshot at 500×1110.
