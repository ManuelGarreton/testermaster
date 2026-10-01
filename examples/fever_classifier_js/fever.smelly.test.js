// A deliberately smelly suite: run `adapters/javascript/smells.mjs` on it to see the mechanical findings.
import { expect, it } from "vitest";
import { classify } from "./fever.js";

it("does everything", () => {
  for (const temp of [30.0, 36.0, 37.7]) {
    if (temp < 35) {
      expect(classify(temp)).toBe("hypothermia");
    }
  }
  expect(classify(36.6)).toBe("normal");
  expect(classify(36.6)).toBe("normal");
  const started = Date.now();
  expect(started).toBeGreaterThan(0);
});

it("checks nothing", () => {
  classify(40.0);
});

it.skip("is parked", () => {
  expect(classify(10)).toBe("hypothermia");
});
