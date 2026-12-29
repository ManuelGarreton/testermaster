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

**7. Reruns on harder targets say the same thing.** On three larger production modules (an authentication
middleware, a subscription cron, a scheduled-message service) the method beat the generic arm by +0.069 mutation
score on average, almost entirely from one module where the loop lifted 0.716 to 0.891, and found as many
planted defects overall (+1, 0, −1). On six synthetic public targets (`evals/`) the difference was +0.002 and −2
planted defects.

**8. Optimizing the mutation score is not the same as finding defects.** On one synthetic target the method had
the highest mutation score (0.995) and found fewer planted defects (7 of 10) than the generic arm (9 of 10): the
planted defects were not among the mutants the tool generates. This is why they exist.

**9. The method writes leaner suites.** About 15 % fewer tests with the same detection, in both the synthetic and
the real targets.

**10. Revised loop (suite minimum first, coverage before mutation, per-test pruning, grouped feedback).** Rerun on
the two synthetic targets with headroom: mutation score unchanged (0.995 and 0.964 against 0.995 and 0.956),
planted defects unchanged (7/10 and 10/10), and the suites 41 % and 29 % smaller than the previous method's
(62 against 106 tests, 88 against 124). A leaner suite at equal detection is the only measured effect; one run per
cell.

**11. The boundary check finds the surviving boundary mutants without mutating.** On a private service module of about
140 lines, with 21 ordered comparisons and five existing suites (51 to 90 tests each), 54 boundary mutants survived.
The check listed 53 of them and nothing else; the one it missed is equivalent (both sides give the same value). On the
three suites also measured with Cosmic Ray it named exactly the same lines. It takes one extra run of the suite, under
two seconds there, against more than five minutes for the full mutation run (524 mutants of every kind).

The JavaScript version was compared with Stryker on the TypeScript targets of `evals/`: the 14 suites written by agents,
and five of them cut to one test in four, because the full ones leave almost no limit untested. Of 30 surviving boundary
mutants the check listed 11, with no false alarm. In the other 19 the suite does reach the limit: 15 are equivalent and
in 4 no test checks the result there. That is the part only mutation can find.

## Not supported

- **The boundary check improving the suites an agent writes**: it was measured as a detector, not inside the
  loop.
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
