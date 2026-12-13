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

## Try it

1. Open the [live demo](https://1qa8928.github.io/BriefReady/), click **Load sample**, then **Analyse**. You'll see three groups, a score, and follow-up questions.
2. Click **Load sample** again to try the other examples (vague, detailed, in-between).
3. Or paste your own message and press **Ctrl+Enter**.
4. To run the tests, use `npm test`. It should end with `All checks passed.` On Windows, see [Troubleshooting](#troubleshooting) if PowerShell blocks it.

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
- **Copy brief**, **Copy questions**, and **Download .md**
- 3 built-in samples and `Ctrl+Enter` to analyse
- Runs entirely in your browser, so pasted messages never leave your computer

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


## Buttons

The buttons are self-explanatory: **Load sample** fills in an example, **Analyse** runs the check, and **Copy**, **Download .md** and **Reset** handle the output and your saved history.

Recent analyses stay in your browser's local storage. Nobody else can see them.

## Architecture

```
BriefReady/
├── frontend/                  Browser app (served by GitHub Pages)
│   ├── index.html             UI and results rendering
│   ├── engine.js              Deterministic analysis engine
│   ├── favicon.svg
│   ├── test-engine.cjs        Engine tests (46 checks)
│   └── docs/                  Screenshots and social card
├── backend/                   Local static server (Node only, no dependencies)
│   ├── server.js              Hardened static file server
│   └── server.test.cjs        Server tests (9 checks)
└── .github/workflows/
    ├── ci.yml                 Tests on Node 18, 20 and 22
    └── pages.yml              Publishes frontend/ to GitHub Pages
```

## Security and hardening

- **Allow-list only:** the server serves just the files it needs, so source files and `.git` return **404**.
- **No network calls:** the page sets a strict Content-Security-Policy with `connect-src 'none'`, so it cannot send your data anywhere.
- **Rate limiting:** 120 requests per minute per IP by default, then `429`. Change it with `RATE_LIMIT`.
- **Escaped output:** all user text is HTML-escaped before it is displayed.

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

## Troubleshooting

### `npm start` fails with "running scripts is disabled on this system"

On Windows, PowerShell may block npm's `.ps1` script by default. You can fix this in one of these ways:

**Option 1: Allow local scripts for your user account (recommended)**

Run this once in PowerShell:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

This doesn't require administrator rights and only affects your user account.

**Option 2: Use the command prompt instead**

Run `npm start` from Command Prompt (`cmd`) rather than PowerShell.

**Option 3: Call the `.cmd` version directly**

```powershell
npm.cmd start
```

## Uninstall

BriefReady installs nothing system-wide and has no dependencies, so you only need to remove the folder:

1. Click **Reset** in the app to clear your saved history from the browser.
2. Stop the server with **Ctrl+C** if it's running.
3. Delete the `BriefReady` folder.

If you changed the PowerShell execution policy for the Troubleshooting fix, you can revert it with:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy Restricted
```

## License

MIT. See [LICENSE](./LICENSE).
