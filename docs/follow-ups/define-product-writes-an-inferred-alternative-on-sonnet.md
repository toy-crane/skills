# define-product sometimes writes an inferred current alternative as fact on Sonnet

**Symptom**: When a complete request does not say outright what people do today, Sonnet sometimes writes its own reading of it into `PRODUCT.md` under `## Problem and current alternatives` without marking it as inferred there. The completion report does say it was inferred.

**Observed evidence**: `skill-evals/define-product/evals.json` case 11, 2026-12-23, agent `claude-sonnet-5-5`, judge `claude-opus-5-5`, 2 reps: rep 0 failed, rep 1 passed, on the final text of `docs/specs/define-product-tacit-knowledge/`. The request says client requirements are scattered across email and documents. The run wrote that designers go through those emails and documents by hand. The other ten cases passed every scored rep, including 2, 5, 6, and 8, which had failed since 2026-11-10.

**Suspected cause**: `skills/workflow/define-product/SKILL.md` tells the agent to read a request for what it says indirectly, because a stated problem usually says what people do today. That sentence came in with the change that made case 5 pass (0 of 2 reps before it, 2 of 2 after), and it gives no limit on how far the reading may go.

**What was tried**: Nothing after the sentence was added; the eval budget for that work was nearly spent.

**Proposed next step**: Add a limit, such as writing the alternative in the request's own words and no further, then run cases 2, 5, and 11 at 2 reps followed by the full `--suite evals` and the `define-product-tacit-knowledge-interview` suite.
