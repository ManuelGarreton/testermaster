---
name: fuzz-testing
description: Generate many unexpected inputs with random, mutation-based or search-based fuzzing to find crashes, unhandled errors and invariant violations, or to reach branches that hand-written cases miss; commit the result as a seeded, bounded, deterministic test. Use for parsers, validators, decoders and anything fed structured or untrusted input, in any language.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Fuzz testing

Fuzzing produces *inputs* cheaply. It does not produce *verdicts*. Without an oracle a fuzz run only
tells you the program did not die.

## When it applies

- The unit parses, decodes, validates or normalizes input, especially untrusted or structured input.
- The spec implies **properties**: round trip, idempotence, output within a range, no data lost.
- The gap analysis (`coverage-criteria`) shows a branch that needs a very specific input and no spec
  rule gives an obvious value for it.

It does not replace the black-box techniques. Use those for rules with exact expected values. When the
rule is a property over the whole domain (round trip, idempotence), `property-based-testing` is the
better fit; fuzzing here aims at robustness and at reaching branches.

## Procedure

1. **Fix the oracle first**, from cheapest to strongest:
   1. *Robustness*: no hang, no crash, no exception type outside the set the spec allows.
   2. *Properties*: `decode(encode(x)) == x`; `normalize(normalize(x)) == normalize(x)`; output sorted;
      length preserved.
   3. *Differential*: agrees with a reference implementation or the previous version.
   
   No oracle, no fuzz test.
2. **Choose the strategy:**

   | Situation | Strategy |
   |---|---|
   | No good valid examples; quick robustness pass | **Random**: values drawn from the declared input type. Most are rejected at the first check, so expect shallow reach |
   | Valid examples exist and the code checks a format | **Mutation-based**: seeds are valid inputs, plus one representative of each class in `${CLAUDE_PLUGIN_ROOT}/skills/equivalence-partitioning/references/edge-classes.md` that the unit can receive. Mutators: delete, insert or replace a character or byte; flip a bit; duplicate or swap a chunk; splice in edge tokens (empty, `0`, `-1`, max integer, very long). Chain few mutations per candidate: too many and every input dies at the first check |
   | A branch condition on numbers is not reached | **Search-based**: score each candidate by its distance to the condition (fitness) and move to better neighbors. Hill climbing with restarts; a genetic algorithm only if the landscape is rugged |
   | The condition is an exact magic value or checksum | None works reliably. Write the case by hand from the spec |

3. **Guide with coverage when available.** Keep a mutated input only if it executes something the
   kept inputs did not. The kept set is a small corpus of distinct, valid-looking inputs.
4. **Design the fitness** (search-based) to be *graded*: `0` means the branch is reached, and values
   shrink as the candidate gets closer. `a == b` → `|a - b|`. `a < b` → `max(0, a - b + 1)`. A conjunction
   adds the distances of its parts. A yes/no fitness gives the search no slope and degrades it to random.
5. **Use the project's tooling if it has any** (a property-testing library can generate and shrink inputs
   for you; check the manifest and resolvable packages first). Otherwise a small seeded generator is enough.
6. **Make it deterministic and bounded.** Seeded generator with the seed written in the test, a fixed
   iteration budget, no clock or network. A failure message prints the seed and the offending input.
7. **Shrink and promote.** Reduce a failing input by removing pieces while it still fails, then keep it
   as an ordinary regression test named after the spec rule it protects. Decide what it is: the code
   violating a rule (a defect), or the spec saying nothing (a **spec smell**, reported and never pinned).
8. **Measure the value.** Run it through the gates. If it adds no coverage and kills no mutant, drop it:
   a fuzz test that changes nothing is cost without evidence.

## Rationale format

`fuzz: <strategy> on <unit>; oracle: <robustness|property X|differential>; seed S; budget N`.

## Antipatterns

- Claiming correctness from "it did not crash" when the spec says more than that.
- Unseeded randomness in a committed test: it turns into a flaky test.
- An unbounded loop, or a budget so large it slows the suite.
- Boolean fitness.
- Mutating so aggressively that every candidate is rejected at the first validation.
- Committing a corpus of thousands of generated inputs.
- Fuzzing code that has real side effects without `test-doubles`.
