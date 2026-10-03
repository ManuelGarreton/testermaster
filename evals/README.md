# Evals

Reproducible experiments that measure whether TesterMaster (or any test-writing agent) writes better
suites. The targets are **synthetic and public**: nothing here depends on private code, so anyone can rerun
the numbers in [docs/EVIDENCE.md](../docs/EVIDENCE.md).

## What is measured

For each target and each **arm** (a way of working), after the agent finishes:

| Metric | Source |
|---|---|
| Stability | the suite is run 3 times, in 3 different time zones |
| Line and branch coverage | Vitest + V8, restricted to the target module |
| Mutation score | Stryker |
| **Planted defects found** | `targets/<name>/holdout.json`: 10 hand-written bugs per target; a defect counts as found when the suite fails on the mutated module |
| Test smells | the plugin's own detector |
| Cost | tokens and time, read from your agent harness |

The planted defects matter because an arm that iterates on mutants would otherwise be rewarded for optimizing
the metric it is judged by. They are never copied into an arm's directory.

## Targets

| Target | Shape it exercises |
|---|---|
| `order-lifecycle` | state machine with guards, time windows, partial payments and refunds |
| `discount-engine` | stackable coupons, priority, caps, rounding, tax |
| `rate-limiter` | sliding window, injected clock, penalty box, per-key state |
| `query-parser` | tokenizer, precedence, parser, evaluator, printer (round trip) |
| `booking` | half-open intervals, buffers, merging, grid alignment |
| `note-permissions` | role and ownership matrix, 403 vs 404, mass assignment |

Some targets contain real, unplanted defects on purpose (for example, the parser's `print` does not round-trip
a quoted value). A good suite should notice them.

## Arms

`A0` generic instruction · `A1` full TesterMaster method · `A2` generic instruction plus the measuring adapter ·
`A3` method without the adapter. Add a suffix to keep another model apart, for example `A1-haiku`
(it uses the `A1` prompt). Prompts live in `harness/prompts/`.

## Running

Needs Node 22+ (Stryker) and Python 3.

```bash
cd evals && npm install                       # toolchain; .npmrc already sets legacy-peer-deps
python3 harness/prep.py order-lifecycle A0    # creates runs/order-lifecycle/A0/ and A0.prompt.txt
```

Give the text of `runs/order-lifecycle/A0.prompt.txt` to your agent, in a clean context, with
`runs/order-lifecycle/A0/` as its working directory. Run each arm in its **own** context so one cannot see
another. Then:

```bash
python3 harness/score.py order-lifecycle A0   # writes results/order-lifecycle__A0.json
python3 harness/summary.py                    # comparison table
```

If `node` on your PATH is older than 22, set `EVALS_NODE=/path/to/node22`.

## Reading the results honestly

- One run per cell: run-to-run variance is not measured. Repeat before drawing conclusions.
- A target can hit the ceiling (everything detected) for a strong model; then it separates nothing. Add harder
  targets rather than reading too much into small gaps.
- The planted defects are public. A model that has seen this repository may know them, so treat them as a
  regression suite for TesterMaster, not as a secret benchmark.
- Mutation score rewards pinning suspicious behavior. The method deliberately leaves such mutants open, which
  costs it points by design.

## Adding a target

Create `targets/<name>/src/<name>.ts`, a `TARGET` file with the module's relative path, and a `holdout.json`
with `{ "file": ..., "bugs": [{ "id", "find", "replace", "desc" }] }`. Each `find` must occur exactly once in the
file, each mutant must still compile, and the original must pass `tsc --strict`.
