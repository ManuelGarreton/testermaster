/**
 * Order lifecycle: a pure state machine for an e-commerce order.
 *
 * States:  draft → placed → paid → packed → shipped → delivered
 *          plus `cancelled` and `refunded`.
 *
 * Money is in integer cents. Times are epoch milliseconds supplied by the caller.
 * `applyEvent` never mutates its input: it returns a new order or an error code.
 */

export type OrderState =
  | "draft" | "placed" | "paid" | "packed" | "shipped" | "delivered" | "cancelled" | "refunded"

export type OrderEvent =
  | { type: "place"; at: number }
  | { type: "pay"; at: number; amountCents: number }
  | { type: "pack"; at: number }
  | { type: "ship"; at: number; carrier: string }
  | { type: "deliver"; at: number }
  | { type: "cancel"; at: number }
  | { type: "refund"; at: number; amountCents: number }

export interface Transition { from: OrderState; to: OrderState; at: number }

export interface Order {
  id: string
  state: OrderState
  totalCents: number
  paidCents: number
  refundedCents: number
  paidAt?: number
  deliveredAt?: number
  carrier?: string
  history: Transition[]
}

export type ErrorCode =
  | "invalid-transition" | "empty-order" | "wrong-amount" | "overpayment" | "cancel-window-closed"
  | "missing-carrier" | "refund-window-closed" | "refund-exceeds-paid" | "time-travel" | "bad-amount"

export type Result = { ok: true; order: Order } | { ok: false; error: ErrorCode }

/** An order paid more than this long ago can no longer be cancelled. */
export const CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000
/** A delivered order can only be refunded within this long after delivery. */
export const REFUND_WINDOW_MS = 30 * 24 * 60 * 60 * 1000

export function newOrder(id: string, totalCents: number): Order {
  return { id, state: "draft", totalCents, paidCents: 0, refundedCents: 0, history: [] }
}

function move(order: Order, to: OrderState, at: number, patch: Partial<Order> = {}): Result {
  return {
    ok: true,
    order: { ...order, ...patch, state: to, history: [...order.history, { from: order.state, to, at }] },
  }
}

const fail = (error: ErrorCode): Result => ({ ok: false, error })

export function applyEvent(order: Order, event: OrderEvent): Result {
  const last = order.history[order.history.length - 1]
  if (last && event.at < last.at) return fail("time-travel")

  switch (event.type) {
    case "place": {
      if (order.state !== "draft") return fail("invalid-transition")
      if (order.totalCents <= 0) return fail("empty-order")
      return move(order, "placed", event.at)
    }

    case "pay": {
      if (order.state !== "placed") return fail("invalid-transition")
      if (!Number.isInteger(event.amountCents) || event.amountCents <= 0) return fail("bad-amount")
      const remaining = order.totalCents - order.paidCents
      if (event.amountCents > remaining) return fail("overpayment")
      const paidCents = order.paidCents + event.amountCents
      if (paidCents === order.totalCents) return move(order, "paid", event.at, { paidCents, paidAt: event.at })
      // partial payment: still waiting for the rest, but the payment is recorded
      return { ok: true, order: { ...order, paidCents, history: [...order.history, { from: "placed", to: "placed", at: event.at }] } }
    }

    case "pack": {
      if (order.state !== "paid") return fail("invalid-transition")
      return move(order, "packed", event.at)
    }

    case "ship": {
      if (order.state !== "packed") return fail("invalid-transition")
      if (!event.carrier || event.carrier.trim() === "") return fail("missing-carrier")
      return move(order, "shipped", event.at, { carrier: event.carrier.trim() })
    }

    case "deliver": {
      if (order.state !== "shipped") return fail("invalid-transition")
      return move(order, "delivered", event.at, { deliveredAt: event.at })
    }

    case "cancel": {
      if (order.state === "placed") return move(order, "cancelled", event.at)
      if (order.state === "paid") {
        // paidAt is always set once the order is paid
        if (event.at - (order.paidAt as number) > CANCEL_WINDOW_MS) return fail("cancel-window-closed")
        return move(order, "cancelled", event.at)
      }
      return fail("invalid-transition")
    }

    case "refund": {
      if (order.state !== "delivered" && order.state !== "cancelled") return fail("invalid-transition")
      if (!Number.isInteger(event.amountCents) || event.amountCents <= 0) return fail("bad-amount")
      if (order.state === "delivered" && event.at - (order.deliveredAt as number) > REFUND_WINDOW_MS)
        return fail("refund-window-closed")
      const refundable = order.paidCents - order.refundedCents
      if (event.amountCents > refundable) return fail("refund-exceeds-paid")
      const refundedCents = order.refundedCents + event.amountCents
      if (refundedCents === order.paidCents) return move(order, "refunded", event.at, { refundedCents })
      // partial refund keeps the current state
      return { ok: true, order: { ...order, refundedCents, history: [...order.history, { from: order.state, to: order.state, at: event.at }] } }
    }
  }
}

/** Amount still owed to the customer after a cancellation (0 when nothing was paid or already refunded). */
export function refundDue(order: Order): number {
  if (order.state !== "cancelled") return 0
  return order.paidCents - order.refundedCents
}
