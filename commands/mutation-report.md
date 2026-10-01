---
description: Measure coverage and mutation score of an existing test file and explain the survivors
argument-hint: <source-file> <test-file>
---

For `$ARGUMENTS` (source file, then its test file):

1. Pick the adapter for the file's language from `adapters/` and run its `gates`.
2. Present line coverage, branch coverage and mutation score exactly as measured.
3. For each surviving mutant, use `mutation-feedback-loop` to say whether it points to a missing test the
   spec requires, a probable equivalent mutant (with the semantic reason), or a spec smell.
4. Do not modify any file. Offer to run `/gen-tests` to close the gaps.
