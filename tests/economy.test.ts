import assert from "node:assert/strict";
import test from "node:test";
import {
  allocate,
  issuanceSchedule,
  simulatePool,
  simulateSubnetBusiness,
  swap,
  updateBalancerWeights,
  withdraw,
} from "../docs/.vitepress/theme/economy.ts";

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} ≠ ${expected}`);
}

test("三网分别占 32、9、1 份，丙成熟后与乙同分", () => {
  const rows = allocate(0.04, 0.5);
  [32, 9, 1].forEach((n, i) => close(rows[i].tao, n / 84));
  close(allocate(0.04, 0)[2].tao, 0.09);
  close(allocate(0.04, 1)[2].tao, 0);
  const changed = allocate(0.06, 0);
  close(changed[2].passed, 0.5);
  close(
    changed.reduce((total, row) => total + row.tao, 0),
    0.5,
  );

  // 冻结门槛 θ = 2/7 时，丙成熟后价格占比 s = 1/4 < 2/7，通过率低于刷新门槛时的 1/2
  const frozen = allocate(0.04, 0, { freezeBar: true });
  close(frozen[2].bar, 2 / 7);
  assert.ok(frozen[2].passed < 0.5);

  // 开启资金流门槛（中点 2、温度 1，甲乙丙流量第 3、2、1 名），复现正文 62.20% / 32.52% / 5.28%
  const gated = allocate(0.04, 0.5, { flowGate: true });
  assert.ok(Math.abs(gated[0].finalShare - 0.621956) < 1e-5);
  assert.ok(Math.abs(gated[1].finalShare - 0.325211) < 1e-5);
  assert.ok(Math.abs(gated[2].finalShare - 0.052833) < 1e-5);
  // 价格步骤为零的子网不参加流量排名
  assert.equal(allocate(0.04, 1, { flowGate: true })[2].flowRank, 0);
});

test("对调兑换方向时权重也要对调", () => {
  const received = swap(10, 90, 1000, 2 / 3);
  close(received, 190);
  close(swap(received, 810, 100, 1 / 3), 10);
});

test("个人份额分摊抽成后的奖励，池深影响成交而不改变现价", () => {
  const start = withdraw(100, 0.1, false);
  const shallow = withdraw(20, 0.1, false);
  close(start.initial, 10);
  close(start.reward, 0.45);
  close(start.tao, 1045 / 1010.45);
  close(start.spot, shallow.spot);
  assert.ok(start.tao > 1 && shallow.tao < 1);
  const paid = withdraw(100, 0.1, true);
  close(paid.fee, (10.45 * 33) / 65535);
  close(paid.tao, (100 * (10.45 - paid.fee)) / (1010.45 - paid.fee));
  close(withdraw(100, 0.18, false).reward, 0.41);

  const exact = withdraw(100, 0.1, false, { exactSharePool: true });
  close(exact.shareDenominator, 1005);
  close(exact.reward, 450 / 1005);
  const bothFees = withdraw(100, 0.1, true, { entryFee: true });
  assert.ok(bothFees.initial < 10 && bothFees.tao < paid.tao);
});

test("供应门槛精确触发减半，Burn 不推迟减半而 Recycle 按净增量推迟", () => {
  assert.equal(issuanceSchedule(0, 0).blockEmission, 1);
  assert.equal(issuanceSchedule(10_499_999.5, 0).blockEmission, 1);
  assert.equal(issuanceSchedule(10_500_000, 0).blockEmission, 0.5);
  assert.equal(issuanceSchedule(15_749_999.5, 0).blockEmission, 0.5);
  assert.equal(issuanceSchedule(15_750_000, 0).blockEmission, 0.25);
  assert.equal(issuanceSchedule(18_375_000, 0).blockEmission, 0.125);
  assert.equal(issuanceSchedule(21_000_000, 100).blockEmission, 0);

  const burnZero = issuanceSchedule(11_871_744, 0, "burn");
  const burnTaxed = issuanceSchedule(11_871_744, 400, "burn");
  const recycleTaxed = issuanceSchedule(11_871_744, 400, "recycle");
  close(burnZero.daysToNext!, 3_878_256 / 3_600);
  close(burnTaxed.daysToNext!, burnZero.daysToNext!);
  assert.equal(burnTaxed.dailyCirculatingNet, 3_200);
  assert.equal(burnTaxed.dailyIssuanceAdvance, 3_600);
  close(recycleTaxed.daysToNext!, 3_878_256 / 3_200);
  assert.equal(issuanceSchedule(11_871_744, 3_600, "recycle").daysToNext, null);
});

test("协议双边注资更新权重后边际现价不变，池税不改现价但扩大滑点", () => {
  for (const [dt, da] of [
    [0, 100],
    [50, 0],
    [12.34, 243.27],
  ]) {
    const beforePrice = (1000 / 4000) * (0.6 / 0.4);
    const { nextTaoWeight, nextAlphaWeight, inBounds } = updateBalancerWeights(
      1000,
      4000,
      0.4,
      dt,
      da,
    );
    assert.ok(inBounds);
    const afterPrice = ((1000 + dt) / (4000 + da)) * (nextAlphaWeight / nextTaoWeight);
    close(afterPrice, beforePrice);
  }

  const fresh = simulatePool({
    taoReserve: 100,
    alphaReserve: 1000,
    taoWeight: 0.5,
    direction: "sell",
    amountIn: 100,
    chargeFee: false,
    afterYearTax: false,
  });
  const taxed = simulatePool({
    taoReserve: 100,
    alphaReserve: 1000,
    taoWeight: 0.5,
    direction: "sell",
    amountIn: 100,
    chargeFee: false,
    afterYearTax: true,
  });
  close(fresh.spotBefore, taxed.spotBefore);
  assert.ok(taxed.amountOut < fresh.amountOut);
  assert.ok(taxed.slippage > fresh.slippage);
  close(fresh.paperMarketCap, 200);
  close(fresh.extractableTao, (100 * 2000) / 3000);
});

test("子网经营模型区分账面补贴、池深变现与外部客户收入", () => {
  const r48 = simulateSubnetBusiness({
    spotPrice: 0.005618,
    poolTao: 600,
    taoUsd: 165,
    externalUsd: 0,
    ownerCostUsd: 25_000,
    minerCostUsd: 45_000,
    alphaHalved: false,
  });
  assert.equal(r48.monthlyGrossAlpha, 216_000);
  assert.equal(r48.ownerDailyAlpha, 1_296);
  // 与正文 SN17 约 3.60 万美元账面月额一致（30 × 1,296 × 0.005618 × 165 = 36,040.5936）
  close(r48.ownerPaperUsd, 36_040.5936);
  assert.ok(r48.ownerSubsidyUsd < r48.ownerPaperUsd);
  assert.ok(r48.ownerNetUsd > 0 && r48.minerNetUsd > 0);

  // 跌至第 80 名且无外部收入时，双方均亏损；补入外部收入后矿工端扭亏
  const r80 = simulateSubnetBusiness({
    spotPrice: 0.0015,
    poolTao: 200,
    taoUsd: 165,
    externalUsd: 0,
    ownerCostUsd: 25_000,
    minerCostUsd: 45_000,
    alphaHalved: false,
  });
  assert.ok(r80.ownerNetUsd < 0 && r80.minerNetUsd < 0);
  const r80WithClients = simulateSubnetBusiness({
    spotPrice: 0.0015,
    poolTao: 200,
    taoUsd: 165,
    externalUsd: 50_000,
    ownerCostUsd: 25_000,
    minerCostUsd: 45_000,
    alphaHalved: true,
  });
  assert.ok(r80WithClients.minerNetUsd > 0);
});
