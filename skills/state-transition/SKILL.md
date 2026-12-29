---
name: state-transition
description: Test units with persistent internal state by covering every reachable state, every valid transition, and at least one invalid transition. Use for stateful classes (sessions, games, buffers, workflows, connections).
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# State transition

## When it applies

The unit holds internal state that persists across calls (turn, hand, buffer, connection phase). If every
call is independent (pure functions), skip it.

## Procedure

1. From the spec identify the relevant states (S1, S2, …), the events (methods or messages that change
   them) and the observable actions.
2. Build the state table: rows are states, columns are events, each cell holds next state + action. Mark
   invalid cells.
3. Cover all reachable states, all valid transitions (0-switch) and at least one **invalid transition**.
4. Every test builds its own state from scratch (fixture or inline construction). No test depends on order
   or on another test.
5. For invalid transitions, state the expected result per the spec (exception, no-op, return value). If the
   spec does not say, assert nothing.
6. Randomness (shuffle, ids, clocks) is seeded or injected so the sequence is deterministic.

## Rationale format

`sequence: S1 --event--> S2`, the spec rule `Rn`, and for invalid ones the expected result.

## Antipatterns

- Only the happy path, in order.
- A test relying on state another test left behind.
- Asserting only the return value and not the resulting state.
- Invalid transitions without a declared expectation.
