---
name: boundary-value-analysis
description: Test the exact edges of ordered inputs (thresholds, ranges, length limits) with the boundary value and its adjacent neighbor. Use whenever the spec declares a threshold; always paired with equivalence-partitioning.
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

## Rationale format

`boundary: <expression> at <value>, side <lower|upper>`, plus the spec rule `Rn` and how ε was chosen.

## Antipatterns

- Testing only partition interiors.
- Testing the same limit twice from the same side.
- An arbitrary ε (0.0001) with no justification.
- Deciding the owning side by reading the code's operator instead of the spec.
