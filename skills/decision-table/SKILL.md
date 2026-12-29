---
name: decision-table
description: Enumerate combinations of boolean conditions and derive one test per surviving column. Use when output depends on two or more interacting conditions (compound ifs, crossed elif chains, feature flags).
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Decision table

## When it applies

The output depends on combinations of two or more boolean conditions (`a and not b`, crossed `elif`
chains, configuration flags). With a single condition, partition plus boundaries is enough.

## Procedure

1. List the n conditions from the spec with short names (C1, C2, …).
2. Enumerate the 2ⁿ combinations. If n > 4, group related conditions or keep only those the spec calls
   relevant, and state that as an assumption.
3. Mark impossible combinations (mutually contradictory conditions).
4. Assign each column its expected action **from the spec**, not from the code.
5. Collapse columns with identical outcomes using "don't care" (`-`).
6. Derive one test per surviving column.
7. Combinations the code does not handle explicitly, or where the spec is silent, are not pinned with an
   assert: report them as spec smells.

## Rationale format

`rule Rn: <conditions> → <expected action>`, plus the column id from the table.

## Antipatterns

- Testing only the all-true combination.
- One test per code branch instead of per table column.
- Enumerating the combinations and then not deriving a test for every surviving column.
