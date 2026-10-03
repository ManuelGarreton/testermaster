/**
 * Room booking over half-open intervals [start, end), in whole minutes since the start of the day.
 *
 * Rules
 *  - A booking occupies its own interval PLUS a cleaning buffer after it (`bufferAfter` minutes).
 *    Two bookings may touch (one ends exactly when the next starts) only if the buffer allows it:
 *    the next booking must start at or after `end + bufferAfter` of the previous one.
 *  - A request must lie inside business hours [open, close), last at least `minLength` and at most
 *    `maxLength` minutes, and start on a multiple of `granularity`.
 *  - `findSlots` returns every start time (on the granularity grid) at which a request of `length`
 *    minutes would be accepted, in increasing order.
 *  - `mergeIntervals` merges overlapping OR touching intervals (touching means previous end === next
 *    start) and returns them sorted, without mutating its input.
 */

export interface Interval { start: number; end: number }

export interface Rules {
  open: number
  close: number
  minLength: number
  maxLength: number
  granularity: number
  bufferAfter: number
}

export type Rejection =
  | "outside-hours" | "too-short" | "too-long" | "off-grid" | "conflict" | "invalid"

export type Verdict = { ok: true } | { ok: false; reason: Rejection }

export function checkRequest(existing: Interval[], request: Interval, rules: Rules): Verdict {
  if (!(request.start < request.end)) return { ok: false, reason: "invalid" }
  if (request.start < rules.open || request.end > rules.close) return { ok: false, reason: "outside-hours" }
  const length = request.end - request.start
  if (length < rules.minLength) return { ok: false, reason: "too-short" }
  if (length > rules.maxLength) return { ok: false, reason: "too-long" }
  if ((request.start - rules.open) % rules.granularity !== 0) return { ok: false, reason: "off-grid" }

  for (const b of existing) {
    // the request must also leave the buffer before the NEXT booking
    const requestBlockedUntil = request.end + rules.bufferAfter
    const existingBlockedUntil = b.end + rules.bufferAfter
    const clashesWithExisting = request.start < existingBlockedUntil && b.start < request.end
    const clashesWithBuffer = b.start < requestBlockedUntil && request.start < b.end
    if (clashesWithExisting && clashesWithBuffer) return { ok: false, reason: "conflict" }
    if (clashesWithExisting || clashesWithBuffer) return { ok: false, reason: "conflict" }
  }
  return { ok: true }
}

export function findSlots(existing: Interval[], length: number, rules: Rules): number[] {
  const slots: number[] = []
  for (let start = rules.open; start + length <= rules.close; start += rules.granularity) {
    if (checkRequest(existing, { start, end: start + length }, rules).ok) slots.push(start)
  }
  return slots
}

export function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = [...intervals].sort((a, b) => a.start - b.start || a.end - b.end)
  const out: Interval[] = []
  for (const cur of sorted) {
    const last = out[out.length - 1]
    if (last && cur.start <= last.end) last.end = Math.max(last.end, cur.end)
    else out.push({ start: cur.start, end: cur.end })
  }
  return out
}

/** Total minutes covered by the intervals (overlaps counted once). */
export function coveredMinutes(intervals: Interval[]): number {
  return mergeIntervals(intervals).reduce((sum, i) => sum + (i.end - i.start), 0)
}
