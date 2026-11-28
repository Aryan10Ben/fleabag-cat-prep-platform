import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateCalculator } from "../src/lib/calculator";
test("calculator obeys multiplication and division precedence", () => {
  assert.equal(evaluateCalculator("2+3*4"), 14);
  assert.equal(evaluateCalculator("8/2*3"), 12);
  assert.equal(evaluateCalculator("5-2-1"), 2);
});
test("calculator supports decimal, signed and scientific display values", () => {
  assert.equal(evaluateCalculator("-.5+2.5"), 2);
  assert.equal(evaluateCalculator("5*-2"), -10);
  assert.equal(evaluateCalculator("1e+21/1e+20"), 10);
});
test("calculator rejects invalid expressions and non-finite results", () => {
  for (const s of ["", "2+", "1/0", "2**3", "1;2", "1..2", "NaN", "1e999", "1".repeat(257)]) assert.throws(() => evaluateCalculator(s));
});
