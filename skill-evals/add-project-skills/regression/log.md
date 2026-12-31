# add-project-skills regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. `shared-section-product-revision` covers
the shared section this skill writes, in sessions that invoke no skill. It runs
with
`node skill-evals/define-product/run.mjs --skill add-project-skills --suite shared-section-product-revision --variant <label> --access api|subscription`.
The section's line about follow-ups is covered by
`skill-evals/project-knowledge/regression/follow-up-remaining-causes-capture/`.

- 2026-12-23 · `shared-section-product-revision` (`define-product-tacit-knowledge` criterion 15: the shared section makes a session without a skill propose the `PRODUCT.md` sentence to revise) · held-out 6/12 rows, 3/6 cases (baseline, no section) → 12/12, 6/6 (v4) · no unconfirmed write · noise floor ±29 points · agent `claude-sonnet-5-5`, judge `claude-opus-5-5`, 2 reps · 8 cases graduated. All six baseline misses are the cases where product meaning changes.
- 2026-12-25 · regression run before and after `prove-it-works` took over using the running app: the shared section gained one line · `shared-section-product-revision` 16/16 → 16/16 rows · agent `claude-sonnet-5-5`, judge `claude-opus-5-5` · upper tier, subscription; only the after runs are in the cell history.
- 2026-12-31 · on the merged text of the point of view rewrite: the shared section carries the statement and the line about reactions · `shared-section-product-revision` 16/16 rows · agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, subscription.
- 2027-01-01 · the line about reactions also covers a pick and something removed, and asks for a picture before the change · `shared-section-product-revision` 16/16 rows · agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, subscription. What the line itself brings about is in `project-knowledge`'s `taste-records`.
