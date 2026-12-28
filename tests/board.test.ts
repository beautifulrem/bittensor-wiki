import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { cut, project } from "../docs/.vitepress/theme/board.ts";
import { shares } from "../docs/.vitepress/theme/live.ts";
import { faces, fitView, touch } from "../docs/.vitepress/theme/solids.ts";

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

test("fitView 让场地的八个角都落在留白以内", () => {
  for (const [yaw, wide] of [
    [-0.42, 1.7],
    [1.1, 0.8],
  ]) {
    const view = fitView(yaw, 0.5, wide, [7, 2, 5], [0.05, 0.1, 0.08]);
    const spots = [-3.5, 3.5].flatMap((x) =>
      [0, 2].flatMap((y) => [-2.5, 2.5].map((z) => project(view, wide, [x, y, z]))),
    );
    for (const { x, y } of spots) {
      assert.ok(x > 0.04 && x < 0.96 && y > 0.09 && y < 0.93, `${x}, ${y}`);
    }
  }
});

test("touch 找到离镜头最近的一块", () => {
  const view = fitView(0, 0.5, 1.5, [4, 1, 4], [0, 0, 0]);
  const box = { x: 0, w: 1, d: 1, h: 1 };
  const solids = [
    { ...box, key: "后", z: -1.5 },
    { ...box, key: "前", z: 1 },
  ];
  const at = (z: number) => project(view, 1.5, [0, 0.5, z]);
  assert.equal(touch(view, 1.5, at(1.5).x, at(1.5).y, solids).found, 1);
  assert.equal(touch(view, 1.5, 0.02, 0.98, solids).found, -1);
});

test("faces 先画被挡住的一块，不论谁的中心更近", () => {
  const long = { key: "长", x: 0, z: 0, w: 8, d: 1, h: 0.3 };
  const small = { key: "小", x: -3.5, z: 0, w: 0.5, d: 0.8, h: 1, y: 0.3 }; // 叠在长台的远端，中心离镜头更远
  const behind = { key: "后", x: 3, z: -1.2, w: 1, d: 1, h: 2 };
  const view = fitView(0.3, 0.42, 1.5, [8, 3, 4], [0, 0, 0]);
  for (const solids of [[small, long, behind], [behind, small, long]]) {
    const drawn = [...new Set(faces(view, 1.5, solids).map(({ solid }) => solid))];
    assert.deepEqual(drawn, [behind, long, small]);
  }
});
