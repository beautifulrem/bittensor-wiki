// 共识机的几何：质押从左侧分出色带，在闸口按矿工归拢，削平后的部分继续流向右侧。
export interface Flow {
  stake: number[];
  passed: number[][];
  cut: number[][];
  incentive: number[];
}

const GAP = 0.034; // 色块间距占图高的比例

function stack(sizes: number[], height: number, gap: number) {
  const usable = height - gap * (sizes.length - 1);
  let y = 0;
  return sizes.map((size) => {
    const box = { y, h: size * usable };
    y += box.h + gap;
    return box;
  });
}

function ribbon(x0: number, y0: number, h0: number, x1: number, y1: number, h1: number) {
  const mid = (x0 + x1) / 2;
  return `M${x0} ${y0}C${mid} ${y0} ${mid} ${y1} ${x1} ${y1}V${y1 + h1}C${mid} ${y1 + h1} ${mid} ${y0 + h0} ${x0} ${y0 + h0}Z`;
}

export function layout(flow: Flow, width: number, height: number, bar: number) {
  const gap = height * GAP;
  const gate = width * 0.6;
  const miners = flow.incentive.length;
  const left = stack(flow.stake, height, gap);
  const right = stack(flow.incentive, height, gap);
  const slots = stack(
    flow.incentive.map((_, j) =>
      flow.stake.reduce((n, _, i) => n + flow.passed[j][i] + flow.cut[j][i], 0),
    ),
    height,
    gap,
  );
  const leftUnit = height - gap * (flow.stake.length - 1);
  const slotUnit = height - gap * (miners - 1);
  const from = left.map((box) => box.y);
  const passed: { i: number; j: number; d: string }[] = [];
  const cut: { i: number; j: number; d: string; y: number; h: number }[] = [];
  const paid: { i: number; j: number; d: string }[] = [];

  for (let j = 0; j < miners; j++) {
    let at = slots[j].y;
    let to = right[j].y;
    const kept = flow.passed[j].reduce((a, b) => a + b, 0);
    const heads = flow.stake.map((_, i) => {
      const start = from[i];
      from[i] += (flow.passed[j][i] + flow.cut[j][i]) * leftUnit;
      return start;
    });
    flow.stake.forEach((_, i) => {
      const size = flow.passed[j][i];
      const h = size * slotUnit;
      const end = kept > 0 ? (size / kept) * right[j].h : 0;
      passed.push({ i, j, d: ribbon(bar, heads[i], size * leftUnit, gate, at, h) });
      paid.push({ i, j, d: ribbon(gate, at, h, width - bar, to, end) });
      at += h;
      to += end;
    });
    flow.stake.forEach((_, i) => {
      const size = flow.cut[j][i];
      const h = size * slotUnit;
      const start = heads[i] + flow.passed[j][i] * leftUnit;
      cut.push({ i, j, y: at, h, d: ribbon(bar, start, size * leftUnit, gate, at, h) });
      at += h;
    });
  }
  // 窄到看不见的色带不画，否则会留下一根描边。
  const seen = (size: number) => size > 1e-3;
  return {
    gate,
    left,
    right,
    slots,
    passed: passed.filter(({ i, j }) => seen(flow.passed[j][i])),
    cut: cut.filter(({ i, j }) => seen(flow.cut[j][i])),
    paid: paid.filter(({ i, j }) => seen(flow.passed[j][i])),
  };
}

// 指针在图高的 y 处时，最下面那位验证者的质押是多少，色块上沿才正好对准指针。
export const stakeAt = (y: number, count: number) => (1 - y) / (1 - GAP * (count - 1));

// 标签对准色块中点，挤在一起时彼此让开，且不超出图的高度。
export function spread(boxes: { y: number; h: number }[], height: number, step: number) {
  const at = boxes.map((box) => box.y + box.h / 2);
  for (let i = 1; i < at.length; i++) at[i] = Math.max(at[i], at[i - 1] + step);
  for (let i = at.length - 1; i >= 0; i--) {
    at[i] = Math.min(at[i], i === at.length - 1 ? height : at[i + 1] - step);
  }
  return at;
}
