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
- The JavaScript adapter does not sample: on a timeout it returns an error, not a partial score.

## Roadmap

1. Adapters for Java (JUnit, JaCoCo, PIT) and Go; a Jest runner and TypeScript smells for JavaScript.
2. Property-based testing skill and metamorphic relations, for units where examples are weak.
3. Golden-file adapter tests so the JSON contract cannot drift silently.
