---
name: property-based-testing
description: Write tests that assert a rule over a whole input domain and let a generator hunt for counterexamples, choosing the strongest property the code supports and avoiding properties that assert nothing. Use for encode/decode pairs, parsers, normalizers, validators, sorting and ordering, numeric code and data structures, in any language with a property-testing library.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Property-based testing

An example test checks one point. A **property** states a rule that must hold for every valid input, and
a generator searches for an input that breaks it. The trade pays off when the code has an algebraic
shape. Without one, example tests are the right tool, and saying so is a valid result.

## When it applies

The unit has at least one of the shapes below. A calculation buried inside I/O often has one too: report
the missing seam as a testability finding (the target is never edited) and test the pure part through
`test-doubles`.

## Procedure

1. **Find the shape:**

   | Property | Rule | Typical units |
   |---|---|---|
   | Round trip | `decode(encode(x)) == x` | serializers, converters |
   | Inverse | `undo(do(x)) == x` | compress/expand, encrypt/decrypt |
   | Oracle | `fast(x) == simple(x)` | optimized or rewritten code |
   | Idempotence | `f(f(x)) == f(x)` | normalizers, formatters, deduplication |
   | Invariant | a fact holds before and after | transformations, state updates |
   | Cheap check | `is_sorted(sort(x))` | algorithms with a simple verifier |
   | Commutative / associative / identity | `f(a,b) == f(b,a)` and so on | set and merge operations |

2. **Pick the strongest property the code supports.** Weakest to strongest: no crash, shape preserved,
   invariant, idempotence, round trip or oracle. If "no crash" is all you find, use `fuzz-testing`
   instead, or report the unit as a poor candidate.
3. **Build valid inputs in the generator.** Do not generate anything and filter. Compose generators for
   structured data, bound sizes, and seed the domain with the classes in
   `${CLAUDE_PLUGIN_ROOT}/skills/equivalence-partitioning/references/edge-classes.md`
   so edges appear every run, not by luck.
4. **Make sure the property asserts something.** Two ways it fails silently:
   - *Tautology*: the expectation recomputes the answer with the same logic as the code
     (`assert add(a, b) == a + b`). A bug both share cannot fail it.
   - *Vacuity*: a precondition filter rejects almost every input, or contradicts itself, so few or zero
     cases ran. Count the cases that actually executed.
   Mutation testing exposes both: a property that kills no mutant is suspect.
5. **Keep it reproducible.** Fixed seed or derandomized mode in the committed test, a bounded number of
   examples, and the library's shrunk counterexample printed on failure.
6. **Promote counterexamples.** Copy each shrunk failing input into an ordinary regression test named
   after the rule (`bug-fix-testing`).
7. **Check what is installed before hand-rolling anything.** Look in the package manifest, the lockfile and
   the `node_modules`/site-packages that resolve from the project, including parent directories in a
   monorepo (`fast-check`, `hypothesis`, `jqwik`, `proptest`…). Use the library you find. Writing your own
   generator because "there is no library" without having looked is a mistake that happened in practice.
8. **Dependencies are the user's call.** If the project truly has none, offer one once, naming the
   property you would write, and accept either answer. A small seeded generator is a fine fallback.

## Rationale format

`property: <name> (<kind>) on <unit>; generator: <what it builds>; examples N; seed S`.

## Antipatterns

- A property that restates the implementation.
- Rejection-heavy `assume`/filter instead of a constructive generator.
- Unseeded runs in CI.
- Using properties for logic that has exact expected values per case (use the black-box techniques).
- Counting a property test as coverage of rules it never exercises.
