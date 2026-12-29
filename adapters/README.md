# Language adapters

The skills in `skills/` are language-agnostic. Measurement is not: running tests, collecting coverage and
mutating code need each language's tools. An **adapter** is a directory `adapters/<language>/` that
wraps those tools behind one contract, so the agent reads the same JSON whatever the stack.

| Adapter | Status | Tools |
|---|---|---|
| [`python/`](python/) | working | pytest, coverage.py, Cosmic Ray |
| [`javascript/`](javascript/) | working (Vitest) | Vitest, V8 coverage, Stryker |
| `java/` | planned | JUnit, JaCoCo, PIT |
| `go/` | planned | `go test -cover`, go-mutesting |

## Contract

Each adapter provides two executables, run from the repository being tested. Both print **one JSON
document on stdout** and send logs to stderr. The target project is never modified: adapters work on a
temporary copy, or on the sandbox copy a mutation tool makes itself, because mutation rewrites source
files in place. Executables are named `gates` and `smells` in the language's own idiom
(`gates.py`, `gates.mjs`).

### `gates` — baseline, coverage, boundaries, mutation

Inputs: the target source file, the test file, and optional flags (`--skip-mutation`,
`--time-budget <seconds>`, `--project-root <dir>`, `--repeat <n>`).

```json
{
  "language": "python",
  "target": "src/pricing.py",
  "tests": "tests/test_pricing.py",
  "baseline": {"passed": true, "tests": 12, "failed": [], "output_tail": "",
               "stability": {"runs": 3, "passes": 3, "stable": true, "failed": []}},
  "coverage": {
    "line": 0.91,
    "branch": 0.80,
    "uncovered_lines": [42, 43],
    "missing_branches": [[17, 20]]
  },
  "boundaries": {
    "total": 9,
    "unexercised": [
      {"line": 17, "expression": "units > 10", "runs": 6, "nearest": ["12", "10"]}
    ]
  },
  "mutation": {
    "score": 0.74,
    "total": 58,
    "killed": 43,
    "survived": 15,
    "sampled": false,
    "survivors": [
      {"key": "pricing:ReplaceComparisonOperator_Eq_Gt:0:17", "operator": "ReplaceComparisonOperator_Eq_Gt",
       "line": 17, "diff": "--- ...\n+++ ..."}
    ]
  },
  "seconds": 41.3
}
```

Rules:

- `missing_branches` holds adapter-specific location pairs; see each adapter's README.
- Fractions are in [0, 1]. `mutation.score = killed / total` where timeouts count as killed.
- If the baseline fails, `coverage`, `boundaries` and `mutation` are `null`: a red suite is not measured.
- `boundaries` (optional, Python only today) lists the ordered comparisons whose two sides were never equal while the
  suite ran. Swapping `>` for `>=` changes nothing there, so each entry is a boundary mutant certain to survive, found
  in one run instead of one per mutant. `nearest` is the closest pair of values seen and is absent when there is no
  distance between them; `runs: 0` means the comparison never ran. An empty list says every limit was reached, **not**
  that a test checks the result there: only mutation shows that. An adapter without the field leaves it out, and the
  agent says it is unmeasured.
- `--repeat n` runs the baseline `n` times and adds `baseline.stability`. If any run differs, the suite is
  **flaky**: `baseline.passed` becomes `false` and nothing else is measured. Runs after the first use other
  time zones (`UTC`, `Pacific/Kiritimati`, `America/Los_Angeles`), so a test that only passes in the author's
  zone is caught; `stability.failed_in` names the zone that broke it. `runs` may be lower than
  requested when the time budget ran out. Without `--repeat`, `stability` is absent and the agent must
  say stability is unmeasured. Passing every repeat does not prove determinism: a test that fails 1 run
  in 20 can pass 3 repeats. Treat `--repeat` as a filter, and remove sources of nondeterminism
  (see `test-smells`) instead of relying on it.
- A mutant `key` is stable across runs while the source is unchanged (module, operator, position) so the
  agent can track the same survivor between iterations.
- The suite runs with the support files around it (`conftest.py`, helpers, data) and the project's own test
  settings. Target and tests must live inside the project root.
- Whatever could not be measured is an error, never a zero: return `"mutation": {"error": "<reason>"}` or
  `"coverage": {"error": "<reason>"}` (same for `boundaries`) when a tool is missing or incompatible, when the budget ended before
  any mutant ran, or when the suite never touches the target. A wrong score is worse than none.
- Runs may overlap in the same project (parallel agents): temporary files need a name unique to each run.
- `mutation.sampled: true` when the time budget forced a seeded subset; the report must say so.

### `smells` — mechanical first pass over a suite

Input: a test file or directory. Output:

```json
{"language": "python", "findings": [
  {"smell": "conditional-logic", "test": "test_deposits", "line": 12, "detail": "for loop in test body", "confidence": "low"}
]}
```

Smell identifiers match the catalog in `skills/test-smells/SKILL.md`. `confidence` (`high` or `low`, optional) says
how often the pattern is a real problem; `low` hits are listed for completeness and triaged last. On a 100-file
real suite, an early version without it produced mostly noise, so adapters should set it. An adapter reports only what it can
detect reliably; the skill covers the rest by review.

Fixtures for regressions live in `adapters/<lang>/fixtures/`. `adapters/python/fixtures/absolute_import`
is a package whose modules import their siblings by package name; the baseline must pass on it (the
workspace copy keeps the project directory name, so the package stays importable).

The adapters' own tests are in `tests/`. CI runs them on every push. Locally:

```bash
pip install -r tests/requirements.txt
npm ci --prefix adapters/javascript && npm ci --prefix examples/fever_classifier_js   # Node 22+
python -m pytest tests
```

Without Node 22+ or those installs, the JavaScript tests are skipped.

## Adding a language

1. Create `adapters/<lang>/` with `gates` and `smells` honoring the contract above.
2. Add a `requirements`/setup note stating the exact tool versions you validated against.
3. Detect missing tools and exit with a clear message and a non-zero code, never a stack trace.
4. Add a toy target under `examples/` with a known planted defect.
