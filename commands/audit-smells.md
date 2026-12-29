---
description: Audit a test file or directory for test smells and propose refactors
argument-hint: <test-file-or-dir> [--fix]
---

Audit `$ARGUMENTS` with the `test-smells` skill:

1. Run the language adapter's `smells` for a mechanical first pass, if the language has one:
   `python "${CLAUDE_PLUGIN_ROOT}/adapters/python/smells.py" <path>` or
   `node "${CLAUDE_PLUGIN_ROOT}/adapters/javascript/smells.mjs" <path>`.
2. Review the tests against the full catalog and add what the script cannot see.
3. Give each finding a verdict: fix, accept (with reason) or false positive.
4. Without `--fix`, only report. With `--fix`, refactor, then run the adapter's `gates` (same directory) before and after:
   coverage and mutation score must not drop; if they do, restore the case that was lost.
