# TesterMaster

Spec-first test generation for Claude Code. TesterMaster does not write tests by reading the `if`s of your
code. It infers a specification, derives cases with classic black-box techniques, **measures** the result
with coverage and mutation testing, and audits the suite for test smells.

> Green tests on code with no spec mean "behavior unchanged", not "behavior correct". TesterMaster says so
> in every report, and surfaces the places where code and likely intent disagree instead of freezing them
> into assertions.

## What is inside

| Part | What it does |
|---|---|
| **Skills** (language-agnostic) | Design: `test-technique-router`, `equivalence-partitioning`, `boundary-value-analysis`, `decision-table`, `state-transition`, `combinatorial-testing`, `property-based-testing`, `fuzz-testing`, `api-endpoint-testing`, `characterization-testing`. Isolation and measurement: `test-doubles`, `coverage-criteria`, `mutation-feedback-loop`. Scope and quality: `diff-scoped-testing`, `bug-fix-testing`, `test-smells`, `static-analysis-rules` |
| **Agents** | `test-designer`: infer spec → route → write → measure → iterate → audit → report. `claim-verifier`: independently tries to refute a spec smell or an equivalent-mutant claim before it reaches the report |
| **Commands** | `/gen-tests`, `/test-diff`, `/mutation-report`, `/audit-smells` |
| **Adapters** | Per-language measurement behind one JSON contract. Python and JavaScript (Vitest) work today; see [adapters/](adapters/) |

## How it works

```
source file ──▶ inferred spec ──▶ router ──▶ techniques ──▶ tests
                     │                                         │
                     └── spec smells (never asserted)          ▼
                                                    gates: baseline, coverage, mutation
                                                              │
                          surviving mutants, gaps ◀───────────┘   (reset rule if stuck)
                                                              │
                                                       smell audit ──▶ report
```

The numbers always come from the adapter, never from the model's estimate.

## Evidence

Measured on real production code, not only on the bundled examples. Honest summary: **most of the gain comes
from the measurement loop** (adapter + mutation feedback), not from the skills; the skills help a weaker model
more than a strong one; independent claim verification was right 12 times out of 12; and several skills have not
been evaluated yet. Numbers, setup and limits in [docs/EVIDENCE.md](docs/EVIDENCE.md).
The experiments can be rerun on synthetic public targets: see [evals/](evals/).

## Install

```bash
# as a Claude Code plugin (from a local checkout)
claude --plugin-dir /path/to/testermaster

# Python adapter dependencies
pip install -r adapters/python/requirements.txt

# JavaScript adapter: see adapters/javascript/README.md
```

## Quick check

```bash
cd examples/fever_classifier
python ../../adapters/python/gates.py --target fever.py --tests test_fever.py
python ../../adapters/python/smells.py test_fever_smelly.py
```

The example has a planted threshold defect (`>` where the spec needs `>=`). A good run leaves exactly one
mutant alive and reports it as a spec smell. See [examples/fever_classifier](examples/fever_classifier/)
(Python) and [examples/fever_classifier_js](examples/fever_classifier_js/) (JavaScript).

## Languages

Skills apply to any language. Measurement needs an adapter; contributions for Java and Go are
welcome (contract and checklist in [adapters/README.md](adapters/README.md)). Without an adapter the agent
still designs tests, but reports them as unmeasured.

## Design

See [docs/DESIGN.md](docs/DESIGN.md) for the reasoning behind each decision and the known limits.

## License

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
