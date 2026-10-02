#!/usr/bin/env python3
"""Structural checks for the plugin. Exit 1 on errors, warnings never fail the run.

Errors: bad or missing frontmatter, `name` different from the folder, plugin.json invalid, a skill that the
README does not list, an agent or command without `description`.
Warnings: missing conventional sections, very long skills.

Usage: python3 scripts/validate-skills.py
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SECTIONS = ("Procedure", "Antipatterns")  # "When it applies" and "Rationale format" are encouraged, not required
MAX_WORDS = 900
errors, warnings = [], []


def frontmatter(path):
    m = re.match(r"---\n(.*?)\n---\n", path.read_text(), re.S)
    if not m:
        return None
    return dict(re.findall(r"^(\w[\w-]*):\s*(.+)$", m.group(1), re.M))


readme = (ROOT / "README.md").read_text()
skills = sorted((ROOT / "skills").glob("*/SKILL.md"))
for f in skills:
    name = f.parent.name
    fm = frontmatter(f)
    if fm is None:
        errors.append(f"{f.relative_to(ROOT)}: missing frontmatter")
        continue
    if fm.get("name") != name:
        errors.append(f"{name}: frontmatter name {fm.get('name')!r} differs from folder")
    if len(fm.get("description", "")) < 40:
        errors.append(f"{name}: description missing or too short")
    if f"`{name}`" not in readme:
        errors.append(f"{name}: not listed in README.md")
    text = f.read_text()
    for sec in SECTIONS:
        if not re.search(rf"^##+ .*{sec}", text, re.M | re.I):
            warnings.append(f"{name}: no '{sec}' section")
    words = len(text.split())
    if words > MAX_WORDS:
        warnings.append(f"{name}: {words} words (> {MAX_WORDS}); consider moving detail to references/")

for kind in ("agents", "commands"):
    for f in sorted((ROOT / kind).glob("*.md")):
        fm = frontmatter(f)
        if fm is None or not fm.get("description"):
            errors.append(f"{kind}/{f.name}: missing frontmatter description")

try:
    meta = json.loads((ROOT / ".claude-plugin" / "plugin.json").read_text())
    for key in ("name", "version", "description"):
        if not meta.get(key):
            errors.append(f"plugin.json: missing {key}")
except (OSError, ValueError) as e:
    errors.append(f"plugin.json: {e}")

for w in warnings:
    print("warning:", w)
for e in errors:
    print("error:  ", e)
print(f"{len(skills)} skills checked: {len(errors)} errors, {len(warnings)} warnings")
sys.exit(1 if errors else 0)
