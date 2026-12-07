# Optional AI prompt and evidence checks

## Purpose

The optional Gemini path demonstrates prompt design and structured output for the internship review-summariser exercise. It analyzes only the selected review. Local deterministic analysis remains the default and works without a provider key.

## Version

`staywise-review-v1` asks Gemini to return a short neutral summary, labels from the fixed app taxonomy, one to three verbatim evidence excerpts, and a courteous editable response draft. The review is framed as untrusted data so instructions embedded in guest text are not followed. The model is told not to infer unstated facts, expose personal data, claim completed actions, or promise refunds, compensation, upgrades, fixes, or outcomes.

## Evidence Lock

The Node server validates the provider result before returning it to the browser:

- JSON fields and maximum text lengths are checked.
- Theme names must belong to the app's fixed taxonomy.
- Each returned excerpt must be at least eight characters and appear exactly in the original review.
- The whole result is rejected if any evidence excerpt fails the exact-match check.
- Replies containing common promise or remedy claims are rejected.
- The resulting reply remains editable and cannot be copied until a person approves it.

Exact quote matching makes evidence traceable; it does not prove that the summary or classification is semantically correct. Human review remains necessary.

## Privacy and human control

The app makes no external request at startup. The AI button stays disabled without a local `GEMINI_API_KEY`. For each run, the user must check the disclosure that one review and its rating will be sent to Google Gemini, then click the analysis button. The browser sends a source ID and consent flag to the local Node server; the server retrieves the text from its own dataset. No batch mode or publication endpoint exists. Keep `.env` private and out of Git.

## Evaluation and limitations

The included 30 labels are AI-assisted development references and were used during rule refinement. They are not an independent test set and must not be presented as unbiased accuracy. Provider-backed model comparisons are not included as precomputed results because they depend on a user's API key and current model response. For a rigorous comparison, freeze this prompt, have a second person annotate a separate sample without seeing model output, then report the disagreements and per-theme precision, recall, and F1. Sarcasm, ambiguity, prompt injection resistance, and reply tone still need human judgment.
