# Edge classes by data type

Candidates to consider for every input, then filter by what the spec says is in scope. Each bullet is a
class to represent, not a single value. For text and files, include at least one value from each class
that the unit can plausibly receive.

## Text

- empty; one character; only whitespace; leading or trailing whitespace; internal runs of spaces
- very long (past any documented limit); exactly at the limit; one past it
- mixed case; characters whose case change alters the length; accented letters in precomposed and
  decomposed form
- multi-byte and non-Latin scripts; right-to-left text; emoji and combined emoji; zero-width and
  invisible characters; control characters; the null character
- line breaks of every style, embedded in a field meant for one line
- text that looks like another language: markup, query fragments, shell metacharacters, template
  placeholders, format specifiers, path separators and `..`
- text that looks like a number, a boolean, `null`, or a reserved word

## Numbers

- zero; negative zero; one; minus one; the smallest and largest representable value; one beyond each
- fractional values at the precision limit; values that cannot be represented exactly in binary
- not-a-number and infinities where the type allows them
- numeric text with signs, separators, exponents, leading zeros, trailing junk

## Money and quantities

- zero; the minimum unit; amounts that round differently up or down; large totals that overflow
- negative amounts (refunds); mixed currencies; many line items summing to a rounding error

## Dates and times

- leap day; end of month and year; the first day of a month with fewer days than the previous one
- daylight-saving transitions (the missing hour and the repeated hour); two time zones on the same day
- midnight, noon, a timestamp exactly on a boundary, a timestamp in the far past or far future
- date-only versus date-time; local versus UTC; clock skew between systems

## Collections

- empty; one element; two; many; one past any size limit
- duplicates; all identical; already sorted; reverse sorted; unordered
- elements that are themselves empty or invalid; a collection containing the missing value

## Identifiers and references

- missing; malformed; well-formed but nonexistent; belonging to another owner; deleted
- the same identifier supplied twice

## Files and uploads

- zero bytes; one byte; just under, at, and just over the size limit
- wrong extension for the content; right extension with different content; no extension
- unusual encodings and line endings; a byte-order mark; truncated or corrupted content
- very long names; names with spaces, dots, slashes, or non-ASCII characters
- archives or documents that expand enormously when read (decompression and entity-expansion bombs)

## Network and time-dependent behavior

- timeout; connection refused; empty response; partial response; unexpected status; slow response
- the same request repeated; two requests racing on the same resource
- a dependency that answers correctly after a retry
