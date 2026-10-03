/**
 * A tiny filter language, used to search records.
 *
 *   status:open AND (tag:bug OR -tag:wontfix) priority>=3 "exact phrase"
 *
 * Terms
 *   field:value        equality (case-insensitive for strings)
 *   field>n  field>=n  field<n  field<=n   numeric comparison (value must be a number)
 *   "text"             free text: matches when any string field contains it (case-insensitive)
 *   word               same as "word"
 * Operators
 *   NOT / a leading `-` negates the term or group that follows it
 *   AND, OR            binary; NOT binds tighter than AND, AND tighter than OR
 *   two adjacent terms with no operator mean AND
 *   ( ... )            grouping
 * Quoted strings may contain \" and \\ escapes.
 */

export type Node =
  | { type: "term"; field: string; op: ":" | ">" | ">=" | "<" | "<="; value: string | number }
  | { type: "text"; value: string }
  | { type: "not"; child: Node }
  | { type: "and"; left: Node; right: Node }
  | { type: "or"; left: Node; right: Node }

export type ParseResult = { ok: true; ast: Node } | { ok: false; error: string; position: number }

type Token =
  | { kind: "lparen" | "rparen" | "and" | "or" | "not"; pos: number }
  | { kind: "word"; text: string; pos: number }
  | { kind: "string"; text: string; pos: number }

class ParseError extends Error {
  constructor(message: string, public position: number) {
    super(message)
  }
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < input.length) {
    const c = input[i]
    if (/\s/.test(c)) { i++; continue }
    if (c === "(") { tokens.push({ kind: "lparen", pos: i }); i++; continue }
    if (c === ")") { tokens.push({ kind: "rparen", pos: i }); i++; continue }
    if (c === "-" && i + 1 < input.length && !/\s/.test(input[i + 1])) { tokens.push({ kind: "not", pos: i }); i++; continue }
    if (c === '"') {
      const start = i
      let text = ""
      i++
      let closed = false
      while (i < input.length) {
        if (input[i] === "\\" && i + 1 < input.length) { text += input[i + 1]; i += 2; continue }
        if (input[i] === '"') { closed = true; i++; break }
        text += input[i++]
      }
      if (!closed) throw new ParseError("unterminated string", start)
      tokens.push({ kind: "string", text, pos: start })
      continue
    }
    const start = i
    while (i < input.length && !/[\s()]/.test(input[i])) i++
    const word = input.slice(start, i)
    if (word === "AND") tokens.push({ kind: "and", pos: start })
    else if (word === "OR") tokens.push({ kind: "or", pos: start })
    else if (word === "NOT") tokens.push({ kind: "not", pos: start })
    else tokens.push({ kind: "word", text: word, pos: start })
  }
  return tokens
}

function toTerm(text: string, pos: number): Node {
  const m = /^([A-Za-z_][\w.]*)(>=|<=|>|<|:)(.*)$/.exec(text)
  if (!m) return { type: "text", value: text }
  const [, field, op, raw] = m
  if (op === ":") return { type: "term", field, op, value: raw }
  if (raw === "" || Number.isNaN(Number(raw))) throw new ParseError(`expected a number after ${op}`, pos)
  return { type: "term", field, op: op as ">" | ">=" | "<" | "<=", value: Number(raw) }
}

export function parse(input: string): ParseResult {
  try {
    const tokens = tokenize(input)
    if (tokens.length === 0) throw new ParseError("empty query", 0)
    let p = 0

    const parseOr = (): Node => {
      let left = parseAnd()
      while (tokens[p]?.kind === "or") {
        p++
        left = { type: "or", left, right: parseAnd() }
      }
      return left
    }
    const startsOperand = (t: Token | undefined) => t && (t.kind === "word" || t.kind === "string" || t.kind === "lparen" || t.kind === "not")
    const parseAnd = (): Node => {
      let left = parseNot()
      for (;;) {
        if (tokens[p]?.kind === "and") { p++; left = { type: "and", left, right: parseNot() }; continue }
        if (startsOperand(tokens[p])) { left = { type: "and", left, right: parseNot() }; continue }
        return left
      }
    }
    const parseNot = (): Node => {
      if (tokens[p]?.kind === "not") { p++; return { type: "not", child: parseNot() } }
      return parseAtom()
    }
    const parseAtom = (): Node => {
      const t = tokens[p]
      if (!t) throw new ParseError("unexpected end of query", input.length)
      if (t.kind === "lparen") {
        p++
        const inner = parseOr()
        if (tokens[p]?.kind !== "rparen") throw new ParseError("missing )", tokens[p]?.pos ?? input.length)
        p++
        return inner
      }
      if (t.kind === "string") { p++; return { type: "text", value: t.text } }
      if (t.kind === "word") { p++; return toTerm(t.text, t.pos) }
      throw new ParseError(`unexpected ${t.kind}`, t.pos)
    }

    const ast = parseOr()
    if (p < tokens.length) throw new ParseError(`unexpected ${tokens[p].kind}`, tokens[p].pos)
    return { ok: true, ast }
  } catch (e) {
    if (e instanceof ParseError) return { ok: false, error: e.message, position: e.position }
    throw e
  }
}

export type RecordLike = Record<string, string | number | string[] | undefined>

export function evaluate(node: Node, record: RecordLike): boolean {
  switch (node.type) {
    case "and": return evaluate(node.left, record) && evaluate(node.right, record)
    case "or": return evaluate(node.left, record) || evaluate(node.right, record)
    case "not": return !evaluate(node.child, record)
    case "text": {
      const needle = node.value.toLowerCase()
      return Object.values(record).some((v) =>
        Array.isArray(v) ? v.some((x) => x.toLowerCase().includes(needle)) : typeof v === "string" && v.toLowerCase().includes(needle))
    }
    case "term": {
      const v = record[node.field]
      if (v === undefined) return false
      if (node.op === ":") {
        const want = String(node.value).toLowerCase()
        return Array.isArray(v) ? v.some((x) => x.toLowerCase() === want) : String(v).toLowerCase() === want
      }
      const n = typeof v === "number" ? v : Number(v)
      if (Number.isNaN(n)) return false
      const w = node.value as number
      return node.op === ">" ? n > w : node.op === ">=" ? n >= w : node.op === "<" ? n < w : n <= w
    }
  }
}

/** Prints an AST back to a query that parses to the same AST. */
export function print(node: Node): string {
  switch (node.type) {
    case "text": return `"${node.value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`
    case "term": return `${node.field}${node.op}${typeof node.value === "number" ? node.value : /[\s()"]/.test(node.value) ? `"${node.value}"` : node.value}`
    case "not": return `NOT ${node.child.type === "and" || node.child.type === "or" ? `(${print(node.child)})` : print(node.child)}`
    case "and": return `${wrap(node.left, "or")} AND ${wrap(node.right, "or")}`
    case "or": return `${print(node.left)} OR ${print(node.right)}`
  }
}

function wrap(node: Node, lower: "or"): string {
  return node.type === lower ? `(${print(node)})` : print(node)
}
