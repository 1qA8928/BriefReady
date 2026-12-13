# BriefReady

[![CI](https://github.com/1qA8928/BriefReady/actions/workflows/ci.yml/badge.svg)](https://github.com/1qA8928/BriefReady/actions/workflows/ci.yml)
![Node 18+](https://img.shields.io/badge/node-%E2%89%A518-3a4fd1)
![Dependencies 0](https://img.shields.io/badge/dependencies-0-69b69a)
![License MIT](https://img.shields.io/badge/license-MIT-a5a199)

**Turn a vague client message into a clear brief, before you quote or build.**

Paste a request exactly as you received it. BriefReady shows what is **confirmed**, what is **unclear**, and what is **missing**. Every finding quotes the client's own words. You also get a clarity score (1–100) and the questions to send back.

**[Try it live](https://1qa8928.github.io/BriefReady/)** · [Source code](https://github.com/1qA8928/BriefReady) · Built for freelancers and small teams.

## Screenshots

![BriefReady hero](frontend/docs/shot-hero.png)
![BriefReady analysis](frontend/docs/shot-results.png)

## Why it exists

"Build a modern website quickly. Keep it simple. A few pages should do." can mean two very different projects to the client and the builder. BriefReady finds the soft words (*modern*, *quickly*, *a few*), the facts that are actually stated, and the decisions nobody has made yet, so the first conversation starts from the same understanding.

## How it works

1. **Extract:** finds deliverables, features, budget, dates, tech, audience, content, hosting and revisions, each tied to the phrase it matched.
2. **Classify:** sorts every item as Confirmed, Unclear (vague wording) or Missing (not in the message).
3. **Clarify:** scores the brief and writes one question for each gap.

The engine is rule-based and deterministic: the same message always gives the same result, and nothing is invented.

## Features

- Confirmed / Unclear / Missing breakdown, each finding quoting the client's words
- Vague-wording detection (style, deadline, quantity, budget, size, hedged asks)
- Clarity score (1–100) with a plain-language verdict
- Follow-up questions for the client
- **Copy brief**, **Copy questions**, and **Download .md**; the exported brief ends with the original message
- Recent analyses (last 6), 3 built-in samples, light and dark themes, `Ctrl+Enter` to analyse
- Private by design: analysis runs in your browser, so pasted messages never leave your computer

## What you need

- **Node.js 18 or newer** ([download](https://nodejs.org)). Check yours with `node --version`.
- A browser (Chrome, Edge or Firefox).
- No Git needed. If you have never used Git, follow Option A.

## Option A: no Git (download ZIP)

1. Open [1qA8928/BriefReady](https://github.com/1qA8928/BriefReady).
2. Click the green **Code** button, then **Download ZIP**.
3. Unzip it. Rename the `BriefReady-main` folder to `briefready`.
4. Open that folder, right-click an empty spot and choose **Open in Terminal**.
5. Continue at [Run it](#run-it).

## Option B: with Git (clone)

```bash
git clone https://github.com/1qA8928/BriefReady.git
cd BriefReady
```

## Run it

```bash
npm start
```

Then open <http://localhost:4173>. Nothing gets installed: `npm start` only serves the page. There is no build step. Press **Ctrl+C** to stop.

## Your first 60 seconds

1. Click **Load sample**. An example message appears.
2. Click **Analyse**. You see the three groups, a score, and the follow-up questions.
3. Click **Load sample** again for the next example (vague, detailed, in-between).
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
| Reset | Clears the input, the results and the saved history |

Recent analyses stay in your browser's local storage. Nobody else can see them.

## Architecture

```
frontend/            everything the browser loads
  index.html         UI and results rendering
  engine.js          deterministic analysis engine (also imported by the tests)
  favicon.svg
  test-engine.cjs    46 engine checks
  docs/              screenshots and social card
backend/
  server.js          hardened static server, Node only, zero dependencies
  server.test.cjs    9 server tests
.github/workflows/
  ci.yml             runs the tests on Node 18, 20 and 22
  pages.yml          publishes frontend/ to GitHub Pages
```

## Security and hardening

The server (`backend/server.js`) serves only an explicit allow-list of files, so source files and `.git` return **404**. In addition:

- Strict `Content-Security-Policy` (`connect-src 'none'`: the page makes no network calls), plus `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` and `Cross-Origin-Opener-Policy`
- Per-IP rate limit (default 120 requests/minute, then `429` with `Retry-After`; change with `RATE_LIMIT`)
- Only `GET` and `HEAD` are accepted; overlong URLs get `414`; malformed requests get `400`
- Slow-connection protection (10 s header and request timeouts, capped header count)
- Binds to `127.0.0.1` by default; optional access token via `BRIEFREADY_TOKEN`
- Graceful shutdown on `SIGINT` and `SIGTERM`
- All user text is HTML-escaped before it is displayed

## Testing

```bash
npm test
```

This runs 46 engine checks (scoring, evidence quotes, date and quantity detection, escaping, brief generation) and 9 server tests (allow-list, headers, methods, rate limit, token lock). The same command runs in CI on Node 18, 20 and 22 for every push.

## Limitations

- Keyword-based, not AI: unusual phrasing can slip through.
- Date detection covers common formats (`15 March`, `March 15th`, `next Friday`, `in 3 weeks`, `Q1`) but not vague ones like "soon" or "ASAP"; those are flagged as unclear instead.
- Detection patterns are English; other languages get a structural result without full detail.

## Roadmap

- Edit the brief in place (text, classification, add and remove items) before copying
- Auto-generated deliverables checklist
- Optional AI-assisted extraction, where an item is Confirmed only if its quote exists in the client's message

## If something goes wrong

- **"node is not recognized."** Node.js is missing, or the terminal was opened before installing it. Install Node.js, close the terminal, open a new one and retry.
- **Port busy.** Use another port, then open <http://localhost:4180>:
  ```powershell
  $env:PORT="4180"
  npm start
  ```
  macOS/Linux: `PORT=4180 npm start`
- **"npm cannot be loaded / running scripts is disabled."** Windows blocked npm's PowerShell shim. Use `npm.cmd start`, or skip npm: `node backend/server.js`.
- **Open to your network.** To share with a phone on the same Wi-Fi, set `HOST=0.0.0.0` (`$env:HOST="0.0.0.0"` in PowerShell, `HOST=0.0.0.0 npm start` on macOS/Linux) and open `http://<your-ip>:4173`. Combine it with `BRIEFREADY_TOKEN` so strangers cannot open it.
- **Blank page.** Use Chrome or Edge and open `http://localhost:4173` from the address bar.
- **"Too short to analyse."** Paste at least a sentence or two (12+ characters).

## For reviewers and judges

- **Fastest check:** open the [live demo](https://1qa8928.github.io/BriefReady/), click **Load sample**, then **Analyse**.
- **Tests:** `npm test` should end with `All checks passed.` and 9 passing server tests.
- **Security:** with the server running, `http://localhost:4173/server.js` and `http://localhost:4173/.git/config` must both return **404**.
- **Private demo:** set `BRIEFREADY_TOKEN=pick-a-long-secret` before `npm start`. Visitors then need `?token=pick-a-long-secret` in the URL. Prefer an `Authorization: Bearer pick-a-long-secret` header, because `?token=` stays in browser history and server logs.

## License

MIT. See [LICENSE](./LICENSE).
