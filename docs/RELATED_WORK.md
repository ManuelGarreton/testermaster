# Related work

Projects reviewed while designing TesterMaster, what each offers, and what was taken. **Nothing was copied.**
Where a license is ShareAlike or copyleft, only ideas were used, rewritten from scratch.

## Closest neighbors

| Project | License | What it offers | What we took |
|---|---|---|---|
| [Trail of Bits skills](https://github.com/trailofbits/skills): mutation-testing, property-based-testing, spec-to-code-compliance, differential-review, testing-handbook | CC BY-SA 4.0 (ShareAlike: ideas only) | Mutation campaigns, a property catalog, fuzzing handbook, independent refutation of findings | Strength ordering of properties; the two ways a property asserts nothing (tautology, vacuity); refutation by agents that did not author the finding; classify by risk, not by size; "rationalizations to refuse" tables |
| [Strix](https://github.com/usestrix/strix) | Apache-2.0 | Autonomous pentesting agents with a skills system | Closure states with a named justification, counterevidence discipline, ordered gates to verify a fix, diff-scoped review, severity calibration |
| [alirezarezvani/claude-skills](https://github.com/alirezarezvani/claude-skills) | MIT | 380 skills incl. tdd-guide, senior-qa, api-test-suite-builder, adversarial-reviewer, skill-tester | Authorization and validation matrices for endpoints; hostile-reviewer personas (backlog); structural validation of skills |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | MIT | Engineering skills incl. test-driven-development | The "prove it" order for bug fixes; test sizes by resources; state over interaction verification |
| [wshobson/agents](https://github.com/wshobson/agents) | MIT | Plugin marketplace with per-language testing patterns | Confirms the demand for per-framework idiom references (backlog) |
| [anthropics/skills](https://github.com/anthropics/skills) | see repo | Reference skills incl. webapp-testing | Look at the page before acting; skill authoring conventions |

## Research

- Meta, *Automated Unit Test Improvement using Large Language Models at Meta* (FSE 2024 companion): keep a
  generated test only if it builds, passes reliably and improves coverage.
- Meta, *Mutation-Guided LLM-based Test Generation at Meta* (FSE 2025): generate tests to kill specific
  mutants; filter flaky tests and equivalent mutants.
- *Test Smells in LLM-Generated Unit Tests* (arXiv 2410.10628).
- Dhulipala et al., *Planning to Guide LLM for Code Coverage Prediction* (FORGE 2024).
- Hora, *Predicting Test Results without Execution* (FSE 2024, Ideas, Visions and Reflections).

## Resource lists that fed the edge-case catalog and the reading list

| Project | License | Use |
|---|---|---|
| [goldbergyoni/javascript-testing-best-practices](https://github.com/goldbergyoni/javascript-testing-best-practices) | MIT | The five outcomes of an operation; component tests; per-test data |
| [big-list-of-naughty-strings](https://github.com/minimaxir/big-list-of-naughty-strings) | MIT | Inspired the text classes in `edge-classes.md` |
| [Manual_Testing](https://github.com/mfaisalkhatri/Manual_Testing) | Apache-2.0 | Field-level validation checklists inspired the field classes |
| [software-testing-resource-pack](https://github.com/LukaszLapaj/software-testing-resource-pack) | see repo | File-type edge cases (empty, huge, odd names, expansion bombs) |
| [How They Test](https://github.com/abhivaikar/howtheytest) | CC0 | Reading list of how companies test |
| [awesome-ai-testing](https://github.com/tugkanboz/awesome-ai-testing) | CC0 | Map of AI-assisted testing tools |
| [awesome-testing](https://github.com/brandonhimpfen/awesome-testing), [awesome-test-automation](https://github.com/atinfo/awesome-test-automation), [performance_testing](https://github.com/mgasiorowski/performance_testing), [awesome-quality-assurance-roadmap](https://github.com/fityanos/awesome-quality-assurance-roadmap) | various | Link collections; they showed the gaps in accessibility, performance and contract testing |

## Tools worth wrapping in adapters

Wrapped, not reimplemented: see "Boundary check" in [DESIGN.md](DESIGN.md) for when a tool of our own is justified.

Mutation: Stryker, PIT, mutmut, cargo-mutants. Properties: Hypothesis, fast-check. Search-based
generation: Pynguin, EvoSuite. API: Schemathesis. Integration: Testcontainers. Load: k6. Accessibility:
axe-core. Security (dynamic): OWASP ZAP and autonomous pentest tools as a complementary CI layer.
