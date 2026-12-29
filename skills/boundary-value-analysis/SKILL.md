---
name: boundary-value-analysis
description: Test the exact edges of ordered inputs (thresholds, ranges, length limits) with the boundary value and its adjacent neighbor. Use whenever the spec declares a threshold; always paired with equivalence-partitioning.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Boundary value analysis

## When it applies

The spec declares thresholds or ordered ranges on an input: `x > 10`, `0 <= n < len`, `score >= 17`,
minimum and maximum lengths. Always used together with `equivalence-partitioning`. No thresholds, no
technique.

## Procedure

1. List every boundary between ordered partitions in the spec, with its expression (`x >= 17`).
2. For each boundary generate the pair `(limit, limit ± ε)`: the value on the boundary and its neighbor on
   the other side (two-value approach).
3. Choose ε deliberately: 1 for integers; for floats, the smallest step the spec treats as distinguishable
   (0.01 for two-decimal data). Never an unexplained magic literal.
4. Decide **from the spec, not the code**, which side owns the limit (included or excluded). If the spec's
   words and the code disagree, do not pin it with an assert: record it as a spec smell (see
   `characterization-testing`).
5. One test per value, or one parameterized test covering both sides of each boundary.
6. **Close the gaps the adapter reports.** If its `gates` include `boundaries`, every entry in `unexercised` is a
   comparison no test reached at the exact limit; `nearest` shows the closest attempt.
   - Take the **input** from the entry and the **expected result** from the spec, as in step 4. If the spec does not
     say who owns the limit, that is the spec smell to report, and the entry stays open.
   - Some limits cannot be reached, or give the same result on both sides. Name the reason; do not force a test.
   - `runs: 0` is a comparison that never ran: usually the second half of an `or` or `and` that always short-circuits.

## Rationale format

`boundary: <expression> at <value>, side <lower|upper>`, plus the spec rule `Rn` and how ε was chosen.

## Antipatterns

- Testing only partition interiors.
- Testing the same limit twice from the same side.
- An arbitrary ε (0.0001) with no justification.
- Deciding the owning side by reading the code's operator instead of the spec.
