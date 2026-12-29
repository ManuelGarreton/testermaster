#!/usr/bin/env python3
"""Python adapter: mechanical test-smell detector (contract: adapters/README.md).

Usage: python smells.py <test_file_or_dir>

Reports only what AST inspection can see reliably. The rest of the catalog
(tautological oracle, mystery guest, eager test...) is covered by review, see skills/test-smells.
"""
from __future__ import annotations

import ast
import json
import re
import sys
from pathlib import Path

NONDET_CALLS = {"sleep", "random", "randint", "choice", "shuffle", "uniform", "now", "utcnow", "today", "time",
                "urlopen", "get", "post", "request"}
NONDET_MODULES = {"random", "time", "datetime", "date", "requests", "urllib", "socket"}
CLOCK_CALLS = {"now", "utcnow", "today", "time"}
FAKE_CLOCK = re.compile(r"\b(freezegun|freeze_time|time_machine)\b")
TRIVIAL_NUMBERS = {0, 1, -1}
DISABLING_DECORATORS = {"skip", "skipif", "skipIf", "skipUnless", "xfail", "expectedFailure"}
ONE_ARGUMENT_ASSERTS = {"assertTrue", "assertFalse", "assertIsNone", "assertIsNotNone"}
DATA_CONSTRUCTORS = {"date", "datetime", "time", "timedelta"}
BOUNDS = (ast.Lt, ast.LtE, ast.Gt, ast.GtE)
FUNCTIONS = (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda)


def call_name(node: ast.AST) -> str:
    return getattr(node.func, "attr", getattr(node.func, "id", "")) if isinstance(node, ast.Call) else ""


def dotted(node: ast.AST) -> list[str]:
    """`datetime.datetime.now` -> ["datetime", "datetime", "now"]; [] when the base is not a plain name."""
    parts = []
    while isinstance(node, ast.Attribute):
        parts.append(node.attr)
        node = node.value
    return [node.id, *reversed(parts)] if isinstance(node, ast.Name) else []


def is_assert(node: ast.AST) -> bool:
    if isinstance(node, ast.Assert):
        return True
    name = call_name(node)
    return name.startswith("assert") or name in {"raises", "warns", "fail"}


def is_check(node: ast.AST) -> bool:
    """An assertion that compares values: `assert ...` or unittest's `self.assertX(...)`."""
    return isinstance(node, ast.Assert) or (
        call_name(node).startswith("assert") and dotted(node.func)[:1] == ["self"])


def has_message(check: ast.AST) -> bool:
    if isinstance(check, ast.Assert):
        return check.msg is not None
    values = 1 if call_name(check) in ONE_ARGUMENT_ASSERTS else 2
    return len(check.args) > values or any(k.arg == "msg" for k in check.keywords)


def own_nodes(fn: ast.AST):
    """Walk a test body without descending into nested function definitions."""
    stack = list(ast.iter_child_nodes(fn))
    while stack:
        n = stack.pop()
        yield n
        if not isinstance(n, FUNCTIONS):
            stack.extend(ast.iter_child_nodes(n))


def swallows(handler: ast.ExceptHandler) -> bool:
    return not any(isinstance(n, ast.Raise) or is_assert(n) for n in own_nodes(handler))


def magic_numbers(expr: ast.AST) -> list:
    """Numeric literals that look like unexplained expected values. Counts, bounds, HTTP statuses and the parts
    of a date explain themselves."""
    found = set()

    def visit(node):
        if isinstance(node, ast.Call) and call_name(node) in DATA_CONSTRUCTORS:
            return
        if isinstance(node, ast.Compare):
            if any(isinstance(op, BOUNDS) for op in node.ops):
                return
            if any(call_name(side) == "len" for side in (node.left, *node.comparators)):
                return
            if "status" in ast.unparse(node).lower():
                return
        if isinstance(node, ast.Constant) and type(node.value) in (int, float) and node.value not in TRIVIAL_NUMBERS:
            found.add(node.value)
        for child in ast.iter_child_nodes(node):
            visit(child)

    visit(expr)
    return sorted(found)


def repeated_checks(fn: ast.AST):
    """Identical assertions back to back, with nothing in between that could change the state."""
    for node in (fn, *own_nodes(fn)):
        for block in ("body", "orelse", "finalbody"):
            statements = getattr(node, block, None)
            if isinstance(node, FUNCTIONS) and node is not fn or not isinstance(statements, list):
                continue
            previous = None
            for st in statements:
                check = st.value if isinstance(st, ast.Expr) else st
                text = ast.dump(check) if is_check(check) else None
                if text and previous and text == previous[0]:
                    yield st.lineno, previous[1]
                previous = (text, st.lineno) if text else None


def disabling(decorator: ast.AST) -> str | None:
    """Name of the skip-like decorator, or None. A strict expected failure is not an ignored test: it runs, and it
    turns red as soon as the bug it documents is fixed."""
    call = decorator if isinstance(decorator, ast.Call) else None
    name = (dotted(call.func if call else decorator) or [""])[-1]
    if name not in DISABLING_DECORATORS:
        return None
    strict = call and any(k.arg == "strict" and getattr(k.value, "value", None) is True for k in call.keywords)
    return None if name == "xfail" and strict else name


def analyze(path: Path):
    src = path.read_text(encoding="utf-8")
    tree = ast.parse(src, filename=str(path))
    fake_clock = bool(FAKE_CLOCK.search(src))
    findings = []
    for fn in ast.walk(tree):
        if not isinstance(fn, (ast.FunctionDef, ast.AsyncFunctionDef)) or not fn.name.startswith("test"):
            continue

        def add(smell, line, detail, confidence="high"):
            findings.append({"smell": smell, "test": fn.name, "line": line, "detail": detail,
                             "confidence": confidence, "file": str(path)})

        nodes = list(own_nodes(fn))
        checks = sorted((n for n in nodes if is_check(n)), key=lambda n: n.lineno)

        if not any(is_assert(n) for n in nodes):
            add("assertion-free", fn.lineno, "test body has no assertion or expected-exception check")
        if len(checks) >= 4 and not all(has_message(c) for c in checks):
            add("assertion-roulette", checks[1].lineno, f"{len(checks)} assertions, some without a message",
                "high" if len(checks) >= 6 else "low")
        for line, first in repeated_checks(fn):
            add("duplicate-assert", line, f"same assertion as line {first}")
        for n in nodes:
            if isinstance(n, (ast.If, ast.For, ast.While, ast.AsyncFor)):
                add("conditional-logic", n.lineno, f"{type(n).__name__.lower()} statement in test body",
                    "low" if isinstance(n, (ast.For, ast.AsyncFor)) else "high")  # a loop is often a data table
            elif isinstance(n, ast.Try) and any(swallows(h) for h in n.handlers):
                add("swallowed-failure", n.lineno, "except block neither asserts nor re-raises")
        for c in checks:
            nums = magic_numbers(c.test if isinstance(c, ast.Assert) else c)
            if nums:  # expected values are the point of a test
                add("magic-number", c.lineno, f"unnamed numeric literal(s) in assertion: {nums}", "low")
        for n in nodes:
            if isinstance(n, ast.Call):
                name, base = call_name(n), dotted(n.func)[:-1]
                clock = name in CLOCK_CALLS
                if clock and fake_clock:
                    continue
                if name == "sleep" or (name in NONDET_CALLS and NONDET_MODULES & set(base)):
                    add("nondeterminism", n.lineno, f"call to {'.'.join([*base, name])}()",
                        "low" if clock else "high")  # the clock as a base for relative test data rarely flakes
        for dec in fn.decorator_list:
            if disabling(dec):
                add("ignored-test", dec.lineno, f"decorator {ast.unparse(dec)}")
    return findings


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__, file=sys.stderr)
        return 2
    p = Path(sys.argv[1])
    files = [p] if p.is_file() else sorted(p.rglob("test_*.py")) + sorted(p.rglob("*_test.py"))
    findings = []
    for f in files:
        try:
            findings += analyze(f)
        except SyntaxError as e:
            print(f"error: {f}: {e}", file=sys.stderr)
            return 1
    print(json.dumps({"language": "python", "findings": findings}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
