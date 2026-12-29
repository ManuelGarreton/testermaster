---
name: characterization-testing
description: Write tests for code that has no specification by first inferring a spec, deriving cases from it, and reporting spec smells instead of pinning suspicious behavior. Use when asked to generate tests for existing code without requirements or docs.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Characterization testing with an inferred spec

Without a specification, tests only record what the code does today. That is a legitimate goal
(regression safety), but it must not be confused with proving correctness. This skill keeps the two
apart: tests are derived from an **inferred spec**, not copied from the branches of the code.

## Procedure

1. **Infer the spec before writing any test.** Produce:
   - purpose of the unit in one or two sentences;
   - an input table: name, type, domain, thresholds;
   - numbered rules `R1…Rn` with their thresholds and expected outputs per case;
   - `assumptions`: what you could not determine from the code, docs, names or call sites.
2. **Route** with `test-technique-router`, declaring the discarded techniques too.
3. **Derive one test per case** with the chosen techniques. Each test's rationale cites the rule `Rn` and the
   technique.
4. **Report spec smells** instead of asserting them. A spec smell is anything where the code and the most
   plausible intent disagree or are undetermined:
   - asymmetric thresholds (`> 38.0` where `>= 38.0` is the natural reading);
   - unreachable branches or dead conditions;
   - `>` vs `>=` inconsistent across sibling checks;
   - input combinations the code does not handle and the spec does not mention;
   - behavior that depends on a hidden global or on ordering.

   Each smell has: `id`, `severity` (low | medium | high), `location`, `reasoning`. **Never pin a smell
   with an assert**: doing so freezes a probable bug into the suite.

   Close each smell in exactly one state: **confirmed** (the code and the most plausible intent clearly
   disagree), **ruled out** (you can name the evidence of intent: a doc, a caller, a comment, a sibling
   rule that fixes the meaning), or **open** (plausible, neither confirmed nor ruled out). Open smells
   stay in the report; do not drop one because it is uncomfortable.

   Severity is a conclusion, set after the smell is verified, and rated on what you can show:
   *high* = a wrong result on a main path, or one involving money, security or data loss;
   *medium* = wrong at a boundary or for a rare input; *low* = ambiguity or inconsistency without a
   demonstrated wrong result. Rate the weakness you can show, not the worst case you can imagine.
5. State plainly in the final report that these are characterization tests: green means "behavior
   unchanged", not "behavior correct".

## Where the spec comes from, in order of trust

1. Docs, docstrings, types, README, tests already in the repo.
2. Call sites: how the rest of the code uses the unit.
3. Names and structure.
4. The branches of the unit itself, last, because deriving tests from them only re-states the code.

## Antipatterns

- Writing tests straight from the `if` structure ("one test per branch") and calling it design.
- Asserting a value just because the code returns it, when the inferred rule says otherwise.
- Dropping a spec smell because it would make a test fail. It is the most valuable output.
- Inventing a rule to justify a test the spec cannot support.
