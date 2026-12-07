# Reply drafting policy

The default workflow uses fixed JavaScript templates. This policy also defines limits for the optional Gemini reply draft; it is not itself sent to the provider.

## Inputs

- **Default template:** the guest's numeric rating and, for critical ratings, the first matched review theme. The default workflow sends no review data to an external provider.
- **Optional Gemini path:** only the selected review's text and rating, after a per-review consent checkbox and explicit analysis click. The source ID is used locally to retrieve the review; it is not included in the provider prompt. No guest identity is collected or sent.

## Draft rules

1. Start with thanks for the feedback.
2. For a 4–5 star review, acknowledge the positive review and avoid inventing specific details.
3. For a 3-star review, acknowledge that the stay had mixed moments.
4. For a 1–2 star review, apologize, refer only to the top matched theme, and say the feedback is noted for review.
5. Neither default nor AI-assisted drafts should promise a refund, compensation, a repair, a resolution, or a specific follow-up. The optional AI path rejects common promise/remedy phrases, but this mechanical check is incomplete and does not replace human review.
6. Leave every draft editable and unapproved. A person must approve it before it becomes available to copy; the app never publishes it.

## Evaluation

`npm run evaluate` checks that all generated drafts have a courteous opening and do not contain explicit promise/remedy language. These are mechanical policy checks; they do not measure empathy, nuance, or whether the selected theme is the best description of a complaint.

