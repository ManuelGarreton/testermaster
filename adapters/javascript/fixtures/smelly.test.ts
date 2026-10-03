import { describe, it, expect } from "vitest"
import type { Config } from "./types"

interface Case { input: number; label: string }

describe("smelly (TypeScript fixture, not run by vitest)", () => {
  it("has conditional logic and magic numbers", () => {
    const cases: Case[] = [{ input: 41, label: "a" }]
    for (const c of cases) {
      if (c.input > 40) expect(c.input * 2).toBe(82)
    }
  })
  it("is assertion free", () => {
    const x = (1 + 1) as number
    void x
  })
})
