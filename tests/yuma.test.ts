import assert from "node:assert/strict";
import test from "node:test";
import { settle } from "../docs/.vitepress/theme/yuma.ts";

function percentages(values: number[]) {
  return values.map((value) => (value * 100).toFixed(2));
}

test("无历史的第一轮复现两版逐格手算", () => {
  const result = settle(20, false, 1, 1);
  assert.deepEqual(percentages(result.incentive), ["23.26", "76.74"]);
  assert.deepEqual(percentages(result.classic), ["58.14", "34.88", "6.98"]);
  assert.deepEqual(percentages(result.modern), ["58.42", "35.05", "6.53"]);
});

test("一半质押同时够到两个上限，再移一点只改变 B 的上限", () => {
  const results = [49, 50, 51].map((n) => settle(n, true, 1, 1));
  assert.deepEqual(
    results.map((r) => [r.capA, r.capB]),
    [
      [0.2, 0.8],
      [0.9, 0.8],
      [0.9, 0.1],
    ],
  );
  assert.equal(percentages(results[1].classic)[2], "16.13");
  assert.equal(percentages(results[1].modern)[2], "39.76");
  assert.equal(percentages(results[2].incentive)[0], "84.78");
});

test("历史的影响逐轮衰减，β 只影响分红", () => {
  const one = settle(51, true, 1, 1);
  const later = settle(51, true, 10, 1);
  const changed = settle(51, true, 10, 0);
  for (const version of ["classic", "modern"] as const) {
    const target = settle(51, false, 1, 1)[version][2];
    assert.ok(Math.abs(later[version][2] - target) < Math.abs(one[version][2] - target));
    assert.notDeepEqual(later[version], changed[version]);
  }
  assert.deepEqual(later.incentive, changed.incentive);
});
