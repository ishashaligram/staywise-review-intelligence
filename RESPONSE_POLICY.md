# Reply drafting policy

This app uses fixed JavaScript templates. This policy is the specification those templates follow; it is not a prompt sent to a generative model.

## Inputs

- The guest's numeric rating.
- The first matched review theme, when the rating is critical.

The app does not send the review text, guest identifiers, or any other data to a model or third party.

## Draft rules

1. Start with thanks for the feedback.
2. For a 4–5 star review, acknowledge the positive review and avoid inventing specific details.
3. For a 3-star review, acknowledge that the stay had mixed moments.
4. For a 1–2 star review, apologize, refer only to the top matched theme, and say the feedback is noted for review.
5. Never promise a refund, compensation, a repair, a resolution, or a specific follow-up.
6. Leave every draft editable and unapproved. A person must approve it before it becomes available to copy; the app never publishes it.

## Evaluation

`npm run evaluate` checks that all generated drafts have a courteous opening and do not contain explicit promise/remedy language. These are mechanical policy checks; they do not measure empathy, nuance, or whether the selected theme is the best description of a complaint.

