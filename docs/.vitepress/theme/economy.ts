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

// 协议双边注资后更新 Balancer 权重（对应 update_weights_for_added_liquidity），保持边际现价不变。
export function updateBalancerWeights(
  taoReserve: number,
  alphaReserve: number,
  taoWeight: number,
  taoDelta: number,
  alphaDelta: number,
) {
  const alphaWeight = 1 - taoWeight;
  const newTao = taoReserve + taoDelta;
  const newAlpha = alphaReserve + alphaDelta;
  const q1 = alphaWeight * taoReserve * newAlpha;
  const q2 = taoWeight * alphaReserve * newTao;
  const nextTaoWeight = q1 + q2 > 0 ? q2 / (q1 + q2) : 0.5;
  const inBounds = nextTaoWeight >= 0.01 && nextTaoWeight <= 0.99;
  return {
    nextTaoWeight,
    nextAlphaWeight: 1 - nextTaoWeight,
    inBounds,
  };
}

export interface PoolSimInput {
  taoReserve: number;
  alphaReserve: number;
  taoWeight: number;
  direction: "buy" | "sell";
  amountIn: number;
  chargeFee: boolean;
  afterYearTax: boolean;
  outsideAlpha?: number;
}

// 带权 AMM 单笔兑换、滑点、池税前后对照及池外账面市值与可兑现 TAO 对照。
export function simulatePool(params: PoolSimInput) {
  const taxFactor = params.afterYearTax ? 0.82 : 1;
  const tao0 = params.taoReserve * taxFactor;
  const alpha0 = params.alphaReserve * taxFactor;
  const wTao = params.taoWeight;
  const wAlpha = 1 - wTao;
  const spotBefore = (tao0 / alpha0) * (wAlpha / wTao);
  const fee = params.chargeFee ? (params.amountIn * 33) / 65535 : 0;
  const netIn = params.amountIn - fee;

  let exponent: number;
  let retainedRatio: number;
  let amountOut: number;
  let tao1: number;
  let alpha1: number;
  let effectivePrice: number;
  let slippage: number;

  if (params.direction === "buy") {
    exponent = wTao / wAlpha;
    retainedRatio = (tao0 / (tao0 + netIn)) ** exponent;
    amountOut = swap(netIn, tao0, alpha0, wTao);
    tao1 = tao0 + netIn;
    alpha1 = alpha0 - amountOut;
    effectivePrice = amountOut > 0 ? params.amountIn / amountOut : 0;
    slippage = spotBefore > 0 ? (effectivePrice - spotBefore) / spotBefore : 0;
  } else {
    exponent = wAlpha / wTao;
    retainedRatio = (alpha0 / (alpha0 + netIn)) ** exponent;
    amountOut = swap(netIn, alpha0, tao0, wAlpha);
    alpha1 = alpha0 + netIn;
    tao1 = tao0 - amountOut;
    effectivePrice = params.amountIn > 0 ? amountOut / params.amountIn : 0;
    slippage = spotBefore > 0 ? (spotBefore - effectivePrice) / spotBefore : 0;
  }

  const spotAfter = (tao1 / alpha1) * (wAlpha / wTao);
  const outside = params.outsideAlpha ?? 2000;
  const paperMarketCap = outside * spotBefore;
  const outsideNet = params.chargeFee ? outside * (1 - 33 / 65535) : outside;
  const extractableTao = swap(outsideNet, alpha0, tao0, wAlpha);

  return {
    tao0,
    alpha0,
    wTao,
    wAlpha,
    spotBefore,
    fee,
    netIn,
    exponent,
    retainedRatio,
    amountOut,
    tao1,
    alpha1,
    spotAfter,
    effectivePrice,
    slippage,
    outside,
    paperMarketCap,
    extractableTao,
  };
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

export interface WithdrawOptions {
  entryFee?: boolean;
  exactSharePool?: boolean;
}

// 一个结算周期。质押者买入时投入 1 TAO，退出时假设池子等权，现价 0.1 TAO/alpha。
export function withdraw(
  depth: number,
  take: number,
  chargeFee: boolean,
  options: WithdrawOptions = {},
) {
  const entryFeeTao = options.entryFee ? 33 / 65535 : 0;
  const initial = swap(1 - entryFeeTao, 99, 1000, 0.5);
  const validatorTakeAlpha = 50 * take;
  const nominatorAlpha = 50 - validatorTakeAlpha;
  const shareDenominator = options.exactSharePool ? 1000 + validatorTakeAlpha : 1000;
  const reward = (nominatorAlpha * initial) / shareDenominator;
  const alpha = initial + reward;
  const fee = chargeFee ? (alpha * 33) / 65535 : 0;
  const tao = swap(alpha - fee, depth * 10, depth, 0.5);
  return {
    entryFeeTao,
    initial,
    validatorTakeAlpha,
    nominatorAlpha,
    shareDenominator,
    reward,
    alpha,
    fee,
    spot: alpha * 0.1,
    tao,
  };
}

export interface BusinessSimInput {
  spotPrice: number;
  poolTao: number;
  taoUsd: number;
  externalUsd: number;
  ownerCostUsd: number;
  minerCostUsd: number;
  alphaHalved: boolean;
}

// 子网 30 天（216,000 块）经营收支模型：区分协议 alpha 补贴（含单日池滑点折算）与外部客户美元收入。
export function simulateSubnetBusiness(input: BusinessSimInput) {
  const alphaPerBlock = input.alphaHalved ? 0.5 : 1;
  const dailyGrossAlpha = 7200 * alphaPerBlock;
  const ownerDailyAlpha = dailyGrossAlpha * 0.18;
  const minerDailyAlpha = dailyGrossAlpha * 0.41;
  const combinedDailySell = ownerDailyAlpha + minerDailyAlpha;

  const alphaReserve = input.poolTao / input.spotPrice;
  const paperDailyTao = combinedDailySell * input.spotPrice;
  // 按每日合并卖盘对比当日池深，衡量流动性折价（假设次日由买盘将储备恢复到同量级；若无买盘托底则逐日恶化）
  const realizedDailyTao = swap(combinedDailySell, alphaReserve, input.poolTao, 0.5);
  const ownerShareOfSell = 0.18 / (0.18 + 0.41);
  const minerShareOfSell = 0.41 / (0.18 + 0.41);

  const ownerPaperUsd = 30 * ownerDailyAlpha * input.spotPrice * input.taoUsd;
  const minerPaperUsd = 30 * minerDailyAlpha * input.spotPrice * input.taoUsd;
  const ownerSubsidyUsd = 30 * realizedDailyTao * ownerShareOfSell * input.taoUsd;
  const minerSubsidyUsd = 30 * realizedDailyTao * minerShareOfSell * input.taoUsd;

  // 参照算力租赁常见分账：外部客户实付中 80% 结给提供硬件的矿工，20% 留归平台团队
  const ownerExternalUsd = input.externalUsd * 0.2;
  const minerExternalUsd = input.externalUsd * 0.8;

  const ownerNetUsd = ownerSubsidyUsd + ownerExternalUsd - input.ownerCostUsd;
  const minerNetUsd = minerSubsidyUsd + minerExternalUsd - input.minerCostUsd;

  return {
    monthlyGrossAlpha: 30 * dailyGrossAlpha,
    ownerDailyAlpha,
    minerDailyAlpha,
    paperDailyTao,
    realizedDailyTao,
    ownerPaperUsd,
    minerPaperUsd,
    ownerSubsidyUsd,
    minerSubsidyUsd,
    ownerExternalUsd,
    minerExternalUsd,
    ownerNetUsd,
    minerNetUsd,
  };
}
