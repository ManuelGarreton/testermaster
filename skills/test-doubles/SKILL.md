---
name: test-doubles
description: Isolate a unit from slow, nondeterministic or external dependencies (network, clock, randomness, database, other services) with the right kind of test double (dummy, stub, fake, spy, mock). Use whenever the unit under test reaches outside its own deterministic, in-process logic, in any language.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Test doubles

A unit test must be fast, repeatable and independent. A dependency that touches a network, a clock, a
random source, a disk or a database breaks all three. A **test double** is a stand-in for that dependency,
controlled by the test.

## When it applies

The unit calls something it does not own and cannot control: an HTTP client, a repository, a payment
gateway, `now()`, a random generator, the filesystem, another service. If the dependency is a pure,
fast, in-process function, use the real one: replacing it only adds a place for the test to lie.

## Procedure

1. **List the dependencies** of the unit: constructor and function parameters, modules it imports and
   calls, globals, direct clock/random/network/file calls.
2. **Classify each one.** Pure and fast → keep real. Nondeterministic or external → double. Slow or
   heavy collaborator you own → fake.
3. **Find the seam.** Prefer a dependency passed in (parameter, constructor). If the code calls the
   dependency directly, use the language's patching mechanism on the test side. The target's source is
   never edited; report the missing seam as a testability finding.
4. **Pick the double by what the unit needs from the dependency:**

   | The unit needs… | Double | You assert on… |
   |---|---|---|
   | nothing; the argument is required but unused | **dummy** | the unit's result |
   | to *read* an answer (a rate, a forecast, a user) | **stub** with canned answers | the unit's result (state) |
   | consistent behavior across several calls (store, then read) | **fake**, a simplified working version such as an in-memory repository | the resulting state |
   | to *cause an effect* that nothing else exposes (an email sent, an event published) | **spy** or **mock** | the recorded interaction |

5. **Default to state verification** (assert on what the unit returns or leaves behind). Use interaction
   verification only when the call itself is a spec rule ("must notify the customer"), and cite the rule.
6. **Make the double faithful.** Take its canned data from the dependency's real contract (documented
   response, a recorded sample). Cover its failure modes too: timeout, empty result, error. Treat the
   dependency's possible responses as input partitions (`equivalence-partitioning`).
7. **Record the assumption.** A double encodes your belief about the dependency. Name that belief in the
   rationale, so a changed contract can be traced back to the tests that relied on it.

## Observing the result

Assert on behavior visible through the public interface. Reading private fields couples the test to the
implementation and breaks under a harmless refactor. Do it only as a last resort and say why.

## Rationale format

`double: <kind> for <dependency>; needs: <what the unit takes from it>; assumes: <contract claim>`, plus
the spec rule `Rn` when verifying an interaction.

## Antipatterns

- Replacing the unit under test, or its own logic, with a double.
- Doubling pure helpers "for isolation".
- Asserting call counts or argument order the spec does not require.
- A double that returns exactly what the test then asserts (the test checks itself).
- Stubbing only the happy response.
- A double with more logic than the code it stands in for.
- Letting one real network, clock or disk call through "just this once".
- Treating a green suite full of doubles as proof the pieces fit together; integration is a separate
  question.
