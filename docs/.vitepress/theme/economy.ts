// 三个合格子网，门槛刚刷新，取第二名。只允许改变丙，甲乙的权重始终为正。
export function allocate(thirdPrice: number, immature: number) {
  const prices = [0.08, 0.04, thirdPrice * (1 - immature)];
  const totalPrice = prices[0] + prices[1] + prices[2];
  const shares = prices.map((price) => price / totalPrice);
  const bar = [...shares].sort((a, b) => b - a)[1];
  const passed = shares.map((s) => (s === 0 ? 0 : 1 / (1 + (bar / s) ** 3)));
  const weights = shares.map((share, i) => share * passed[i]);
  const totalWeight = weights[0] + weights[1] + weights[2];
  return prices.map((price, i) => ({
    price,
    passed: passed[i],
    tao: (0.5 * weights[i]) / totalWeight,
  }));
}

// 单步兑换的实数模型。输入已扣费用，两个权重之和为 1。
export function swap(input: number, reserveIn: number, reserveOut: number, weightIn: number) {
  return reserveOut * (1 - (reserveIn / (reserveIn + input)) ** (weightIn / (1 - weightIn)));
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
