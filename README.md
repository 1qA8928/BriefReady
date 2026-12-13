# BriefReady

Paste a client message exactly as you received it. BriefReady shows what is **confirmed**, what is **unclear**, and what is **missing**. Every finding quotes the client's own words. You also get a clarity score (1–100) and questions to send back.

It is for freelancers and small teams. Use it before you quote or start building.

## Screenshots

![BriefReady hero](frontend/docs/shot-hero.png)
![BriefReady analysis](frontend/docs/shot-results.png)

## What you need

- **Node.js 18 or newer** — [download it here](https://nodejs.org). Check yours with:
  ```powershell
  node --version
  ```
- A browser (Chrome, Edge, or Firefox).
- No Git needed. If you have never used Git, follow Option A.

## Option A: no Git (download ZIP)

1. Open [1qA8928/BriefReady](https://github.com/1qA8928/BriefReady).
2. Click the green **Code** button, then **Download ZIP**.
3. Unzip the file. You will get a folder called `BriefReady-main`. Rename it to `briefready`.
4. Open that folder. Right-click an empty spot and choose **Open in Terminal**.
5. Continue at [Run it](#run-it).

## Option B: with Git (clone)

```powershell
git clone https://github.com/1qA8928/BriefReady.git
cd BriefReady
```

## Run it

```powershell
# you are already inside the briefready folder
npm start
```

Then open http://localhost:4173 in your browser.

Nothing gets installed. `npm start` only serves the page. There is no build step and no backend. Analysis runs in your browser. Pasted messages never leave your computer.

To stop the server, press **Ctrl+C** in the terminal.

## Your first 60 seconds

1. Click **Load sample**. An example message appears.
2. Click **Analyse**. You see Confirmed / Unclear / Missing groups, a score, and follow-up questions.
3. Click **Load sample** again for the next example. There are 3: vague, detailed, and in-between.
4. Paste your own message and press **Ctrl+Enter**.

## Buttons

| Button | What it does |
|---|---|
| Load sample | Fills in an example message |
| Analyse | Breaks down your pasted message |
| Clear | Empties the input box |
| Copy brief | Copies the full brief as Markdown |
| Copy questions | Copies only the follow-up questions |
| Download .md | Saves the brief as `briefready-brief.md` |
| Reset | Clears the input, the results, and the saved history |

Recent analyses (last 6) appear as small chips under the input. They stay in your browser. Nobody else can see them.

## Features

- Confirmed / Unclear / Missing breakdown plus a clarity score (1–100).
- Every finding cites the client's own words — nothing is invented.
- Follow-up questions, copy-as-Markdown, and `.md` download.
- Two-file UI (`index.html` + `engine.js`), no npm packages; analysis runs in your browser (page fonts load from Google Fonts CDN).

## How it's built

- `frontend/index.html` — UI plus results rendering.
- `frontend/engine.js` — deterministic analysis, shared by the page and `npm test`.
- `backend/server.js` — hardened static server (path allowlist, rate limiting, security headers) serving `frontend/`.
- `frontend/test-engine.cjs` — engine checks, run with `npm test`.

## Limitations

- Keyword-based, not AI: unusual phrasing can slip through.
- Date detection covers common formats (`15 March`, `March 15th`, `next Friday`, `in 3 weeks`, `Q1`) but not vague ones like "soon" or "ASAP" — those are flagged as unclear instead.
- Detection patterns are English; other languages get a structural result without full detail.

## License

MIT — see [LICENSE](./LICENSE).

## If something goes wrong

- **"node is not recognized."** Node.js is missing, or the terminal opened before you installed it. Install Node.js. Close the terminal. Open a new one and retry.
- **Port busy.** Something else uses port 4173. Switch ports:
  ```powershell
  $env:PORT="4180"
  npm start
  ```
  macOS/Linux: `PORT=4180 npm start`.
  Then open http://localhost:4180.
- **Open to your network.** The server listens on `127.0.0.1` (this computer only). To share with a phone on the same Wi-Fi, set `HOST=0.0.0.0` (`$env:HOST="0.0.0.0"` in PowerShell, `HOST=0.0.0.0 npm start` on macOS/Linux), then open `http://<your-ip>:4173`. Combine it with `BRIEFREADY_TOKEN` so strangers cannot open it.
- **Blank page.** Use Chrome or Edge. Open `http://localhost:4173` from the address bar.
- **"Too short to analyse."** Paste at least a sentence or two (12+ characters).
- **"npm cannot be loaded / running scripts is disabled."** Windows blocked npm's PowerShell shim (`npm.ps1`). Use the `.cmd` shim instead — everything else is identical:
  ```powershell
  npm.cmd start
  ```
  (Or skip npm entirely: `node backend/server.js`.)

## For reviewers and judges

- Engine checks (no browser needed): `npm test`. Look for `PASS` on scoring, escaping, and brief generation.
- Security checks (server running): `http://localhost:4173/server.js` and `http://localhost:4173/.git/config` must both return **404**. Responses carry a strict Content-Security-Policy plus `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff`.
- Private demo: set `$env:BRIEFREADY_TOKEN="pick-a-long-secret"` before `npm start`. Visitors then need `?token=pick-a-long-secret` in the URL. Prefer the `Authorization: Bearer pick-a-long-secret` header for demos — `?token=` stays in browser history and server logs.

## Files

- `frontend/` — everything the browser loads: `index.html` (design + results UI), `engine.js` (analysis engine, single source of truth), `favicon.svg`, `docs/` (screenshots, social card)
- `backend/` — `server.js`, the small hardened static server (Node only, nothing to install)
- `test-engine.cjs` lives next to the engine at `frontend/test-engine.cjs` — run it with `npm test`
