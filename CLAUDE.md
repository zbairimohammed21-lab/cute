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
  If an exact-time message is planned that morning (`YYYY-MM-DDTHH:MM` before 12:00), the 07:00 push stays silent (fallback only if it failed).
  Message choice: manual input > `push/planned.json` (`{"YYYY-MM-DD": "..."}`, UTC date) > "nouvelle surprise" if a piece appears today > `push/messages.json` rotation.

## Atelier (owner's app)
`admin/` → https://zbairimohammed21-lab.github.io/cute/admin/ : separate iOS-style PWA ("Atelier") on the **owner's** phone only, never linked from her site.
No dependencies. Design follows the apple-design skill (dickwu/apple-design-skill): system tokens, light/dark, rose accent (contrast ≥ 4.5:1),
glass only on floating bars, sheets, 44 px targets, reduced-motion. Icons: Lucide paths inline.
Talks to the GitHub API with a fine-grained token (repo cute, Contents + Actions read/write) kept in the phone's localStorage.
- Œuvres: next surprise + countdown, upcoming (same logic as `art.mjs plan()`) / drafts / archive, preview, date (`meta.json`),
  queue/unqueue via `.github/workflows/atelier.yml`, "Publier maintenant" = `daily.yml` publier --now (earliest-dated pending piece).
- Calendrier: pieces, planned notifications, important dates (`_atelier/dates.json`: `{id,title,date,yearly,remind}`).
- Notifs: send now (`daily.yml` notifier), `push/planned.json` (key `YYYY-MM-DD` = morning, `YYYY-MM-DDTHH:MM` = exact time), `push/messages.json`.
- Carnet: ideas (`_atelier/carnet.json`). Réglages: owner alerts (`_atelier/owner.json` = push subscription), timezone (`push/config.json`), activity.
- `admin/sw.js` (scope admin/): serves `admin/view/<repo path>` from the GitHub API so drafts/pending render same-origin; owner push. Bump `CACHE` when shell files change.
- Exact-time notifications: `.github/workflows/precise.yml` every 15 min (GitHub often runs it late) → `push/precise.mjs` claims items due within 90 min in `push/sent.json`, sleeps to the minute, sends. The Atelier also dispatches it right after saving one due within 90 min.
- Test mode: `push/config.json` `"test": true` (switch in Réglages) → `push/target.mjs` sends all her notifications (send.mjs, precise.mjs) to the owner's subscription `_atelier/owner.json` instead of `PUSH_SUBSCRIPTION`, title prefixed 🧪.
- "Son site à une date": `admin/view/fleurs.html?at=…&plan=<base64 JSON [{id,type,showAt,dir:'_pending'}]>`; `stage.js` merges `plan` into the live list (served via the Atelier SW, which blanks `push.js`).
- Icon shortcuts (manifest `shortcuts`): `?do=idea`, `?do=notif` (and `?do=create`).
- "Créer une œuvre" (Œuvres tab): templates `admin/models/{photo,lettre,ciel,compte}.html` (self-contained pages with a `/*DATA*/null` placeholder the Atelier fills with JSON). Form → in-app preview (viewer `srcdoc`) → one commit via the Git Data API (`commitFiles`: art.html + meta.json (+ photo.jpg, resized to 1600 px) into `art/_drafts/` or straight into `art/_pending/`). meta.json gets `model`. Templates support `?skip` (compte: `?fin`) and `window.wallpaper`.
- Undo (Gmail style): deletions (notif, daily message, date, idea) and queue/unqueue apply locally at once and are sent to GitHub after 5 s (`withUndo` / `undoSave`; `save()` flushes a pending one first; leaving the app flushes too).
- Apparence (Réglages): `admin/theme.js` (loaded in <head>) keeps mode auto/clair/sombre + accent colour in localStorage `atelier-theme`, sets `data-scheme` on <html> (CSS dark tokens hang on `:root[data-scheme="dark"]`, not on the media query) and the `--accent*` variables.
- "Sa ville" + important dates → `moment.json` (public, served on her site; dates are copied on every save of `dates`). Viewer button ☀ "Simuler le moment" adds `phase`/`sky`/`day` params.

## Her site extras
- `wallpaper.js`: small button under 🔔 on `fleurs.html`, saves the current piece as a PNG at the phone's screen size (composites the piece's visible canvases; a piece can define `window.wallpaper = (W, H) => canvas`). Share sheet on Android, download otherwise.
- `archive.js`: small grid button under the wallpaper one, opens « Toutes tes surprises » (pieces whose `showAt` has passed, never upcoming ones; data from `window.Vitrine` in `stage.js`). Uses browser history (phone back button: old piece → list → current piece); a new piece coming out closes it. Card image = `vignette.jpg` (480×800, put one in each piece folder before queueing), else `photo.jpg`, else a heart.
- Loading must never hang: an image that never answers used to freeze a piece on its intro (intermittent, seen on iPhone 2026-12-25). `sw.js` serves the cached copy after 4 s; pieces must retry images (see `load` in `012-la-colline-vivante`), never `await` them without a retry.
- `moment.js` (pieces: `<script src="../../../moment.js">`, `Moment.get()` → phase, sunrise/sunset, sky from Open-Meteo, temp, today's important date, `is('anniv')`). Test params on the piece or fleurs URL: `?phase=nuit&sky=neige&day=Anniversaire&at=…`. `tools/template.html` shows an example.
- Owner alerts: `push/owner.mjs` in the 07:00 UTC run (no piece in the next 3 days, important-date reminders). Uses `node tools/art.mjs upcoming`.
- Locally open `/admin/index.html` (the preview server has no directory index).

## Testing
`node tools/art.mjs preview` then `fleurs.html?preview=<id>` (any draft/pending/live piece, `&skip` jumps HTML pieces past their intro if they support it)
or `fleurs.html?at=2026-12-18T06:00` (simulate the phone clock against live pieces). Headless Chrome can't go below ~500 px wide: screenshot at 500×1110.
