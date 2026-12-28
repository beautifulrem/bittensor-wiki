function sum(values: number[]) {
  return values.reduce((a, b) => a + b, 0);
}

function normalize(values: number[]) {
  const total = sum(values);
  return values.map((x) => x / total);
}

const KAPPA = 32767 / 65535;

// 从高分往下累计支持它的质押，第一个够到 κ 的分数就是这名矿工的共识上限。
function cap(scores: number[], stake: number[]) {
  return Math.max(
    ...scores.filter((level) => sum(stake.filter((_, i) => scores[i] >= level)) >= KAPPA),
  );
}

// 每行一名矿工，每列一名验证者。返回上限、削平后的分数和矿工奖励占比。
export function consensus(scores: number[][], stake: number[]) {
  const caps = scores.map((row) => cap(row, stake));
  const clipped = scores.map((row, j) => row.map((x) => Math.min(x, caps[j])));
  const incentive = normalize(clipped.map((row) => sum(row.map((x, i) => x * stake[i]))));
  return { caps, clipped, incentive };
}

// 仅用于正文的两名矿工，固定甲乙的评分。
function inputs(percent: number, penalty: number) {
  const stake = [(70 - percent) / 100, 0.3, percent / 100];
  const weights = [
    [0.2, 0.2, 0.9],
    [0.8, 0.8, 0.1],
  ];
  const weighted = (column: number[]) => column.map((x, i) => x * stake[i]);
  const { caps, clipped, incentive } = consensus(weights, stake);
  const scores = weights.map((column, j) =>
    column.map((x, i) => (1 - penalty) * x + penalty * clipped[j][i]),
  );
  return {
    stake,
    capA: caps[0],
    capB: caps[1],
    incentive,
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
