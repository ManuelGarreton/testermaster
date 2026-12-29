---
name: bug-fix-testing
description: Turn a defect (from a spec smell, a fuzz counterexample, a user report) into a reproduction test that fails for the right reason, then verify a fix with ordered gates, including that reverting the fix makes the test fail again. Use when a bug is found, when a fix is proposed or applied, or when promoting a counterexample to a regression test.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Bug-fix testing

A fix without a test that failed first is a guess. A test that never failed proves nothing about the bug.

## When it applies

A defect has been identified: a confirmed spec smell, a counterexample from `fuzz-testing` or
`property-based-testing`, or a report. The agent writes tests only. A fix is applied by the user or
another tool, and this skill verifies it.

## Procedure

1. **State the violated rule in one sentence.** "A discount never makes a total negative." If you cannot
   write the sentence, the defect is not understood yet.
2. **Write the smallest reproduction test.** Run it on the current code and read the failure. It must fail
   *for the stated reason*: an import error or a bad fixture is a broken test, not a reproduction.
3. **Keep the suite measurable while the bug exists.** Mark the test as an expected failure with the
   framework's own mechanism, strict where available (`xfail`, `test.fails`, `@Disabled` with a reason),
   so the baseline stays green. A strict marker fails once the bug is fixed, which prompts removing it.
4. **Verify the fix, in order. A failure at any gate rejects the fix:**
   1. *Reproduction closes*: the marker is removed and the test passes.
   2. *Reverting reopens*: undo the fix (or run the mutation that undoes it) and the test fails again. A
      test that passes either way is not protecting anything.
   3. *Bypass review*: try other members of the same input class: neighboring boundary values, another
      encoding, an empty or very long variant, each sibling call site of the changed helper.
   4. *Behavior preserved*: the rest of the suite is green, and legitimate inputs through the same code
      still work. Record which tests passed **before** the change and compare against that list afterwards:
      a test that passed and now fails is a regression, even when the target test is green.
   5. *Measured*: the fixed lines are covered and no new survivor appears on them.
5. **Pin the cause, not the symptom.** A fix that suppresses the visible error (a default that hides a
   missing key, a catch that swallows the exception) passes a test that only checks the symptom. Add a
   second input that violates the same rule through a different path; if the fix does not cover it, it
   treated the symptom.
6. **Name the test after the rule**, not the ticket number.
7. **Do not drop what you cannot reproduce.** Record it as *open* with what was tried. Open is a
   legitimate outcome; a quietly closed report is how real defects are missed.

## Rationale format

`bug: rule "<sentence>"; repro: <test>; fails-before: yes; fails-when-reverted: yes|not checked; variants tried: <list>`.

## Antipatterns

- A fix with no test, or a test written after the fix that never saw the bug.
- A reproduction that fails for an unrelated reason.
- A fix that special-cases the one reported input.
- Asserting the symptom text instead of the violated rule.
- Accepting a fix because the one reported input passes, without a second input from the same class.
- Bundling unrelated cleanup into the fix and the test.
