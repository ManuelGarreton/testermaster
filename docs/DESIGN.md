# Design

## Principles

1. **Spec before tests.** Code without a spec has no oracle. Inferring one first, with stated assumptions,
   separates "what the code does" from "what it should do", and the gap between them is the most valuable
   output.
2. **Knowledge and measurement are separate.** Skills carry methods and are language-agnostic. Adapters carry
   tools and are per-language. The model never produces a metric.
3. **Techniques are chosen, and the choice is declared.** The router forces a written justification for what
   was used and what was discarded, so a reviewer can contest the routing.
4. **Do not overfit to the mutation tool.** A survivor is killed by the test the spec required, or it is
   declared equivalent with a reason, or it stays. Asserting an implementation detail to raise a number is
   rejected.
5. **Spec smells are reported, never asserted.** Pinning a probable defect makes the suite defend it.
6. **Never touch the target.** Mutation rewrites sources in place; adapters work on a temporary copy.

7. **Claims are verified independently.** A model that checks its own conclusion tends to confirm it. The
   claims that reach the report (spec smells, equivalent-mutant declarations) are sent to a separate agent
   that sees only the claim and the code, and each ends in `confirmed`, `refuted` or `inconclusive`, never
   in a quiet drop.
8. **Tests earn their place.** An added test stays only if it passes stably and either adds measurable
   evidence (a newly covered branch, a newly killed mutant) or cites a spec rule.
9. **Open is a result.** Survivors, spec smells and unreproduced defects close as confirmed, ruled out
   with a named reason, or open. Open items are listed, not tidied away.

## Evidence behind these choices

- Meta reported that its LLM test-improvement tool keeps a generated test only if it builds, passes
  reliably and measurably raises coverage (TestGen-LLM, FSE 2024 companion), and that its mutation-guided
  follow-up (ACH, FSE 2025) would have discarded about half of the tests a line-coverage-only approach
  accepted. That motivates the stability and value gates.
- Studies of LLM-written unit tests find recurring smells, notably assertion roulette and magic numbers,
  strongly influenced by the prompting strategy ("Test Smells in LLM-Generated Unit Tests", arXiv
  2410.10628). A generated test that compiles and passes says little about its quality, hence the audit step.
- LLMs predict code coverage only partially: the best plan-based prompting reported 55% exact matches
  (Dhulipala et al., FORGE 2024). Hence the rule that every number comes from an adapter.
- The same model that writes code often writes tests that share its errors, which is why the spec is
  inferred first and why claims are verified by a separate context.

See [RELATED_WORK.md](RELATED_WORK.md) for the projects reviewed and what was taken from each.

## Components and boundaries

```
skills/      what to do          (no tools, no language)
agents/      in what order       (orchestration as instructions)
commands/    entry points
adapters/    how to measure      (contract: adapters/README.md)
```

The agent is instructions, not a program. Claude is the loop; the adapters are the only code that runs.
That keeps the repository small and avoids shipping an orchestrator that must track a model API.

## Measurement contract

One JSON per run (baseline, coverage, mutation) so the agent reads the same shape for any stack. Mutant
keys are stable across runs so a survivor can be followed between iterations. A red baseline suppresses
coverage and mutation: measuring a failing suite is noise.

## The reset rule

Iterating on the same context can lock the model into a wrong spec: the same survivor reappears, or
mutants killed stop rising. The rule in `mutation-feedback-loop` drops spec, rationales and past attempts,
keeps the validated suite as a floor, and re-infers once. One reset per target keeps it bounded.

## Boundary check

Boundary mutants were the most common survivors in our own measurements, and mutation testing finds them the expensive
way: one run of the suite per mutant. `>` and `>=` differ only when both sides are equal, so it is enough to watch every
ordered comparison during one run and list those that never saw equal sides. It is a small tool of our own (under 200
lines) because the mutation tools we wrap do not offer it. The rule for the rest stands: wrap mature tools, build only what
is small, missing and measurable.

It cannot replace mutation. Reaching the limit does not prove that a test checks the result, and it says nothing about
other kinds of mutants.

## Test smells

Smells are heuristics. The catalog is language-agnostic and lives in a skill; an adapter implements only
what it can detect reliably (the Python one uses the AST). Findings get a verdict, because a mechanical hit
is a prompt to review, not a defect. Refactoring must keep coverage and mutation score: that is what makes
a smell fix safe.

## Known limits

- Characterization tests do not prove correctness. If the spec inference is wrong, the tests are
  confidently wrong.
- Mutation testing is slow; the Python adapter honors a time budget and reports whether it sampled.
- Equivalent mutants cannot be decided mechanically; declarations rely on the model's reasoning and are
  reported next to the unadjusted score.
- Only the Python and JavaScript (Vitest) adapters exist. Other languages get the method but not the
  measurement.
- Mutation tooling is version-sensitive. The Python adapter was validated with cosmic-ray 8.7, coverage 7.16
  and pytest 9.1; the JavaScript one with vitest 4.1, @stryker-mutator/core 10.0 and Node 24. With
  vitest 5 Stryker silently marks everything as surviving, so the adapter refuses to report a score.
- The boundary check exists only for Python, and does not see comparisons that run in another process.
- The JavaScript adapter does not sample: on a timeout it returns an error, not a partial score.

## Roadmap

1. Adapters for Java (JUnit, JaCoCo, PIT) and Go; a Jest runner for JavaScript.
   Mutation back-ends worth wrapping: PIT (JVM), mutmut (Python), cargo-mutants (Rust), Stryker (JS, .NET).
2. The boundary check for JavaScript, and an evaluation of whether it changes the suites an agent writes.
3. Golden-file adapter tests so the JSON contract cannot drift silently. `tests/` checks behavior, not the
   whole document.
4. Harder targets and repeated runs in `evals/`: today it is one run per cell, and several targets are at the
   ceiling.
5. Skills for end-to-end and UI tests (stable locators, waiting, flaky triage), accessibility and
   performance checks, and per-framework idiom references.
6. An adversarial suite reviewer: independent personas that try to break the code while keeping the
   generated tests green.
