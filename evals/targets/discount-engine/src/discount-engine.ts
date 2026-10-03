/**
 * Discount engine: prices a cart with coupons.
 *
 * Money is in integer cents. Percent discounts round DOWN to a whole cent; tax rounds half up.
 *
 * Rules
 *  - Expired coupons (expiresAt <= now) are rejected with reason "expired".
 *  - A coupon is limited to the items whose category it lists (all items when it lists none). The
 *    eligible amount is the subtotal of those items; `minSubtotalCents` is checked against it.
 *  - Duplicate codes count once (the first wins).
 *  - Among the valid non-stackable coupons only the one giving the largest discount applies; the others
 *    are rejected with reason "not-best". Stackable coupons then apply in the order given, each on what is
 *    left of the eligible amount after earlier discounts.
 *  - Total discount never exceeds 50 % of the subtotal (rounded down).
 *  - A "shipping" coupon makes shipping free (its value is ignored) and gives no money discount.
 *  - Tax is charged on (subtotal - discount), not on shipping. The total is never negative.
 */

export interface Item { sku: string; unitCents: number; qty: number; category: string }

export interface Coupon {
  code: string
  kind: "percent" | "fixed" | "shipping"
  value: number
  minSubtotalCents?: number
  categories?: string[]
  stackable: boolean
  expiresAt?: number
}

export interface Context { now: number; shippingCents: number; taxBps: number }

export interface Quote {
  subtotalCents: number
  discountCents: number
  shippingCents: number
  taxCents: number
  totalCents: number
  applied: string[]
  rejected: { code: string; reason: "expired" | "invalid" | "below-minimum" | "not-best" | "duplicate" }[]
}

const MAX_DISCOUNT_SHARE_PERCENT = 50

function eligibleCents(items: Item[], coupon: Coupon): number {
  return items
    .filter((i) => !coupon.categories || coupon.categories.length === 0 || coupon.categories.includes(i.category))
    .reduce((sum, i) => sum + i.unitCents * i.qty, 0)
}

function discountFor(coupon: Coupon, available: number): number {
  if (coupon.kind === "percent") return Math.floor((available * coupon.value) / 100)
  if (coupon.kind === "fixed") return Math.min(coupon.value, available)
  return 0
}

export function quote(items: Item[], coupons: Coupon[], ctx: Context): Quote {
  const subtotalCents = items.reduce((sum, i) => sum + i.unitCents * i.qty, 0)
  const rejected: Quote["rejected"] = []
  const seen = new Set<string>()
  const valid: { coupon: Coupon; eligible: number }[] = []

  for (const coupon of coupons) {
    if (seen.has(coupon.code)) {
      rejected.push({ code: coupon.code, reason: "duplicate" })
      continue
    }
    seen.add(coupon.code)
    if (coupon.expiresAt !== undefined && coupon.expiresAt <= ctx.now) {
      rejected.push({ code: coupon.code, reason: "expired" })
      continue
    }
    const invalidPercent = coupon.kind === "percent" && (coupon.value < 0 || coupon.value > 100)
    const invalidFixed = coupon.kind === "fixed" && coupon.value < 0
    if (invalidPercent || invalidFixed) {
      rejected.push({ code: coupon.code, reason: "invalid" })
      continue
    }
    const eligible = eligibleCents(items, coupon)
    if (coupon.minSubtotalCents !== undefined && eligible < coupon.minSubtotalCents) {
      rejected.push({ code: coupon.code, reason: "below-minimum" })
      continue
    }
    valid.push({ coupon, eligible })
  }

  const applied: string[] = []
  let discountCents = 0
  let freeShipping = false
  const remaining = new Map<Coupon, number>(valid.map((v) => [v.coupon, v.eligible]))

  // 1) best non-stackable money coupon
  const nonStackable = valid.filter((v) => !v.coupon.stackable && v.coupon.kind !== "shipping")
  let best: (typeof valid)[number] | undefined
  for (const v of nonStackable) {
    if (!best || discountFor(v.coupon, v.eligible) > discountFor(best.coupon, best.eligible)) best = v
  }
  for (const v of nonStackable) {
    if (v !== best) rejected.push({ code: v.coupon.code, reason: "not-best" })
  }
  let used = 0
  if (best) {
    const d = discountFor(best.coupon, best.eligible)
    discountCents += d
    used += d
    applied.push(best.coupon.code)
  }

  // 2) stackable money coupons, in order, each on what is left of its eligible amount
  for (const v of valid) {
    if (v.coupon.kind === "shipping") continue
    if (!v.coupon.stackable) continue
    const left = Math.max(0, (remaining.get(v.coupon) as number) - used)
    const d = discountFor(v.coupon, left)
    discountCents += d
    used += d
    applied.push(v.coupon.code)
  }

  // 3) shipping coupons
  for (const v of valid) {
    if (v.coupon.kind !== "shipping") continue
    freeShipping = true
    applied.push(v.coupon.code)
  }

  const cap = Math.floor((subtotalCents * MAX_DISCOUNT_SHARE_PERCENT) / 100)
  if (discountCents > cap) discountCents = cap

  const shippingCents = freeShipping ? 0 : ctx.shippingCents
  const taxable = subtotalCents - discountCents
  const taxCents = Math.floor((taxable * ctx.taxBps + 5000) / 10000)
  const totalCents = Math.max(0, taxable + taxCents + shippingCents)

  return { subtotalCents, discountCents, shippingCents, taxCents, totalCents, applied, rejected }
}
