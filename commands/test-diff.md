---
description: Design and measure tests for a change set (PR, commit range or branch) instead of a whole file
argument-hint: "[base-ref]"
---

Use the `diff-scoped-testing` skill with the `test-designer` agent on the current change set.

1. Determine the base: `$ARGUMENTS` if given, otherwise the merge base with the default branch. List the
   changed source files (ignore generated files, lockfiles and files that contain only tests).
2. For each changed source file, run the `test-designer` method restricted to the rules the diff
   touches. Process files one at a time; do not mix their specs.
3. Measure with the language adapter (`${CLAUDE_PLUGIN_ROOT}/adapters/<language>/`), then **intersect** coverage gaps and mutation survivors with the
   lines the diff changed. Report the intersections, not the file-level numbers.
4. Apply the verification step from `/gen-tests` to claims that reach the report.
5. Lead the report with changes that have **no test at all**, then removed or loosened checks, then spec
   smells, then measured results on changed lines. Park unrelated findings under a separate heading.
