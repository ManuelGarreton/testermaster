---
description: Generate a spec-derived, mutation-measured test suite for a source file
argument-hint: <path/to/source-file> [output test path]
---

Use the `test-designer` agent to generate tests for `$ARGUMENTS`.

If no output path is given, follow the project's existing test layout; if none exists, place the file next
to the conventions of the language (`test_<name>.py`, `<name>.test.ts`, `<Name>Test.java`, `<name>_test.go`).

Before the report is final, **verify the claims** that would reach it, in a fresh context each time:

- Send every spec smell of severity medium or high, and every mutant declared equivalent, to the
  `claim-verifier` agent. Give it only the claim and the file path, not the designer's reasoning.
- Report `confirmed` claims as verified. Drop `refuted` ones and say they were refuted. Keep
  `inconclusive` ones, marked as unverified.

Finish with the report described in the agent: spec smells first (with their verification status), then
measured numbers.
