# Staywise — Hotel Review Intelligence

🚀 **[Open the live application](https://staywise-review-intelligence.vercel.app)**

A full-stack internship portfolio project built with **React, Vite, and Node.js**. Staywise groups a reproducible sample of 100 hotel reviews into themes, links each insight to its source, and prepares reply drafts for human approval.

## Run locally

Requires Node.js 20 or later.

```powershell
npm install
npm run dev
```

Run those commands from the project folder. `npm run dev` starts both services together. Open the Vite URL printed by the command (usually `http://localhost:5173`). For production mode, run `npm run build` followed by `npm start`, then open `http://localhost:8787`.

## What is included

- **React review desk:** rating and theme filters, source-linked theme summaries, an editable response draft, and an explicit approval step.
- **Evaluation view:** 30 review-level reference cases with expected and detected themes, per-theme precision/recall/F1, plus response-policy and exact-data checks.
- **Node API:** local endpoints for reviews, summary statistics, evaluation results, and health checks, plus one explicit optional AI analysis action.
- **Evidence Lock (standout feature):** optional Gemini output is accepted only when its quoted evidence is an exact substring of the selected source review. Unsupported evidence or promise-like reply claims are rejected. Accepted replies are still editable and require human approval.
- **Human approval:** every reply begins as a draft. A person can edit and explicitly approve it; approval only makes it ready to copy in the current browser session.
- **Evaluation:** 25 saved questions and actual results; run `npm run evaluate` to reproduce them.
- **Responsible use:** all analysis stays local by default. If enabled, only one selected review and its rating are sent to Google Gemini after the user checks a consent box and clicks the analysis button. No batch upload, auto-posting, or identity enrichment is performed.
- **Portfolio materials:** `PRESENTATION_NOTES.md` contains the project write-up, limitations, and a two-minute recording script.

## Demo and screenshots

[Watch the muted project demo](https://1drv.ms/v/c/23115115f416c398/IQAAZdlGEwFYTIf5sQIZi7ppAdTy87WULjNZzFbalJibd3I?e=vK2AbP)

### Demo workflow

```mermaid
flowchart LR
    A[Overview: 100-review sample] --> B[Filter: Facilities & amenities]
    B --> C[63 matching reviews]
    C --> D[Inspect source-linked review TR-01042]
    D --> E[Optional Gemini panel is not configured in this recording]
    E --> F[Review editable reply draft]
    F --> G[Approve to make the reply ready to copy]
    G --> H[Return to the 100-review overview]
```

In the recording, the optional AI feature is not configured, so the demonstration stays in local mode. Approval only prepares the draft for copying; the app does not publish it. The video focuses on the overview and response workflow; it does not show the Evaluation page.

### Overview dashboard

![Staywise overview dashboard showing review metrics, theme patterns, response studio, and source reviews](docs/screenshots/staywise-overview.png)

### Filtered review workflow

![Staywise filtered review list showing the rating and theme filters and source-linked feedback](docs/screenshots/staywise-filtered-reviews.png)

## Dataset and method

The user-provided TripAdvisor CSV contains 20,491 rows with `Review` and `Rating` fields. `data/reviews_sample.csv` is a reproducible 100-row sample selected with seed 42. Theme tags use a visible deterministic keyword taxonomy, and a review can match multiple themes. The summaries show recurring words and source reviews, rather than making unsupported generated claims. Reply text comes from conservative templates.

The baseline uses a deterministic keyword taxonomy and conservative reply templates. Optional Gemini analysis is a separate, opt-in path; it does not run during startup or affect local summaries. Evidence Lock verifies each returned quote against the original review, and the server rejects unverified evidence and promise-like replies. Provider output is still model-generated and must be reviewed; exact quote matching does not prove that a summary or theme interpretation is correct. The 30 reference labels are AI-assisted, single-annotator development labels. The rules were refined using these same cases, so their reported agreement is optimistic and must not be presented as independent test accuracy. The additional 25 exact-data checks cover counts, ratings, and source IDs. Known limits include sarcasm, misspellings, mixed-topic reviews, and restaurant mentions that refer to the neighborhood rather than the hotel. The sample is for a portfolio demonstration, not population-level conclusions.

### Optional Gemini setup

AI is off until you configure a private key. Copy `.env.example` to `.env`, then add your key to `GEMINI_API_KEY`. `.env` is ignored by Git. Restart the Node server. A Gemini key can incur usage under the provider's current terms, so keep the feature disabled if you do not want external processing. The UI discloses the transfer next to the checkbox and requires consent for each selected review. Read [PROMPT_DESIGN.md](PROMPT_DESIGN.md) for the prompt and safeguards.

For a concise explanation of the response constraints, see `RESPONSE_POLICY.md`. The two-minute script in `PRESENTATION_NOTES.md` calls out the single-annotator limitation and suggests a next step: have a second reviewer label a separate holdout sample.

## API

- `GET /api/health`
- `GET /api/reviews?rating=1&theme=Staff%20%26%20service&search=clean`
- `GET /api/summary`
- `GET /api/evaluation`
- `POST /api/reviews/:sourceId/ai-analysis` — requires JSON `{ "consent": true }`; the server looks up the source text itself.

## Folder guide

- `src/` — React user interface
- `server/` — Node HTTP API, CSV parsing, theme classification, and evaluation runner
- `data/` — supplied-data sample and provenance
- `evaluation/` — question set and recorded results
- `PRESENTATION_NOTES.md` — demo script and project write-up

