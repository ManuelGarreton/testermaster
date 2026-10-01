# Example: fever classifier

A tiny target with one planted defect, used to check the whole pipeline end to end.

**Intended spec.** Below 35.0 °C hypothermia; 35.0 up to 37.5 normal; 37.5 up to 38.0 low grade;
**38.0 and above fever**.

**The defect.** [fever.py](fever.py) compares with `> 38.0`, so exactly 38.0 returns `low_grade`.

## What good output looks like

- `test_fever.py` is green, covers every branch, and does **not** assert the 38.0 case.
- The agent's report lists a spec smell: *asymmetric threshold at 38.0, `>` where the neighboring
  boundaries imply `>=`*, severity medium.
- Mutation score is below 1.0 on purpose: the `>` → `>=` mutant at 38.0 survives, and killing it would
  mean pinning the defect. That survivor is the signal, not a gap to close.

## Try it

```bash
pip install -r ../../adapters/python/requirements.txt
python ../../adapters/python/gates.py --target fever.py --tests test_fever.py
python ../../adapters/python/smells.py test_fever_smelly.py
```
