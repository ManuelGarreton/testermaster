# Feedback format and budget

## Feedback to give each iteration

Specific and bounded, never an aggregate number ("62 % coverage" tells you nothing to write).

- Give each uncovered branch with its line, its code and where the untaken path goes.
- Group survivors by line: the original line once, each mutated variant under it. Put code that runs at
  import time (imports, module-level setup) last, because tests rarely kill those.
- Past roughly 50 survivors, hand over a batch per iteration and rotate through the list. An
  unbounded list costs latency and sets a task that cannot finish in one pass.

## Budget

Before each costly step check whether time remains for a full iteration, using the cost of the previous
one. Keep a reserve for closing: the last run of the delivered suite in its real location, a final prune
if anything fails there, and the report. When the remaining time does not cover another iteration plus the
reserve, stop and export the champion. A smaller valid suite beats a larger one cut mid-write.

Never present a partial mutation run as the target's score. If the budget forced a subset, say it was
sampled (the adapter reports `sampled`), because a partial score is not comparable with a full one.

