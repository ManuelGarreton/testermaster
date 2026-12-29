---
name: coverage-criteria
description: Choose and interpret structural coverage criteria (statement, branch, condition) from measured adapter output, and use uncovered elements to find missing spec cases instead of padding tests. Use when reading gate results or deciding how much coverage to ask for.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Coverage criteria

Coverage answers one question: **which parts of the code did the suite execute?** It never answers
whether the suite checked anything. Read it as a gap detector, not as a quality certificate.

The numbers come from the adapter's `coverage` block. Do not estimate them, and do not report a criterion
the adapter does not measure.

## The criteria

| Criterion | Counts | Adapter field | Note |
|---|---|---|---|
| **Statement / line** | executed lines over executable lines | `line` | Cheapest. A floor, not a goal |
| **Branch / decision** | each decision taken both ways | `branch`, `missing_branches` | Default target for generated suites |
| **Condition** | each atomic condition of a compound decision both ways | *not measured* | Cover it by design with `decision-table` |

Branch coverage is stricter than line coverage. A guard `if value < 0: value = 0` is fully line-covered by
one negative input, yet its "false" side never ran, so branch coverage is 50% for that decision. A high
line number can hide untaken branches.

Measured with the Python adapter on exactly that guard and one negative input: `line: 1.0`,
`branch: 0.5`, `missing_branches: [[2, 4]]` (the jump from the `if` that skips the assignment).

## Procedure

1. **Pick the target criterion.** Branch for generated suites. Line alone only as a first sanity check.
   For compound conditions (`a and (b or c)`), derive the combinations with `decision-table`, because
   the adapters do not measure condition-level coverage.
2. **Read each gap as a question:** *which spec rule would execute this?*
   - A rule exists and no test exercises it → **missing case**. Write it from the rule, with the usual
     technique.
   - No rule reaches it (dead code, defensive code, leftovers) → report it; do not write a contrived test
     to touch it.
   - The spec is silent about what should happen there → **spec smell**, never pinned with an assert.
   - It is an error path → exercise it with a failing input or a failing double (`test-doubles`) when the
     spec says what must happen.
3. **Set expectations with judgment.** About 80% is a common baseline for a team, but the right level
   depends on risk. Report the measured value and the gaps. Do not treat a number as the finish line.
4. **Pair it with mutation.** A line that is covered but whose mutants survive was *executed*, not
   *verified*. Mutation score (`mutation-feedback-loop`) is the check on assertion quality.

## What coverage cannot see

- **Missing behavior.** A spec rule the code never implemented has no lines to cover. This is why the
  method starts from the spec, not from the code.
- **Weak or absent assertions.** A test with no assertion still produces perfect coverage.
- **Integration.** Every unit can be fully covered and still fail when combined.

## Rationale format

`gap: <file:line or branch pair> → Rn | dead/defensive | spec gap`, plus the test added, if any.

## Antipatterns

- Tests with no assertion written to push the percentage up.
- Excluding code from coverage to reach a threshold.
- Chasing 100% by testing trivial or private code.
- Reading high line coverage as proof that decisions were exercised both ways.
- Asserting on an implementation detail only to touch an uncovered line.
