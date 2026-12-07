# Dataset provenance

`reviews_sample.csv` contains 100 rows sampled without replacement from the user-provided `tripadvisor_hotel_reviews.csv` (20,491 rows; columns `Review`, `Rating`) using Python's `random.Random(42)`. `source_id` is the original one-based CSV data row number, so every displayed claim can be checked against the source row. The source file is named in the project README but is not redistributed here. Reviews are not enriched with guest identities. By default the demo keeps them local; the optional per-review Gemini feature sends one selected review to the provider only after explicit in-app consent.

