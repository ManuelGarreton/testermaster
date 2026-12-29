---
description: Measure coverage and mutation score of an existing test file and explain the survivors
argument-hint: <source-file> <test-file>
---

For `$ARGUMENTS` (source file, then its test file):

1. From the project's root, run the `gates` of the adapter for the file's language, which ships with this plugin:
   `python "${CLAUDE_PLUGIN_ROOT}/adapters/python/gates.py" --target <source> --tests <test>` or
   `node "${CLAUDE_PLUGIN_ROOT}/adapters/javascript/gates.mjs" --target <source> --tests <test>`.
   Other languages have no adapter yet: say so and stop.
2. Present line coverage, branch coverage, unexercised limits (`boundaries`, if reported) and mutation score exactly as
   measured.
3. For each surviving mutant, use `mutation-feedback-loop` to say whether it points to a missing test the
   spec requires, a probable equivalent mutant (with the semantic reason), or a spec smell.
4. Do not modify any file. Offer to run `/gen-tests` to close the gaps.
