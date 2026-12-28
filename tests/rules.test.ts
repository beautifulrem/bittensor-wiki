import assert from "node:assert/strict";
import test from "node:test";
import { allocate } from "../docs/.vitepress/theme/economy.ts";
import { burnShares, eras, flowShares, pass, replay, rootVote } from "../docs/.vitepress/theme/rules.ts";

function close(actual: number, expected: number, within = 1e-10) {
  assert.ok(Math.abs(actual - expected) < within, `${actual} ≠ ${expected}`);
}

test("烧毁惩罚的四种写法与正文的分数一致", () => {
  const half = burnShares(0.5);
  close(half.v421, 1 / 5);
  close(half.v432, 1 / 3);
  close(half.v440, 9 / 41);
  close(half.v505, 1 / 2);
  close(burnShares(0.75).v440, 1853 / 40765);
  close(burnShares(1).v440, 0);
  close(burnShares(0).v440, 1 / 2);
});

test("0.001 的垫票借走整份支持度", () => {
  const [none, tiny] = [0, 0.001].map((vote) => rootVote([0.6, 0.4], [vote, 1]));
  close(none.weight, 0.1076, 1e-4);
  close(tiny.score, 0.4006);
  close(tiny.support, 1);
  close(tiny.weight / none.weight, 3.7, 0.01);
});

test("净流出按零算，其余按比例分", () => {
  assert.deepEqual(flowShares([-10, 6, 4]), [0, 0.6, 0.4]);
  assert.deepEqual(flowShares([-1, 0, -2]), [0, 0, 0]);
});

test("门槛从 2% 移到 1%，占 1% 的子网从 1/9 升到 1/2", () => {
  close(pass(0.01, 0.02), 1 / 9);
  close(pass(0.01, 0.01), 1 / 2);
});

test("同一组子网按七个时期重放", () => {
  const subnets = [
    { vote: 50, price: 0.08, flow: 1, burned: 0, immature: 0 },
    { vote: 25, price: 0.04, flow: 2, burned: 0.5, immature: 0 },
    { vote: 25, price: 0.04, flow: 1, burned: 0, immature: 0.5 },
  ];
  const paid = Object.fromEntries(eras.map((era) => [era.key, replay(era, subnets).paid]));
  assert.deepEqual(paid.vote, [0.5, 0.25, 0.25]);
  assert.deepEqual(paid.flow, [0.25, 0.5, 0.25]);
  allocate(0.04, 0.5).forEach((row, i) => close(paid.young[i], row.finalShare));
  // 加门槛时乙垫底，改扣新钱后换成丙
  assert.ok(paid.gate[1] < paid.gate[2] && paid.young[2] < paid.young[1]);
});
