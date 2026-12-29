# JavaScript adapter

Measures Jest-style tests (`it`, `test`, `expect`) with **Vitest** (baseline), **V8 coverage** and
**Stryker** (mutation). Contract: [../README.md](../README.md).

## Requirements

Node 20+, or Node 22+ to measure mutation (Stryker 10 refuses older versions). The measured tools are installed **in the project under test**, not here:

```bash
npm i -D vitest@^4.1 @vitest/coverage-v8@^4.1 @stryker-mutator/core @stryker-mutator/vitest-runner
```

The smell detector parses with `acorn` (plus a TypeScript plugin). Install both here, once:

```bash
cd adapters/javascript && npm install
```

> **Vitest 5 is not supported for mutation yet.** With vitest 5.0 and `@stryker-mutator/vitest-runner`
> 10.0, Stryker reports every mutant as "Survived" without running a single test: a silent failure that
> would show as a 0 % score. `gates.mjs` detects Vitest ≥ 5 and returns a `mutation.error` instead.
> Baseline and coverage still work on Vitest 5. Validated: vitest 4.1.11, @vitest/coverage-v8 4.1.11,
> @stryker-mutator/core 10.0.0, Node 24.

## Usage

```bash
node adapters/javascript/gates.mjs --target src/pricing.js --tests src/pricing.test.js [--skip-mutation] [--time-budget 120]
node adapters/javascript/smells.mjs src/pricing.test.js
```

## Behavior worth knowing

- **Only your test file is measured.** The adapter writes a temporary Vitest config that keeps the
  project's own settings (aliases, plugins, environment) but restricts `include` to the given test file, so
  the numbers describe that suite and not the whole repo. The file is deleted afterwards. Its name
  is unique to each run, so several runs can work on one project at the same time.
- **Sources are not modified.** Stryker mutates inside its own sandbox copy of the project.
- **Mutant keys** are `file:mutator:line:column`, stable while the source does not change.
- **Survivors** include Stryker's `NoCoverage` mutants (no test reaches them); the `status` field tells
  them apart from `Survived`. Both count against the score.
- **Not counted:** mutants that fail to compile or crash on load (`CompileError`, `RuntimeError`), and
  ignored ones.
- **No sampling.** If mutation exceeds the time budget the run is killed and `mutation.error` says so;
  Stryker only writes its report at the end. Raise `--time-budget` or target a smaller file.
- `missing_branches` entries are `[line, branch_index]` (Istanbul branch ids), not Python's `[from, to]`.

## Limits

- Vitest only. Jest projects need a Jest runner (planned).
- `smells.mjs` parses JavaScript and TypeScript (`.ts`, `.tsx`, `.mts`, `.cts`). JSX inside a `.jsx` or `.js` file
  is not supported: the run stops with a parse error that names the file.
- Only the first Vitest config found (`vitest.config.*`, then `vite.config.*`) is merged into the wrapper;
  workspace/projects setups are not handled.
