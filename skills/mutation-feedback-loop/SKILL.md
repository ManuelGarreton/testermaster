---
name: mutation-feedback-loop
description: Improve a generated test suite using coverage gaps and surviving mutants from mutation testing, with a reset rule for when iterations stop helping. Use after a first suite exists and measured results (not estimates) are available.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Mutation feedback loop

The measured numbers come from the language adapter (`${CLAUDE_PLUGIN_ROOT}/adapters/<lang>`), never from
the model. Do not estimate coverage or mutation score; run the gates and read the JSON. If `mutation`
or `coverage` comes back as `{"error": ...}`, report it as **unmeasured** with the reason; never substitute an estimate.

## The loop

0. **Secure a deliverable first.** Before any expensive step, write a minimal valid suite (one test that
   imports the target and asserts something true about it). Every better champion replaces it at once, so
   a cut at any point leaves a runnable suite.
1. **Gate 0, baseline.** The suite must pass on the original code. Prune per test, not per suite: a test
   that fails, asserts nothing or is unstable is removed and reported with the reason, and the rest is
   measured. Reject the whole iteration only when the file does not parse or cannot import. Do not
   continue measuring a red suite. Ask the adapter to repeat the baseline
   (`--repeat 3`) and read `baseline.stability`: a test whose result changes between identical runs is
   flaky. Fix its source of nondeterminism or drop it before anything else is measured. The repeats also run in other
   time zones, so a test that depends on the author's zone fails here instead of on CI. A passing
   repeat is a filter, not proof of determinism. If the adapter reports no stability data, say stability
   is unmeasured.
2. **Gate 1, coverage.** Line and branch coverage restricted to the target file. Uncovered lines and
   branches come back with line numbers. If the adapter also reports `boundaries`, close those gaps here with
   `boundary-value-analysis`: each one is a mutant certain to survive, and this check costs one run.
3. **Gate 2, mutation.** Mutants killed / total. Survivors come back as diff + operator + location.
   Coverage costs seconds, mutation minutes, and a mutant on an unexecuted line survives for a trivial
   reason. So iterate on coverage gaps first, run mutation once coverage is reasonable or stalls, then
   iterate on survivors.
4. **Feed back** to yourself: the current suite whole, the uncovered branches, the survivors. Start from the
   current suite; do not rewrite from scratch. Keep it specific and bounded (format and batching: `references/feedback-and-budget.md`).
5. **Value gate.** A test added during iteration stays only if it passes stably **and** adds something
   measurable: a newly covered line or branch, or a mutant killed that the rest of the suite did not kill.
   Tests derived from a spec rule stay regardless, citing the rule. An extra test that adds nothing
   measurable and cites no rule is removed: it is cost without evidence.
6. **Keep a champion**: the best green suite so far (by mutation score, tie-break by coverage). Never
   deliver something worse than the champion.

## Killing a survivor

Ask what the **spec** requires at that location. Write the test the spec demanded anyway, justified by the
rule it covers. Never write an assertion whose only purpose is to discriminate the mutated value: that
overfits the suite to the mutation tool and produces fragile tests.

Every survivor ends in exactly one state:

- **killed**: a test now fails on it.
- **equivalent**: you can complete this sentence with concrete detail: *"No input distinguishes the
  mutant from the original because `<reason>` at `<file:line>`."* Report the score both as measured and
  adjusted for declared equivalents, side by side. The measured score is the one that counts.
- **open**: plausible gap, not killed, and no sentence above. This is a legitimate result. List it in
  the report. Never convert an open survivor to equivalent to tidy the list.

These do **not** make a mutant equivalent: "it looks harmless", "it is only logging", "the library
handles it", "another check guards it" (unless that check provably runs first on every path), or "it
would be hard to test". A claim of equivalence is a candidate for independent verification
(`agents/claim-verifier`).

## Reset rule (forget gate)

Evaluate after every iteration from the second on, only while targets are unmet:

- killed mutants rose by one or fewer between two consecutive iterations, or went down;
- the same mutant survived two iterations in a row despite being targeted, or nearly all of the batch
  handed over (about 90 %, at least 3 mutants) is still alive: a handful of survivors may simply be
  equivalent, but a whole batch untouched means the approach is stuck;
- an equivalence claim was repeated on a mutant a later iteration killed.

If any holds, **reset once**: discard the inferred spec, rationales, routing, equivalence claims and
earlier attempts on mutants. Keep the target code, the current suite as a validated floor, and the
current survivors and gaps. Re-infer the spec from the code and think harder than in earlier iterations.
Tell yourself the inherited tests have no known justification. At most one reset per target.

## Budget

Check before each costly step that time remains for a full iteration plus a closing reserve; otherwise
export the champion. A smaller valid suite beats a larger one cut mid-write. Never present a partial
mutation run as the target's score: say it was sampled. Details: `references/feedback-and-budget.md`.

## Antipatterns

- Estimating a mutation score by reading the code.
- Killing a mutant with an assert on an implementation detail.
- Declaring a mutant equivalent because it is hard to kill.
- Keeping tests that add no coverage, kill no mutant and cite no rule.
- Leaving a flaky test in because it "usually passes".
- Rewriting the suite from zero each iteration, losing what already worked.
