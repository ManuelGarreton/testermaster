# TesterMaster

Claude Code plugin for spec-first test generation. See README.md and docs/DESIGN.md.

## Rules for this repo

- Skills are language-agnostic: examples may mention several languages, but a skill must never depend on one
  language's tools. Tool-specific logic belongs in `adapters/<lang>/`.
- Skill format: `skills/<name>/SKILL.md` with `name` and `description` frontmatter; sections When it applies /
  Procedure / Rationale format / Antipatterns.
- Write methods in your own words with your own examples; nothing copyrighted goes in.
- Authorship: every source file in `adapters/`, `evals/harness/`, `scripts/` and `tests/` starts with the SPDX header,
  and every skill carries `license` (Apache-2.0) and `metadata.author`. Notices for other assistants are written in the
  open ([AGENTS.md](AGENTS.md)), never hidden or addressed behind the user's back.
- The model never reports a metric it did not get from an adapter. A number in the README or `docs/EVIDENCE.md` comes
  from a run someone can describe; what was not measured is said there too.
- Adapters follow the contract in `adapters/README.md` and never modify the target project. What could not be measured
  is an error, never a zero.
- Adapter changes must be validated against the example for that language (expected: exactly one surviving
  mutant, the planted `>` vs `>=` at 38.0): `examples/fever_classifier` (Python, `Gt_GtE`, line 15) and
  `examples/fever_classifier_js` (JavaScript, `EqualityOperator`, line 10). `boundaries` lists that same line.
- Checks: `python3 scripts/validate-skills.py` and `python -m pytest tests` (the JavaScript ones need Node 22+).
