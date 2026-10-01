#!/usr/bin/env node
/**
 * JavaScript adapter: mechanical test-smell detector (contract: adapters/README.md).
 *
 * Usage: node smells.mjs <test-file-or-dir>
 *
 * Understands Jest/Vitest-style tests (`it`, `test`, `it.each(...)`, `expect(...)`). Parses plain JavaScript
 * with acorn; TypeScript test files are not supported yet. Reports only what the syntax tree shows
 * reliably; the rest of the catalog is covered by review, see skills/test-smells.
 */
import fs from "node:fs";
import path from "node:path";
import { parse } from "acorn";

const TRIVIAL = new Set([0, 1, -1]);
const TEST_NAMES = new Set(["it", "test", "xit", "xtest", "fit"]);
const NONDET = [
  ["Math", "random"], ["Date", "now"], ["performance", "now"], [null, "setTimeout"], [null, "setInterval"],
  [null, "fetch"],
];

const isNode = (v) => v && typeof v.type === "string";

/** Depth-first walk; `visit` returning false stops descent into that node. */
function walk(node, visit) {
  if (visit(node) === false) return;
  for (const key of Object.keys(node)) {
    const v = node[key];
    if (Array.isArray(v)) v.forEach((c) => isNode(c) && walk(c, visit));
    else if (isNode(v)) walk(v, visit);
  }
}

/** If `call` is a test declaration, return {title, fn, ignored}. Handles it(...), it.skip(...), it.each(t)(...). */
function asTest(call) {
  let callee = call.callee;
  let ignored = false;
  if (callee.type === "CallExpression") callee = callee.callee; // it.each(table)("name", fn)
  if (callee.type === "MemberExpression" && callee.object.type === "Identifier") {
    const prop = callee.property.name;
    if (!TEST_NAMES.has(callee.object.name) && !["it", "test"].includes(callee.object.name)) return null;
    if (["skip", "todo"].includes(prop)) ignored = true;
    else if (!["each", "only", "concurrent", "sequential", "fails"].includes(prop)) return null;
  } else if (callee.type === "Identifier" && TEST_NAMES.has(callee.name)) {
    ignored = callee.name.startsWith("x");
  } else return null;
  const fn = [...call.arguments].reverse().find((n) => /Function/.test(n.type));
  if (!fn) return null;
  const first = call.arguments[0];
  const title = first?.type === "Literal" && typeof first.value === "string" ? first.value
    : first?.type === "TemplateLiteral" ? first.quasis.map((q) => q.value.raw).join("%") : "<unnamed>";
  return { title, fn, ignored };
}

const isExpectCall = (n) => n.type === "CallExpression" && n.callee.type === "Identifier" && n.callee.name === "expect";

function analyze(file) {
  const src = fs.readFileSync(file, "utf8");
  const ast = parse(src, { ecmaVersion: "latest", sourceType: "module", locations: true, allowHashBang: true });
  const findings = [];

  walk(ast, (node) => {
    if (node.type !== "CallExpression") return;
    const t = asTest(node);
    if (!t) return;
    const add = (smell, line, detail) => findings.push({ smell, test: t.title, line, detail, file });

    if (t.ignored) add("ignored-test", node.loc.start.line, "skipped or todo test");

    const expects = [];
    const stmts = []; // expression statements containing an expect call
    let hasAssertion = false;
    walk(t.fn.body, (n) => {
      if (n !== t.fn.body && n.type === "CallExpression" && asTest(n)) return false; // nested test: not ours
      if (isExpectCall(n)) {
        expects.push(n);
        hasAssertion = true;
      }
      if (n.type === "CallExpression" && n.callee.type === "Identifier" && /^(assert|fail)/.test(n.callee.name)) hasAssertion = true;
      if (n.type === "CallExpression" && n.callee.type === "MemberExpression" && n.callee.object.type === "Identifier" &&
        n.callee.object.name === "assert") hasAssertion = true;
      if (n.type === "ExpressionStatement" && src.slice(n.start, n.end).includes("expect(")) stmts.push(n);
      if (["IfStatement", "ForStatement", "ForInStatement", "ForOfStatement", "WhileStatement", "DoWhileStatement",
        "SwitchStatement"].includes(n.type))
        add("conditional-logic", n.loc.start.line, `${n.type.replace("Statement", "").toLowerCase()} in test body`);
      if (n.type === "TryStatement") add("swallowed-failure", n.loc.start.line, "try/catch in test body");
      if (n.type === "CallExpression" || n.type === "NewExpression") {
        const c = n.callee;
        const obj = c.type === "MemberExpression" ? c.object.name : null;
        const name = c.type === "MemberExpression" ? c.property.name : c.name;
        if (NONDET.some(([o, f]) => f === name && o === obj)) add("nondeterminism", n.loc.start.line, `call to ${obj ? obj + "." : ""}${name}()`);
        if (n.type === "NewExpression" && c.name === "Date" && n.arguments.length === 0)
          add("nondeterminism", n.loc.start.line, "new Date() reads the wall clock");
      }
    });

    if (!hasAssertion && !t.ignored) add("assertion-free", t.fn.loc.start.line, "no expect/assert in the test body");
    const unmessaged = expects.filter((e) => e.arguments.length < 2);
    if (expects.length > 1 && unmessaged.length) add("assertion-roulette", expects[1].loc.start.line,
      `${expects.length} expect calls, some without a message`);

    const seen = new Map();
    for (const s of stmts) {
      const text = src.slice(s.start, s.end).replace(/\s+/g, " ");
      if (seen.has(text)) add("duplicate-assert", s.loc.start.line, `same assertion as line ${seen.get(text)}`);
      else seen.set(text, s.loc.start.line);
      const nums = [];
      walk(s, (n) => {
        if (n.type === "Literal" && typeof n.value === "number" && !TRIVIAL.has(n.value)) nums.push(n.value);
      });
      if (nums.length) add("magic-number", s.loc.start.line, `unnamed numeric literal(s) in assertion: ${[...new Set(nums)].sort()}`);
    }
  });
  return findings;
}

function listFiles(p) {
  if (fs.statSync(p).isFile()) return [p];
  const out = [];
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const full = path.join(p, e.name);
    if (e.isDirectory()) out.push(...listFiles(full));
    else if (/\.(test|spec)\.(js|mjs|cjs|jsx)$/.test(e.name)) out.push(full);
  }
  return out;
}

const arg = process.argv[2];
if (!arg || !fs.existsSync(arg)) {
  process.stderr.write("usage: node smells.mjs <test-file-or-dir>\n");
  process.exit(2);
}
const findings = [];
for (const f of listFiles(arg)) {
  if (/\.(ts|tsx|mts|cts)$/.test(f)) {
    process.stderr.write(`error: ${f}: TypeScript tests are not supported yet\n`);
    process.exit(2);
  }
  try {
    findings.push(...analyze(f));
  } catch (e) {
    process.stderr.write(`error: ${f}: ${e.message}\n`);
    process.exit(1);
  }
}
process.stdout.write(JSON.stringify({ language: "javascript", findings }, null, 2) + "\n");
