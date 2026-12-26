// 三个合格子网，门槛刚刷新，取第二名。只允许改变丙，甲乙的权重始终为正。
export interface AllocateOptions {
  freezeBar?: boolean;
  flowGate?: boolean;
  flowRanks?: [number, number, number];
}

// 三个合格子网，默认门槛刚刷新并取第二名；可选冻结缓存门槛或模拟开启资金流门槛（中点 2、温度 1）。
export function allocate(thirdPrice: number, immature: number, options: AllocateOptions = {}) {
  const prices = [0.08, 0.04, thirdPrice * (1 - immature)];
  const totalPrice = prices[0] + prices[1] + prices[2];
  const shares = prices.map((price) => (totalPrice > 0 ? price / totalPrice : 0));
  const bar = options.freezeBar ? 2 / 7 : [...shares].sort((a, b) => b - a)[1];
  const passed = shares.map((s) => (s === 0 ? 0 : 1 / (1 + (bar / s) ** 3)));
  const stage2 = shares.map((share, i) => share * passed[i]);

  const rawOrder = options.flowRanks ?? [3, 2, 1];
  const activeIndices = [0, 1, 2]
    .filter((i) => stage2[i] > 0)
    .sort((a, b) => rawOrder[a] - rawOrder[b]);
  const rankOf = [0, 0, 0];
  activeIndices.forEach((subnetIdx, pos) => {
    rankOf[subnetIdx] = pos + 1;
  });

  const flowMult = stage2.map((w, i) => {
    if (!options.flowGate || w === 0) return 1;
    return 1 / (1 + Math.exp((rankOf[i] - 2) / 1));
  });
  const weights = stage2.map((w, i) => w * flowMult[i]);
  const totalWeight = weights[0] + weights[1] + weights[2];
  return prices.map((price, i) => ({
    price,
    share: shares[i],
    bar,
    passed: passed[i],
    flowRank: rankOf[i],
    flowMult: flowMult[i],
    finalShare: totalWeight > 0 ? weights[i] / totalWeight : 0,
    tao: totalWeight > 0 ? (0.5 * weights[i]) / totalWeight : 0,
  }));
}

// 单步兑换的实数模型。输入已扣费用，两个权重之和为 1。
export function swap(input: number, reserveIn: number, reserveOut: number, weightIn: number) {
  return reserveOut * (1 - (reserveIn / (reserveIn + input)) ** (weightIn / (1 - weightIn)));
}

// 供应量驱动的减半档位，以及 Burn 与 Recycle 对两本账和下次减半间隔的影响。
export function issuanceSchedule(
  issuance: number,
  dailyRemoved: number,
  mode: "burn" | "recycle" = "burn",
) {
  const cap = 21_000_000;
  if (issuance >= cap) {
    return {
      cap,
      remainingShare: 0,
      residual: Number.POSITIVE_INFINITY,
      stage: null,
      blockEmission: 0,
      dailyGross: 0,
      nextThreshold: cap,
      gapToNext: 0,
      dailyIssuanceAdvance: mode === "recycle" ? -dailyRemoved : 0,
      dailyCirculatingNet: -dailyRemoved,
      daysToNext: null,
    };
  }
  const remaining = cap - issuance;
  const remainingShare = remaining / cap;
  const residual = Math.log2(cap / remaining);
  const stage = Math.floor(residual);
  const blockEmission = 1 / 2 ** stage;
  const dailyGross = 7200 * blockEmission;
  const nextThreshold = cap * (1 - 1 / 2 ** (stage + 1));
  const gapToNext = nextThreshold - issuance;
  const dailyIssuanceAdvance = mode === "burn" ? dailyGross : dailyGross - dailyRemoved;
  const dailyCirculatingNet = dailyGross - dailyRemoved;
  const daysToNext = dailyIssuanceAdvance > 0 ? gapToNext / dailyIssuanceAdvance : null;
  return {
    cap,
    remainingShare,
    residual,
    stage,
    blockEmission,
    dailyGross,
    nextThreshold,
    gapToNext,
    dailyIssuanceAdvance,
    dailyCirculatingNet,
    daysToNext,
  };
}

// 一个结算周期。小林买入时付了 1 TAO，退出时假设池子等权，现价 0.1 TAO/alpha。
export function withdraw(depth: number, take: number, chargeFee: boolean) {
  const initial = swap(1, 99, 1000, 0.5);
  const reward = 50 * (1 - take) * 0.01;
  const alpha = initial + reward;
  const fee = chargeFee ? (alpha * 33) / 65535 : 0;
  const tao = swap(alpha - fee, depth * 10, depth, 0.5);
  return { initial, reward, alpha, fee, spot: alpha * 0.1, tao };
}
