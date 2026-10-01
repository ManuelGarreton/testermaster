#!/usr/bin/env python3
"""Python adapter: mechanical test-smell detector (contract: adapters/README.md).

Usage: python smells.py <test_file_or_dir>

Reports only what AST inspection can see reliably. The rest of the catalog
(tautological oracle, mystery guest, eager test...) is covered by review, see skills/test-smells.
"""
from __future__ import annotations

import ast
import json
import sys
from pathlib import Path

NONDET_CALLS = {"sleep", "random", "randint", "choice", "shuffle", "uniform", "now", "today", "time",
                "urlopen", "get", "post", "request"}
NONDET_MODULES = {"random", "time", "datetime", "requests", "urllib", "socket"}
TRIVIAL_NUMBERS = {0, 1, -1}


def is_assert(node: ast.AST) -> bool:
    if isinstance(node, ast.Assert):
        return True
    if isinstance(node, ast.Call):
        name = getattr(node.func, "attr", getattr(node.func, "id", ""))
        return name.startswith("assert") or name in {"raises", "warns", "fail"}
    return False


def own_nodes(fn: ast.AST):
    """Walk a test body without descending into nested function definitions."""
    stack = list(ast.iter_child_nodes(fn))
    while stack:
        n = stack.pop()
        yield n
        if not isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda)):
            stack.extend(ast.iter_child_nodes(n))


def numeric_literals(expr: ast.AST):
    return [n.value for n in ast.walk(expr)
            if isinstance(n, ast.Constant) and isinstance(n.value, (int, float))
            and not isinstance(n.value, bool) and n.value not in TRIVIAL_NUMBERS]


def analyze(path: Path):
    tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
    findings = []
    for fn in ast.walk(tree):
        if not isinstance(fn, (ast.FunctionDef, ast.AsyncFunctionDef)) or not fn.name.startswith("test"):
            continue

        def add(smell, line, detail):
            findings.append({"smell": smell, "test": fn.name, "line": line, "detail": detail, "file": str(path)})

        nodes = list(own_nodes(fn))
        asserts = [n for n in nodes if is_assert(n)]
        plain = [n for n in nodes if isinstance(n, ast.Assert)]

        if not asserts:
            add("assertion-free", fn.lineno, "test body has no assertion or expected-exception check")
        if len(plain) > 1 and any(a.msg is None for a in plain):
            add("assertion-roulette", plain[1].lineno, f"{len(plain)} assertions, some without a message")
        seen = {}
        for a in plain:
            key = ast.dump(a.test)
            if key in seen:
                add("duplicate-assert", a.lineno, f"same assertion as line {seen[key]}")
            seen.setdefault(key, a.lineno)
        for n in nodes:
            if isinstance(n, (ast.If, ast.For, ast.While, ast.AsyncFor)):
                add("conditional-logic", n.lineno, f"{type(n).__name__.lower()} statement in test body")
            elif isinstance(n, ast.Try):
                add("swallowed-failure", n.lineno, "try/except in test body")
        for a in plain:
            nums = numeric_literals(a.test)
            if nums:
                add("magic-number", a.lineno, f"unnamed numeric literal(s) in assertion: {sorted(set(nums))}")
        for n in nodes:
            if isinstance(n, ast.Call):
                name = getattr(n.func, "attr", getattr(n.func, "id", ""))
                base = getattr(getattr(n.func, "value", None), "id", "")
                if name in {"sleep"} or (base in NONDET_MODULES and name in NONDET_CALLS):
                    add("nondeterminism", n.lineno, f"call to {base + '.' if base else ''}{name}()")
        for dec in fn.decorator_list:
            text = ast.unparse(dec)
            if "skip" in text or "xfail" in text:
                add("ignored-test", dec.lineno, f"decorator {text}")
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
