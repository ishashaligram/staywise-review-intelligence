# Portfolio write-up and two-minute demo

## Project brief

**Problem.** Hotel teams receive many short and long guest reviews. A quick scan can miss recurring issues, while a generic reply can sound dismissive or promise an action the team cannot deliver.

**Approach.** Staywise is a React and Node.js app that analyzes a reproducible 100-review sample from the supplied TripAdvisor CSV. A transparent JavaScript keyword taxonomy groups reviews into six operational themes; ratings provide a separate positive/mixed/critical band. Theme cards show recurring descriptive words, and every source excerpt carries a stable ID. A conservative response policy is implemented with templates; a reviewer can edit and explicitly approve each draft. The local workflow is the default. An optional, per-review Gemini analysis requires a clear sharing consent and uses Evidence Lock to reject quotes that do not exactly match the source review. No replies are published.

**What failed / limitations.** Early substring matching produced false tags (for example, “bar” inside “Barcelona” and “view” inside “reviews”) and exact matching initially missed plural forms. Word-boundary matching and common variants reduced those errors. The current 30 AI-assisted reference labels were used to refine the rules, so the displayed score is a development-set fit, not independent accuracy. A second reviewer and separate holdout set are still needed. Remaining limits include sarcasm, unusual phrasing, mixed-topic reviews, and distinguishing a hotel restaurant from nearby restaurants. The response templates can sound repetitive and cannot resolve a complaint. The 100-review sample is not representative of all hotel feedback.

**How it was measured.** `evaluation/theme_quality_cases.json` contains 30 review-level reference labels with rationales. `evaluation/results.json` records expected and detected themes, exact matches, per-theme precision/recall/F1, response-policy checks, and 25 exact count/rating/source questions. Re-run with `npm run evaluate`. Since the examples informed rule tuning and have one AI-assisted annotator, treat the reported theme score as a development check only. Review the cases and create a separately annotated holdout before claiming generalization.

## Two-minute screen recording script

**0:00–0:20 — Problem and goal**  
“This is Staywise, a React and Node.js review summarizer built from the supplied TripAdvisor hotel reviews. The goal is to help a hotel team spot recurring themes and prepare careful replies, while keeping a person responsible for every response.”

**0:20–0:50 — Overview**  
“The dashboard starts with a reproducible sample of 100 reviews. I can filter by star rating or theme. Theme cards show how many reviews mention each area and recurring words. A review can appear in more than one theme, so those counts do not add up to 100.”

**0:50–1:25 — Evidence and response**  
“I’ll open a source review by its stable ID. The default reply draft is local. Staywise also has an optional AI action, but it is off until I explicitly confirm that this one review may be sent to Gemini. Evidence Lock rejects any quoted excerpt that is not an exact match in the source. I can edit an accepted reply, but it is still a draft; only after I approve it is the text ready to copy. The app never publishes it.”

**1:20–1:45 — Evaluation**  
"The Evaluation tab shows 30 review examples with reference themes beside the rule output. The rules were tuned using this same small set, so the score is a development result, not an independent accuracy claim. I also check response wording and exact counts with npm run evaluate."

**1:45–2:00 — Responsible use and next step**  
“The app is local by default, and the optional AI path sends only one selected review after consent. Exact quote checks improve traceability, but they do not prove that an interpretation is correct, so human review remains required. My next step is to have a second reviewer label a separate sample and measure agreement.”

## Suggested recording checklist

- Start the app with `npm run dev` and show the Overview page.
- Filter to a low rating, then clear the filter and select a theme.
- Open a source review, point out its ID, and show the editable response.
- Explain the approval step without implying anything was sent.
- If a Gemini key is configured and you want to demonstrate the optional path, check the sharing disclosure, analyze one review, and point out the verified excerpts. If not configured, explain that local mode remains available.
- Briefly show `evaluation/results.json` and mention the taxonomy limitation.

