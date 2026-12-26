function sum(values: number[]) {
  return values.reduce((a, b) => a + b, 0);
}

function normalize(values: number[]) {
  const total = sum(values);
  return values.map((x) => x / total);
}

// 仅用于正文的两名矿工，固定甲乙的评分。整数百分点下，50% 已超过 32767/65535。
function inputs(percent: number, penalty: number) {
  const stake = [(70 - percent) / 100, 0.3, percent / 100];
  const capA = percent >= 50 ? 0.9 : 0.2;
  const capB = percent <= 50 ? 0.8 : 0.1;
  const weights = [
    [0.2, 0.2, 0.9],
    [0.8, 0.8, 0.1],
  ];
  const weighted = (column: number[]) => column.map((x, i) => x * stake[i]);
  const clipped = weights.map((column, j) => column.map((x) => Math.min(x, [capA, capB][j])));
  const scores = weights.map((column, j) =>
    column.map((x, i) => (1 - penalty) * x + penalty * clipped[j][i]),
  );
  return {
    stake,
    capA,
    capB,
    incentive: normalize(clipped.map((column) => sum(weighted(column)))),
    classic: scores.map((column) => normalize(weighted(column))),
    modern: scores,
  };
}

export function settle(percent: number, carry: boolean, rounds: number, penalty: number) {
  const current = inputs(percent, penalty);
  const old = inputs(20, penalty);
  const { stake, capA, capB, incentive } = current;
  // 票和质押在移动后保持不变。无历史时，共同的系数在列归一化中抵消。
  const retention = carry ? 0.9 ** rounds : 0;
  function contributions(version: "classic" | "modern") {
    const shares = current[version].map((column, j) =>
      normalize(column.map((x, i) => (1 - retention) * x + retention * old[version][j][i])),
    );
    return stake.map((_, i) => sum(shares.map((column, j) => column[i] * incentive[j])));
  }

  return {
    capA,
    capB,
    incentive,
    classic: normalize(contributions("classic")),
    modern: normalize(contributions("modern").map((x, i) => x * stake[i])),
  };
}
