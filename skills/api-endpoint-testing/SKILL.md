---
name: api-endpoint-testing
description: "Derive tests for HTTP or RPC endpoints from their contract: an authorization matrix (anonymous, expired, wrong role, wrong owner, right owner), input validation partitions, the outcomes an endpoint is specified to produce, and abuse controls. Use for route handlers, controllers and service APIs in any framework."
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# API endpoint testing

An endpoint is a boundary where untrusted input meets protected state. The tests that matter most there
are about **who may do what** and **what happens to bad input**, not about the happy path.

## When it applies

Route handlers, controllers, GraphQL resolvers, RPC methods, webhook receivers. Run the handler
in-process with the framework's test client when possible; it is fast and still crosses the real
routing, auth and validation layers.

## Procedure

1. **Inventory the contract.** For each endpoint: method and path, whether it requires authentication,
   which roles may call it, what resource it acts on and who owns that resource, inputs, outputs, side
   effects. Route files tell you what exists; the **expected** access rules come from the spec of intent,
   not from what the handler happens to check.
2. **Authorization matrix.** This is a `decision-table`. For every protected endpoint cover:

   | Caller | Expect |
   |---|---|
   | no credentials | rejected as unauthenticated |
   | malformed credentials | rejected as unauthenticated |
   | expired credentials | rejected as unauthenticated |
   | valid, role not allowed | rejected as forbidden |
   | valid, allowed role, **someone else's resource** | rejected (or reported as not found); the data must not leak |
   | valid, allowed role, own resource | succeeds |
   | account deleted or suspended | rejected |

   Test through the server boundary: a check that exists only in the client protects nothing.
3. **Input validation.** Partition each field with `equivalence-partitioning` and
   `boundary-value-analysis`: missing, wrong type, empty, minimum and maximum length, oversized body,
   and **unexpected extra fields** (a client must not be able to set fields the server owns, such as a
   role or an owner id). One invalid element per case.
4. **Outcome inventory.** List every outcome the spec says the endpoint produces, and assert those:
   the response (status, error code, body shape), the state change, calls to other services, messages
   published, and observable signals when the spec requires them. For every **rejected** request also
   assert that **nothing changed**.
5. **Repetition and races.** Send the same request twice; send two conflicting requests on one resource.
   Assert the behavior the spec states (idempotent, conflict, last write) and flag it as a spec smell if
   the spec is silent.
6. **Abuse controls.** If the spec calls for rate limits or lockout on login, password reset or code
   verification, test them with an injected clock instead of sleeping.
7. **Error contract.** Errors have a consistent shape and never expose internals (stack traces, query
   text, file paths).
8. **Isolation.** Each test creates the data it needs. No shared seeded rows. Outgoing calls go to
   doubles (`test-doubles`), so a test can also simulate the dependency failing.

Dynamic scanners and autonomous pentest tools are a useful second layer in CI. They do not replace
these tests: they cannot know who is *supposed* to be allowed.

## Rationale format

`endpoint: <METHOD path>; case: <caller row or partition>; expects: <status/outcome>; rule Rn`.

## Antipatterns

- Asserting only "200 OK".
- Testing only with an administrator credential.
- Trusting a UI check as the authorization test.
- Checking error *text* instead of status and error code.
- A rejected write that is never verified to have changed nothing.
- A shared database seeded once for the whole suite.
