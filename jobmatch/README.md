# JobMatch — CV-driven job matching platform

Upload your CV → get an auto-built profile → see a **daily-refreshed dashboard of matched jobs from multiple job portals**, scored 0–100 against your skills, years of experience, and location — with one-click apply links and application tracking.

## Features

| # | Feature | How it works |
|---|---------|--------------|
| 1 | **CV analysis** | Upload PDF/DOCX/TXT (parsed in your browser — the file never leaves it) or paste text. With `ANTHROPIC_API_KEY` set, Claude extracts a structured profile; otherwise a built-in heuristic parser does it with zero configuration. |
| 2 | **Profile** | Name, headline, skills, titles held, years of experience, education, location, and search preferences — all editable at `/profile`. Stored privately in your browser (localStorage). |
| 3 | **Multi-portal job search** | Aggregates **Remotive, Arbeitnow, Jobicy, The Muse, RemoteOK** (no API keys needed) plus **Adzuna** (location-based jobs, 16+ countries) and **JSearch** (LinkedIn/Indeed/Glassdoor postings) when keys are configured. |
| 4 | **Match scoring** | Each job scored 0–100: skills overlap (45), title relevance (25), experience fit — required years parsed from the description vs. yours (15), location/remote fit (15), plus a recency bonus. Every card explains *why* it matched. |
| 5 | **Daily refresh** | The dashboard force-refreshes results if the last fetch is >24h old; the server caches portal responses for 6h; a Vercel cron (`vercel.json`, 06:00 UTC daily) re-warms the server cache. |
| 6 | **Apply & track** | "Apply now" opens the official application page and marks the job as Applied. Track statuses: Saved / Applied / Interviewing / Rejected. Where a portal has its own process, the card says so and routes you straight to the posting. |

> **Honest note on "one-click apply":** no public API allows a third-party site to submit applications *into* LinkedIn, Indeed, etc. on your behalf — sites claiming otherwise use fragile scraping/automation that violates those portals' terms. JobMatch does the legitimate maximum: it deep-links you to the exact application page in one click and tracks your pipeline.

## Quick start (local)

```bash
cd jobmatch
npm install
npm run dev        # http://localhost:3000
```

Works with zero configuration. For better CV analysis and more job sources:

```bash
cp .env.example .env.local
# fill in any of: ANTHROPIC_API_KEY, ADZUNA_APP_ID/KEY, RAPIDAPI_KEY
```

## Deploy (hosted & ready to use in ~3 minutes)

### Vercel (recommended, free tier)

1. Push this repo to GitHub (already done if you're reading this on GitHub).
2. Go to [vercel.com/new](https://vercel.com/new) → import the repo → set **Root Directory** to `jobmatch`.
3. (Optional) Add environment variables from `.env.example`.
4. Deploy. The daily cron in `vercel.json` is picked up automatically.

### Any Node host (Railway, Render, Fly.io, a VPS)

```bash
npm run build && npm start   # serves on :3000
```

On a persistent host the in-memory job cache + cron give true server-side daily refresh. Point any scheduler at `GET /api/cron/refresh` (send `Authorization: Bearer $CRON_SECRET` if you set `CRON_SECRET`).

## Environment variables (all optional)

| Variable | Effect |
|----------|--------|
| `ANTHROPIC_API_KEY` | Claude-powered CV analysis (model: `claude-opus-4-8`) with structured output. Falls back to heuristic parsing if unset or on error. |
| `ADZUNA_APP_ID` / `ADZUNA_APP_KEY` | Adds Adzuna: location-based (non-remote) jobs. Free at developer.adzuna.com. |
| `ADZUNA_COUNTRY` | Default Adzuna country code (e.g. `in`, `us`, `gb`) when the profile has no recognizable country. |
| `RAPIDAPI_KEY` | Adds JSearch: LinkedIn/Indeed/Glassdoor postings. Free tier at rapidapi.com. |
| `CRON_SECRET` | If set, `/api/cron/refresh` requires `Authorization: Bearer <secret>`. |

## Architecture

```
app/
  page.tsx               Landing + CV upload (client-side PDF/DOCX text extraction)
  profile/page.tsx       Editable profile
  dashboard/page.tsx     Matched jobs, filters, apply & tracking
  api/analyze-cv/        Claude structured-output CV analysis (heuristic fallback)
  api/jobs/              Aggregates portals → dedupes → scores → ranks
  api/cron/refresh/      Daily cache re-warm (Vercel cron)
lib/
  sources/               One connector per job portal, all fetched in parallel with timeouts
  match.ts               Scoring engine (skills/title/experience/location)
  parse.ts               Heuristic CV parser
  skills.ts              Canonical skill dictionary (~90 skills, ~400 aliases)
```

**Privacy:** the CV file is parsed in the browser; only extracted text is sent to the analysis endpoint. The profile and application statuses live in your browser's localStorage — there is no user database.
