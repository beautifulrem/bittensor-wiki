import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { cut } from "../docs/.vitepress/theme/board.ts";
import { shares } from "../docs/.vitepress/theme/live.ts";

const { subnets } = JSON.parse(
  readFileSync(new URL("../docs/.vitepress/theme/network.json", import.meta.url), "utf8"),
);

test("每个子网的切面铺满整块，互不重叠，面积等于份额", () => {
  for (const { netuid, paid, owned } of subnets) {
    const pieces = cut(paid, owned);
    assert.equal(pieces.length, paid.length);
    let area = 0;
    for (const p of pieces) {
      assert.ok(Math.abs(p.w * p.d - p.share) < 1e-9, `SN${netuid} UID ${p.uid}`);
      assert.ok(p.x > -1e-9 && p.z > -1e-9 && p.x + p.w < 1 + 1e-9 && p.z + p.d < 1 + 1e-9);
      area += p.share;
    }
    assert.ok(Math.abs(area - 1) < 1e-9);
    if (pieces.length > 60) continue; // 两两比较只抽切块少的子网
    pieces.forEach((a, i) =>
      pieces.slice(i + 1).forEach((b) => {
        const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const z = Math.min(a.z + a.d, b.z + b.d) - Math.max(a.z, b.z);
        assert.ok(x < 1e-9 || z < 1e-9, `SN${netuid} 的 UID ${a.uid} 与 ${b.uid} 重叠`);
      }),
    );
  }
});

test("归子网主的切块单独标出", () => {
  const pieces = cut(
    [
      [0, 50],
      [7, 30],
      [9, 20],
    ],
    [7],
  );
  assert.deepEqual(
    pieces.filter((p) => p.owned).map((p) => [p.uid, p.share]),
    [[7, 0.3]],
  );
});

test("解出链上编码的激励列表", () => {
  assert.deepEqual(shares("0x0c0000ffff0100"), [0, 65535, 1]);
  assert.deepEqual(shares("0x0104" + "0200".repeat(256)), Array(256).fill(2));
});
