/**
 * Sliding-window rate limiter with a penalty box.
 *
 * Each key may make `limit` allowed requests per `windowMs`. A request at time t counts the allowed
 * requests recorded in the half-open window (t - windowMs, t]: a request made exactly `windowMs`
 * ago no longer counts.
 *
 * Penalty: after `strikes` consecutive denials, the key is blocked for `blockMs` (measured from the
 * moment of the last denial). While blocked every request is denied without being recorded. An allowed
 * request resets the consecutive-denial counter. `reset(key)` forgets everything about a key.
 *
 * The clock is injected so the limiter is deterministic.
 */

export interface Options {
  limit: number
  windowMs: number
  strikes: number
  blockMs: number
  now: () => number
}

export interface Decision {
  allowed: boolean
  /** Allowed requests still available in the current window after this decision. */
  remaining: number
  /** Milliseconds until the caller may try again; 0 when allowed. */
  retryAfterMs: number
  blocked: boolean
}

interface KeyState {
  hits: number[]
  denials: number
  blockedUntil: number
}

export function createLimiter(options: Options) {
  const { limit, windowMs, strikes, blockMs, now } = options
  if (limit < 1 || windowMs < 1 || strikes < 1 || blockMs < 0) throw new Error("invalid options")
  const keys = new Map<string, KeyState>()

  function stateFor(key: string): KeyState {
    let s = keys.get(key)
    if (!s) {
      s = { hits: [], denials: 0, blockedUntil: 0 }
      keys.set(key, s)
    }
    return s
  }

  function prune(s: KeyState, t: number): void {
    s.hits = s.hits.filter((h) => h > t - windowMs)
  }

  function check(key: string): Decision {
    const t = now()
    const s = stateFor(key)

    if (t < s.blockedUntil) {
      return { allowed: false, remaining: 0, retryAfterMs: s.blockedUntil - t, blocked: true }
    }

    prune(s, t)

    if (s.hits.length < limit) {
      s.hits.push(t)
      s.denials = 0
      return { allowed: true, remaining: limit - s.hits.length, retryAfterMs: 0, blocked: false }
    }

    s.denials += 1
    if (s.denials >= strikes) {
      s.blockedUntil = t + blockMs
      s.denials = 0
      return { allowed: false, remaining: 0, retryAfterMs: blockMs, blocked: blockMs > 0 }
    }
    const oldest = s.hits[0]
    return { allowed: false, remaining: 0, retryAfterMs: oldest + windowMs - t, blocked: false }
  }

  function reset(key: string): void {
    keys.delete(key)
  }

  /** Drops keys with nothing left to remember. Returns how many were removed. */
  function sweep(): number {
    const t = now()
    let removed = 0
    for (const [key, s] of keys) {
      prune(s, t)
      if (s.hits.length === 0 && s.denials === 0 && t >= s.blockedUntil) {
        keys.delete(key)
        removed += 1
      }
    }
    return removed
  }

  return { check, reset, sweep, size: () => keys.size }
}
