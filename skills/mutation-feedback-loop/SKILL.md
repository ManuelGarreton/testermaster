---
name: mutation-feedback-loop
description: Improve a generated test suite using coverage gaps and surviving mutants from mutation testing, with a reset rule for when iterations stop helping. Use after a first suite exists and measured results (not estimates) are available.
---

# Mutation feedback loop

The measured numbers come from the language adapter (`adapters/<lang>`), never from the model. Do not
estimate coverage or mutation score; run the gates and read the JSON. If `mutation` comes back as
`{"error": ...}`, report mutation as **unmeasured** with the reason; never substitute an estimate.

## The loop

1. **Gate 0, baseline.** The suite must pass on the original code. If it fails, fix or drop the failing
   test; do not continue measuring a red suite.
2. **Gate 1, coverage.** Line and branch coverage restricted to the target file. Uncovered lines and
   branches come back with line numbers.
3. **Gate 2, mutation.** Mutants killed / total. Survivors come back as diff + operator + location.
4. **Feed back** to yourself: the current suite whole, the uncovered branches, the survivors. Start from the
   current suite; do not rewrite from scratch.
5. **Keep a champion**: the best green suite so far (by mutation score, tie-break by coverage). Never
   deliver something worse than the champion.

## Killing a survivor

Ask what the **spec** requires at that location. Write the test the spec demanded anyway, justified by the
rule it covers. Never write an assertion whose only purpose is to discriminate the mutated value: that
overfits the suite to the mutation tool and produces fragile tests.

A survivor may be **equivalent** (the mutation changes no observable behavior). Declare it with a semantic
justification (`mutant key` + why no input can tell them apart). Report the score both as measured and
adjusted for declared equivalents, side by side. The measured score is the one that counts.

## Reset rule (forget gate)

Evaluate after every iteration from the second on, only while targets are unmet:

- killed mutants rose by one or fewer between two consecutive iterations, or went down;
- the same mutant survived two iterations in a row despite being targeted;
- an equivalence claim was repeated on a mutant a later iteration killed.

If any holds, **reset once**: discard the inferred spec, rationales, routing, equivalence claims and
earlier attempts on mutants. Keep the target code, the current suite as a validated floor, and the
current survivors and gaps. Re-infer the spec from the code and think harder than in earlier iterations.
Tell yourself the inherited tests have no known justification. At most one reset per target.

## Budget

Before each costly step check whether time remains for a full iteration. When it does not, stop and
export the champion. A smaller valid suite beats a larger one cut mid-write.

## Antipatterns

- Estimating a mutation score by reading the code.
- Killing a mutant with an assert on an implementation detail.
- Declaring a mutant equivalent because it is hard to kill.
- Rewriting the suite from zero each iteration, losing what already worked.
