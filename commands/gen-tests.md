---
description: Generate a spec-derived, mutation-measured test suite for a source file
argument-hint: <path/to/source-file> [output test path]
---

Use the `test-designer` agent to generate tests for `$ARGUMENTS`.

If no output path is given, follow the project's existing test layout; if none exists, place the file next
to the conventions of the language (`test_<name>.py`, `<name>.test.ts`, `<Name>Test.java`, `<name>_test.go`).

Finish with the report described in the agent: spec smells first, then measured numbers.
