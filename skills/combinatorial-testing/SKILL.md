---
name: combinatorial-testing
description: Cover every pair of parameter values at least once with a small covering array instead of the full cartesian product. Use for units with three or more independent parameters or options, each with several value classes.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Combinatorial testing (pairwise)

## When it applies

Three or more parameters (options, flags, configuration) vary independently, each with several value
classes, and the full cartesian product is too big. Most interaction defects involve at most two factors,
so covering every **pair** of values once is enough. With one or two inputs the full product is already
small; with only booleans whose exact combination matters, use `decision-table`.

## Procedure

1. List the factors from the spec (F1, F2, …): every parameter that changes behavior.
2. For each factor pick values: one representative per relevant equivalence class (not boundaries; those
   belong to `boundary-value-analysis`). Keep 2 to 4 values per factor.
3. Declare constraints: combinations the spec makes impossible or invalid. Those rows are never generated.
4. Build the covering array: start with the product of the two factors with most values, then fill the
   remaining columns so each new pair appears at least once. Check no valid pair is left uncovered. A tool
   (PICT, AllPairs, ACTS) may do this; the check stays manual.
5. Give every row its expected output from the spec and derive one test per row, as a parameterized test.
6. Invalid values of a factor stay out of the array and are tested one at a time.

## Rationale format

`combination: F1=<v>, F2=<v>, …` (the array row), the spec rule that fixes the output (`Rn`), and which
new pairs the row covers.

## Antipatterns

- Running the full product when a pairwise array suffices.
- Varying one factor at a time from a base case: it never covers interactions.
- Invalid values inside the array, masking the other factors.
- Rows that violate a spec constraint, with their output pinned by an assert.
