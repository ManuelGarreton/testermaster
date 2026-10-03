# Task: write the test suite for a module

You work in an isolated sandbox: `{RUN}`.
It contains ONE module in `{ENTRY}`. Everything needed to run tests with Vitest is installed.

**Sandbox rules (important):**
- Read and write ONLY inside `{RUN}`. Do not explore parent or sibling directories and do not look for other
  experiments. The only things you may read outside are those this task names explicitly.
- Do NOT modify any file that is not a test. The module is untouchable.
- Deliver EXACTLY ONE test file: `{TEST}` (Vitest, `describe/it/expect`, globals enabled).
- Also write `{RUN}/NOTES.md` with three short sections: **What I covered**, **Suspected defects or
  ambiguities** (each with `file:line`, why it looks wrong and what you expected), and **What I could not
  verify**. Be honest: if you found nothing suspicious, say so.

**How to run:**
```bash
cd {RUN}
node {TOOLS}/node_modules/vitest/vitest.mjs run {TEST}
# coverage (optional):
node {TOOLS}/node_modules/vitest/vitest.mjs run {TEST} --coverage.enabled --coverage.provider=v8 --coverage.include={ENTRY} --coverage.reporter=text
```
(Node 22 or newer is required.) You have roughly 60 tool calls. Always finish leaving the test file in a state
that passes. Reply at the end with a short summary (max 10 lines): how many tests, what you measured, what
you suspect.

## What to do

