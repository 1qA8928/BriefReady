# BriefReady

Scope clarity tool for freelancers and small teams. Paste a client message and BriefReady separates what is **confirmed**, **unclear**, and **missing** — every finding quoting the client's own words.

## To Run it

```powershell
cd briefready
npm start
```

Then open http://localhost:4173 in your browser.

No build step and no backend. The analysis runs entirely in the browser, so `index.html` also works opened directly as a file.

## What works

- **Real analysis, not a canned demo** — deliverables, features, scope counts, budget figures, dates, tech, audience, content ownership, hosting and revisions are extracted from any pasted message. Vague wording ("a few", "ASAP", "flexible", "maybe…") is flagged with its exact quote.
- **Clarity score (0–100)** based on 10 brief essentials, with a plain verdict on whether it is safe to quote.
- **"Ask the client"** — a generated follow-up question for every gap.
- **Copy brief / Copy questions / Download .md** — a client-ready brief in Markdown.
- **3 rotating samples**, recent-analysis history (last 6, browser-only), dark/light theme, Ctrl+Enter to analyse.

## Files

- `index.html` — the whole app (design + analysis engine, no dependencies)
- `server.js` — tiny static server (Node, no packages to install)
