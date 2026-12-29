---
name: test-smells
description: Detect and refactor test smells (assertion roulette, conditional logic, duplicate asserts, magic numbers, assertion-free tests, nondeterminism, interdependence, over-mocking) in a test suite in any language. Use when writing, reviewing or auditing tests, and on every suite TesterMaster generates.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Test smells

A test smell is a pattern that makes a test harder to trust, read or maintain. Findings are **heuristics**:
a hit means "review this", not "this is wrong". Apply the catalog by judgment; a language adapter's
`smells` script gives a mechanical first pass.

## Catalog

| Smell | Symptom | Why it hurts | Refactor |
|---|---|---|---|
| **Assertion roulette** | Several assertions without messages in one test | A failure does not say which check broke | One behavior per test, or a message on each assertion |
| **Conditional test logic** | `if`, loops, `switch` inside a test | Hides which scenarios actually run; the test can pass without checking | Straight-line steps; parameterized tests for independent scenarios |
| **Duplicate assert** | The identical assertion twice | Adds cost, no information | Delete the copy |
| **Magic number / literal** | Unexplained literal in the expected value | Reader cannot tell why 125 is right | Name inputs and derive the expectation (`expected = initial + deposit`) |
| **Assertion-free / empty test** | Runs code, checks nothing (or `assert True`) | Passes forever, covers lines, kills no mutants | Assert an observable result or the expected failure |
| **Nondeterminism** | Sleep, wall clock, random, network, filesystem order | Flaky; fails off the author's machine | Inject clock and randomness, fake I/O, seed |
| **Test interdependence** | Test needs state another test left, or a specific order | Breaks under reordering or parallel runs | Build all state inside the test or a fresh fixture |
| **Eager test** | One test exercises many unrelated behaviors | A failure is ambiguous; names lie | Split by behavior |
| **Mystery guest** | Depends on a file, env var or database row not visible in the test | Cannot be understood or reproduced locally | Create the resource in the test or fixture, visibly |
| **Over-mocking / mocking the unit** | The unit under test, or all of its logic, is replaced by a double | The test verifies the mock | Mock only boundaries (I/O, other services); see `test-doubles` |
| **Tautological oracle** | Expected value computed with the same logic as the code | Passes whatever the code does | Hand-derived expected values from the spec |
| **Swallowed failure** | `try/except` or `catch` around the act step with no assertion on the error | Hides real failures | Assert the exception explicitly or let it propagate |
| **Ignored test** | Skipped or disabled without a reason or an owner | Dead weight, false confidence | Fix, delete, or document the reason |

## Procedure: audit

1. Run the adapter's `smells` script if one exists for the language (JSON findings with `smell`, `test`,
   `line`, and `confidence`). Triage `high` first. Treat `low` as a prompt to glance, not a defect: expected
   values written as literals, a loop over a data table or `Date.now()` as a base for relative test data are
   usually fine.
2. Read the suite with the catalog open and add what the script cannot see (mystery guest, eager test, and
   most tautological oracles: scripts recognize one form, `deposit(order) == price(order) * 0.1`).
3. For each finding give a verdict: **fix**, **accept** (with reason) or **false positive**.
4. Refactor without changing what the suite covers: re-run the gates before and after. Coverage and
   mutation score must not drop; if they do, the refactor lost a case.

## Rules when generating tests

- Each test has a single purpose and a name that states the behavior.
- Arrange–act–assert, visibly separated; no logic in the test body.
- Inputs and expected values have names; derive the expectation from the spec rule, not from running the code.
- No clocks, randomness, network or filesystem unless injected or faked.
- Every test asserts something observable.

## Generated suites need this most

Published studies of LLM-written unit tests find smells such as assertion roulette and magic numbers
throughout, and show that the prompting strategy changes how many appear. A test that compiles and
passes says little about its quality. Audit every generated suite, and check these two smells first.

## Heuristics have false positives

A loop that builds fixture data outside the assertion path, or a literal that is itself the spec's
documented constant (`0` for an empty list), is usually fine. Record these as accepted with a reason; do
not contort tests to silence a tool.
