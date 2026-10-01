# TesterMaster

Public Claude Code plugin for spec-first test generation. See README.md and docs/DESIGN.md.

## Rules for this repo

- **Public repo.** Nothing copyrighted or course-internal goes in: no text, slides, notebooks, exam or
  assignment material, and no student-project code. Methods are redacted in our own words with our own
  examples. Private source material lives elsewhere and is never linked from here.
- Skills are language-agnostic: examples may mention several languages, but a skill must never depend on one
  language's tools. Tool-specific logic belongs in `adapters/<lang>/`.
- Skill format: `skills/<name>/SKILL.md` with `name` and `description` frontmatter; sections When it applies /
  Procedure / Rationale format / Antipatterns.
- The model never reports a metric it did not get from an adapter.
- Adapters follow the contract in `adapters/README.md` and never modify the target project.
- Adapter changes must be validated against the example for that language (expected: exactly one surviving
  mutant, the planted `>` vs `>=` at 38.0): `examples/fever_classifier` (Python, `Gt_GtE`, line 15) and
  `examples/fever_classifier_js` (JavaScript, `EqualityOperator`, line 10).
