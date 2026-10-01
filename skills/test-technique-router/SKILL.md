---
name: test-technique-router
description: Choose which black-box test-design techniques (equivalence partitioning, boundary values, decision table, state transition, pairwise) fit a unit, based on the shape of its inferred specification. Use before designing tests for any function, class or module, in any language.
---

# Router: which technique for which unit

Input: the **inferred specification** of the unit (see `characterization-testing`). Decide by the spec's
shape, not by reading the branches of the source.

## Rules

| Shape of the unit | Technique |
|---|---|
| Ordered inputs with thresholds or ranges (numbers, lengths, dates, versions) | `equivalence-partitioning` **and** `boundary-value-analysis`, always together |
| Divisible domain without thresholds (strings, collections, types, enums) | `equivalence-partitioning` alone |
| Output depends on combinations of boolean conditions | `decision-table` |
| Mutable state that persists across calls | `state-transition` |
| Three or more independent parameters or options, several value classes each, full product too large | `combinatorial-testing` (pairwise). If inputs are only booleans and the exact combination matters, prefer `decision-table` |
| None of the above (trivial constructor, constant, passthrough getter) | one minimal case; do not invent a technique to justify more tests |

Techniques compose: a stateful class with numeric thresholds typically needs three.

## Mandatory declaration

Write down, before any test exists:

- **used**: each chosen technique and the rule above that justifies it.
- **discarded**: each rejected technique with a concrete reason ("state-transition discarded: no state
  survives between calls").

The declaration exists so a reviewer can disagree with the routing, not only with the tests.

## Re-routing

Routing is not a commitment. If the spec changes (a new iteration, a reset in `mutation-feedback-loop`),
evaluate the rules again on the current spec.
