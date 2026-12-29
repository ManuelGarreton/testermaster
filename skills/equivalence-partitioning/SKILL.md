---
name: equivalence-partitioning
description: Derive test cases by splitting each input domain into classes the unit must treat identically, with one representative per class, including invalid classes. Use for any unit with inputs whose domain can be divided (ranges, strings, collections, types).
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Equivalence partitioning

## When it applies

The unit takes parameters (or reads attributes) whose domain splits into classes where behavior should be
the same: numeric ranges, string shapes (empty, whitespace, mixed case), collections (empty, one, many),
types. If there is no relevant input domain (a constant, a parameterless getter), skip it.

## Procedure

1. For each input in the spec, list the **valid** classes according to the business rules.
2. Consult `references/edge-classes.md` for classes people forget (whitespace-only text, leap days,
   duplicates, oversized files…) and keep the ones the unit can plausibly receive.
   Add **invalid** classes even if the spec is silent: out of range, wrong type, null/none, empty. If the
   code mishandles them, pin the observed behavior (exception or otherwise) only when the spec declares it
   as intent; otherwise assert nothing.
3. Pick one representative per class and say why it is typical. Not a boundary: boundaries belong to
   `boundary-value-analysis`.
4. Valid representatives may be combined in one case. Invalid representatives are tested **one at a time**,
   so one failure cannot mask another.
5. One test per case. Cases that differ only in data go in a parameterized test (table-driven in Go,
   `it.each` in Jest, `@ParameterizedTest` in JUnit, `parametrize` in pytest).

## Rationale format

In the test's docstring or comment: `partition: <variable> ∈ <description>`, the spec rule it backs
(`Rn`), and one line on why this representative.

## Antipatterns

- Two tests landing in the same partition.
- Representatives that are boundaries, presented as partitioning.
- Two invalid inputs in one case.
- A valid class left untested because "it is obvious".
