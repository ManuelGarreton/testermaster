---
name: static-analysis-rules
description: Decide when a recurring defect pattern belongs in a static rule (a syntax-tree visitor or linter check) instead of per-instance tests, design the rule with an explicit false-positive policy, and test the rule itself with positive and negative cases. Use when the same defect shape keeps appearing, when reviewing for dangerous constructs, or when extending the test-smell checks, in any language that has a parser.
license: Apache-2.0
metadata:
  author: Manuel Garretón Wilzek
  source: https://github.com/ManuelGarreton/testermaster
---

# Static analysis rules

Static analysis reads the code without running it: parse to a syntax tree, walk the tree, report the
shapes you care about. It finds problems early and across the whole codebase, but it only sees
*structure*, not runtime values.

## Static or dynamic?

| Question | Answer |
|---|---|
| Can you state the bad pattern as "a node of type X whose child Y has property Z"? | **Static rule**: one rule covers every instance |
| Does the defect depend on a value that exists only when the program runs (a divisor computed from input)? | **Dynamic test** |
| Does it depend on how pieces behave together? | **Dynamic test**, integration level |
| Would you otherwise write the same test for every occurrence? | **Static rule** |

## Procedure

1. **See the real tree.** Parse two or three bad snippets and two or three good ones with the
   language's parser and print the tree. Use the actual node types and field names; never guess them.
2. **Write the rule as four things:** the node type to visit, the condition on its children, the message,
   and the location. One rule detects one pattern.
3. **Keep the architecture flat.** A coordinator parses once, runs every rule, collects findings and
   sorts them by location. Adding a rule must not touch the others.
4. **Guard against shape variants.** Check a node's type before reading its fields: a method call
   `obj.run()` and a plain call `run()` are different shapes. Renaming through a variable
   (`f = run; f()`) escapes a syntactic rule: list it as a **known false negative** instead of leaving it
   implicit.
5. **State the false-positive policy.** Severity, how a human suppresses a finding (with a stated
   reason), and whether the rule is advisory or blocking. A noisy rule teaches the team to ignore every
   rule.
6. **Test the rule as software.** The input is a code snippet, the output is a list of findings:
   - positives: each syntactic variant is detected, with the correct location;
   - negatives: the same idiom written correctly stays silent, and so does code with a similar-looking
     node type;
   - several findings come out ordered; empty input produces none.
   
   Partition the snippet shapes with `equivalence-partitioning`. Mutation testing a rule is cheap and
   exposes thin tests.
7. **Detect first, fix second.** A rule may also offer an automatic rewrite (a tree transformation). Do it only
   when the rewrite provably keeps the meaning, and verify it twice: the project's suite still passes on
   the rewritten code, and applying the rewrite again changes nothing (idempotent). Test the rewrite's
   inputs and outputs like any rule.
8. **Connect to TesterMaster.** The `smells` scripts in `${CLAUDE_PLUGIN_ROOT}/adapters/` are exactly
   this: tree visitors over test files. A new smell check follows this procedure and is added to the catalog in `test-smells`.

## Rationale format

`rule: <name>; pattern: <node shape>; known false negatives: <list>; suppression: <how>`.

## Antipatterns

- Matching source text with a regular expression when a parser is available: comments and strings
  trigger false hits.
- One rule that tries to detect many patterns.
- Reading a node's fields without checking its type first.
- No negative tests, so nobody knows the false-positive rate.
- Findings without a location.
- Turning on a freshly written rule as blocking before measuring its noise.
