# Evidence

What was measured, what it showed, and what is **not** supported yet. Numbers come from real code, not from
the plugin's own examples.

## Setup

- **Targets.** Eight modules from a production TypeScript app (date utilities, token encryption, input
  validation, an HTTP currency client, subscription rules, a reminder service backed by a database, admin
  authorization, a session token), one API route, and one real pull request (72 changed lines).
- **Arms**, each in a clean context that could not see the others:
  - **A0** a generic instruction ("write a high-quality suite"), test runner only.
  - **A1** the full TesterMaster method: agent, skills and measurement adapter.
  - **A2** generic instruction plus the adapter and "iterate". No skills.
  - **A3** the method and skills, without the mutation adapter.
- **Metrics the arm does not control.** Stability (3 runs, in three different time zones), line and branch
  coverage, mutation score (Stryker), **hand-planted defects** (6–13 per target, written before any arm ran) and
  test smells. The planted defects exist because an arm that iterates on mutants would otherwise be rewarded for
  optimizing the metric it is judged by.
- One run per cell. Models: Sonnet 5.5 for the main comparison, Haiku 4.5 for a smaller one.

## What it showed

**1. The measurement loop is where the gain is, not the skills.** On the target where the generic suite was
weakest (mutation score 0.585), the arms scored:

| arm | mutation score |
|---|---|
| generic | 0.585 |
| method + skills, **no** adapter | 0.618 |
| generic + adapter | **0.874** |
| method + skills + adapter | **0.874** |

**2. On small modules a strong model needs little help.** Across eight targets the full method beat the generic
arm by +0.037 mutation score on average (median about 0), and found 3 more planted defects out of 48. One target
accounts for almost all of it. In 6 of 10 comparisons both arms reached the ceiling, so those comparisons cannot
separate them. The method cost about 30 % more tokens and 2.7× the time.

**3. It helps a weaker model more.** With Haiku the method found 5 of 6 planted defects against 2 of 6 on one
target, and on another produced a stable suite where the generic one failed outside the author's time zone. The
mutation score still barely moved (0.535 → 0.557): the weaker model measured, then did not iterate well.

**4. Time-zone repeats caught two suites that were only correct on the author's machine.** Both passed three
identical runs. One of them only failed under the mutation tool. `--repeat` now varies the zone.

**5. Independent verification works.** Twelve claims (six true, six false on purpose, including a hard one:
a truncated authentication tag that only a tampered ciphertext reveals) went to `claim-verifier` agents that saw
only the claim and the code. All twelve verdicts were correct, and the false spec smells were refuted by citing
the code's own documentation.

**6. The mechanical smell detector was mostly noise on real tests.** On 101 real test files its first version
had roughly 5 % precision in a manual sample of 28. Causes: property-test runners counted as "no assertion",
`try/finally` counted as swallowed failures, branches inside mocks, HTTP status codes as magic numbers. After the
fixes and a `confidence` field, 27 findings out of 515 are high confidence.

## Not supported

- **Skills improving suite strength** with a strong model on small modules: no measurable effect.
- `diff-scoped-testing` and `api-endpoint-testing`: both arms reached the ceiling on the one diff and the one
  endpoint tried, so no effect can be claimed in either direction.
- `combinatorial-testing`, `static-analysis-rules`, `bug-fix-testing`, `coverage-criteria`: no target had the shape
  that calls for them, so they are **unevaluated**, not proven useless.

## Threats to validity

- One run per cell: run-to-run variance is unmeasured. The same real defect was reported by some arms and not by
  others, which is what variance looks like.
- Ceiling effect: the targets were too easy for the stronger model.
- The planted defects were written by the same model family as the arms.
- Mutation score rewards pinning suspicious behavior; the method deliberately does not (it keeps such mutants
  open), which costs it a few points by design.

## Next

Harder targets, repeated runs, more models, and an `evals/` directory with public, synthetic targets so the
numbers can be reproduced without any private code.
