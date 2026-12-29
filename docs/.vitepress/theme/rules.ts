// 历次用过的子网分配规则。输入是各子网当时的读数，输出是合计为 1 的份额，没有人合格时全为 0。
export function normalize(list: number[]) {
  const sum = list.reduce((a, b) => a + b, 0);
  return list.map((n) => (sum > 0 ? n / sum : 0));
}

// 三次方价格门槛：刚好等于门槛时通过一半。
export const pass = (share: number, bar: number) => (share > 0 ? 1 / (1 + (bar / share) ** 3) : 0);
const gate = (shares: number[], bar: number) => normalize(shares.map((share) => share * pass(share, bar)));

// 根网投票：给过正票的验证者，全部质押都算进支持度。
export function rootVote(stakes: number[], votes: number[]) {
  const score = stakes.reduce((sum, stake, i) => sum + stake * votes[i], 0);
  const support = stakes.reduce((sum, stake, i) => sum + (votes[i] > 0 ? stake : 0), 0);
  const agreed = 1 / (1 + Math.exp(-10 * (support - 0.5)));
  return { score, support, agreed, weight: score * agreed };
}

// TaoFlow：零下限、指数 1。
export const flowShares = (flows: number[]) => normalize(flows.map((flow) => Math.max(0, flow)));

// 烧毁惩罚的四种写法。甲乙价格相同，根比例 1/4 与 1/2，只有甲扣下 burned，门槛固定为 1/3。
export function burnShares(burned: number) {
  const plain = normalize([1 - burned, 1]);
  return {
    v421: normalize([(1 - burned) / 4, 1 / 2])[0],
    v432: plain[0],
    v440: gate(plain, 1 / 3)[0],
    v505: 1 / 2,
  };
}

export interface Subnet {
  vote: number;
  price: number;
  flow: number;
  burned: number; // 扣下的矿工奖励比例
  immature: number; // 未成熟资金比例
}

// 同一组子网按七个时期的规则各算一遍。门槛在教学里取第二名，主网先后是第 32、48 名。
export const eras = [
  { key: "vote", name: "根网投票", short: "投票", from: "2023-10-02", read: "vote", cut: undefined, gated: false },
  { key: "price", name: "平滑价格", short: "价格", from: "2025-02-13", read: "price", cut: undefined, gated: false },
  { key: "flow", name: "净流入", short: "流入", from: "2025-11-04", read: "flow", cut: undefined, gated: false },
  { key: "burn", name: "价格，扣烧毁", short: "扣烧毁", from: "2026-06-23", read: "price", cut: "burned", gated: false },
  { key: "gate", name: "再加门槛", short: "加门槛", from: "2026-07-27", read: "price", cut: "burned", gated: true },
  { key: "free", name: "不再扣烧毁", short: "取消扣减", from: "2026-12-15", read: "price", cut: undefined, gated: true },
  { key: "young", name: "扣未成熟资金", short: "未成熟折扣", from: "2026-12-18", read: "price", cut: "immature", gated: true },
] as const;
export type Era = (typeof eras)[number];

export function replay({ read, cut, gated }: Era, subnets: Subnet[]) {
  const raw = subnets.map((subnet) => Math.max(0, subnet[read]));
  const kept = raw.map((n, i) => n * (1 - (cut ? subnets[i][cut] : 0)));
  const sum = kept.reduce((a, b) => a + b, 0);
  const said = normalize(kept);
  const bar = gated ? [...said].sort((a, b) => b - a)[1] : 0;
  return {
    said, // 这条规则认的占比
    lost: raw.map((n, i) => (sum > 0 ? (n - kept[i]) / sum : 0)), // 被扣掉的，和占比用同一把尺子
    bar,
    paid: gated ? gate(said, bar) : said,
  };
}
