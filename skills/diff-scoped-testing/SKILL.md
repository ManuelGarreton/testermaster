---
name: diff-scoped-testing
description: Design and measure tests for a change set (pull request, commit or branch) instead of a whole file, concentrating on what the change introduces, alters, removes or newly exposes. Use when asked to test a PR or diff, to review whether a change is covered, or to gate a pipeline on changed code, in any language.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Diff-scoped testing

You are testing a **change**, not a repository. The question is: *which behavior did this diff create,
alter, remove or newly expose, and is each of those pinned by a test?*

## When it applies

A pull request, a commit range or a branch against its base. For a single file with no base, use the
normal method.

## Procedure

1. **Read the code, not the story.** Get the diff against the base. The title, description and commit
   messages can be optimistic or incomplete; treat them as unverified claims.
2. **Classify every hunk:**

   | Kind | Meaning | Test obligation |
   |---|---|---|
   | new | behavior that did not exist | full method on the new rules |
   | changed | a rule altered (threshold, default, type, error handling) | before/after table, one test per altered rule |
   | removed or narrowed check | a validation, guard or permission test deleted or loosened | a test proving the invariant still holds somewhere, or a note that the spec allowed removal |
   | newly reached | old code that this change is the first to call with new kinds of input | tests at the old code's boundary with those inputs |
   | shared helper changed | one edit, many callers | one test per distinct way the helper is used |
   | deleted file | context only | read it to see what disappeared; do not test it |

3. **Write the before/after rule** for each changed or removed item: what the code did, what it does now,
   and what the spec says it should do. Infer the spec as in `characterization-testing`, limited to the
   rules the diff touches.
4. **Route** only the changed rules (`test-technique-router`) and derive tests as usual. Add a few tests
   of *preserved* behavior next to each change: a refactor that was meant to be neutral needs proof that it was.
5. **Estimate blast radius** by counting the callers of each changed symbol. Many callers or a public API
   raises priority; zero callers is a note about dead code.
6. **Calibrate depth by risk, not by size.** A two-line change to authorization, money, input parsing,
   state transitions or a public contract deserves the deep treatment.
7. **Measure on changed lines only.** Run the gates, then intersect the adapter's `uncovered_lines` and
   mutation survivors with the lines the diff added or changed. Report those intersections; the
   file-level number mixes in code nobody touched. The intersection is a filter over adapter output, not
   a new estimate.
8. **Park unrelated findings.** An old defect noticed while reading context is listed as a note for the
   author, not filed against this change. It would bury the finding that matters.

## Report

Per hunk: kind, rule before and after, tests added, coverage and surviving mutants on the changed lines,
open questions. Lead with changes that have **no test at all** and with removed checks.

## Rationale format

`diff: <file>:<hunk> kind=<kind>; rule before → after; callers N`.

## Antipatterns

- Testing the whole file because it appeared in the diff.
- Looking only at added lines of a modified function and missing what the edit did to its neighbors.
- Believing the description ("pure refactor") without checking behavior.
- Sizing effort by line count.
- Treating a deleted check as harmless because nothing new was added.
- Reporting file-level coverage as if it described the change.
