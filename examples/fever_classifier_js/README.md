# Example: fever classifier (JavaScript)

Same target and planted defect as the [Python example](../fever_classifier/): [fever.js](fever.js) compares
with `> 38.0` where the intended spec (38.0 and above is a fever) needs `>=`.

## What good output looks like

- `fever.test.js` is green, covers every line and branch, and does **not** assert the 38.0 case.
- Exactly one mutant survives: `EqualityOperator` on line 10 (`celsius >= 38.0`). It is the planted
  defect, reported as a spec smell, not a gap to close.

## Try it

```bash
npm install
node ../../adapters/javascript/gates.mjs --target fever.js --tests fever.test.js
node ../../adapters/javascript/smells.mjs fever.smelly.test.js
```

Expected: line and branch coverage 1, mutation score 0.9412 (16 of 17), one survivor. The smelly suite
triggers conditional logic, assertion roulette, duplicate assert, magic number, nondeterminism,
assertion-free and ignored-test findings.
