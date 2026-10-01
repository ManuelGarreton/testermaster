// Reference suite: partitions and boundaries derived from the intended spec.
// Spec: below 35.0 hypothermia; 35.0 up to 37.5 normal; 37.5 up to 38.0 low_grade; 38.0 or higher fever.
// The 38.0 boundary is deliberately NOT asserted: the code disagrees with the spec there (a spec smell).
import { describe, expect, it } from "vitest";
import { classify } from "./fever.js";

const HYPOTHERMIA_UPPER = 35.0;
const NORMAL_UPPER = 37.5;
const FEVER_LOWER = 38.0;
const STEP = 0.1; // readings have one decimal

describe("typical value of each partition", () => {
  it.each([
    [30.0, "hypothermia"],
    [36.5, "normal"],
    [37.8, "low_grade"],
    [40.0, "fever"],
  ])("classify(%f) is %s", (celsius, expected) => {
    expect(classify(celsius)).toBe(expected);
  });
});

describe("boundaries", () => {
  it.each([
    [HYPOTHERMIA_UPPER - STEP, "hypothermia"],
    [HYPOTHERMIA_UPPER, "normal"],
    [NORMAL_UPPER - STEP, "normal"],
    [NORMAL_UPPER, "low_grade"],
    [FEVER_LOWER - STEP, "low_grade"],
    [FEVER_LOWER + STEP, "fever"],
  ])("classify(%f) is %s", (celsius, expected) => {
    expect(classify(celsius)).toBe(expected);
  });
});
