// 首页每个问题配的一件实物。都用同一批积木摆，数量取自快照、计算器或正文，换问题时积木直接移过去。
import { swap } from "./economy.ts";
import network from "./network.json";
import type { Mark, Solid } from "./solids.ts";
import { settle } from "./yuma.ts";

export interface Piece extends Omit<Solid, "key"> {
  tell?: string; // 指着它时写出来的字
}
export interface Thing {
  note: string;
  pieces: Piece[];
  marks: Omit<Mark, "key">[];
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
// 按「列、排、层」码成一垛
function pile(count: number, [across, deep]: number[], size: number, x: number, look: (i: number) => Partial<Piece>): Piece[] {
  return range(count).map((i) => ({
    x: x + ((i % across) - (across - 1) / 2) * size,
    z: ((Math.floor(i / across) % deep) - (deep - 1) / 2) * size,
    y: Math.floor(i / across / deep) * size,
    w: size - 0.04,
    d: size - 0.04,
    h: size - 0.03,
    ...look(i),
  }));
}
const day = (date: string) => Date.parse(date) / 864e5;

function split(): Thing {
  const parts = [
    { name: "矿工", count: 41, x: -2.4, look: { blue: 1 } },
    { name: "验证者", count: 41, x: 0.1, look: { tone: 0.5 } },
    { name: "子网主", count: 18, x: 2.6, look: { tone: 1 } },
  ];
  return {
    note: "100 alpha 按默认 41% / 41% / 18% 拆分：矿工 41、验证者 41、子网主 18（单个立方体代表 1 alpha）。",
    pieces: parts.flatMap(({ count, x, look }) => pile(count, [3, 3], 0.62, x, () => look)),
    marks: parts.map(({ name, count, x, look }) => ({ at: [x, 0, 1], text: `${name} ${count}`, side: "bottom", blue: !!look.blue })),
  };
}
function sales(): Thing {
  const left = (sold: number) => 100 - swap(sold, 1000, 100, 0.5); // 卖出这么多以后，池里剩的 TAO
  const got = range(8).map((i) => left(i * 100) - left(i * 100 + 100));
  const X = (i: number) => (i - 3.5) * 0.88;
  const h = (tao: number) => tao * 0.26;
  return {
    note: "初始储备 100 TAO 与 1,000 alpha，连续八次各卖出 100 alpha：黑柱为按初始现价折算的 10 TAO，蓝柱为扣除滑点后实际换回的 TAO。",
    pieces: got.flatMap((tao, i) => [
      { x: X(i), z: -0.75, w: 0.8, d: 1.2, h: h(10), tell: "按初始现价折算 10 TAO" },
      { x: X(i), z: 0.85, w: 0.8, d: 1.2, h: h(tao), blue: 1, tell: `第 ${i + 1} 次换回 ${tao.toFixed(2)} TAO` },
    ]),
    marks: [
      { at: [X(0), h(10), -1.35], text: "初始现价 10" },
      { at: [X(0), 0, 1.5], text: got[0].toFixed(2), note: "第 1 次", side: "bottom", blue: true },
      { at: [X(7), 0, 1.5], text: got[7].toFixed(2), note: "第 8 次", side: "bottom", blue: true },
    ],
  };
}
function seats(): Thing {
  const { paid, uids } = network.subnets.find(({ netuid }) => netuid === 64)!;
  const shares = new Map(paid as [number, number][]);
  const sum = paid.reduce((n, [, share]) => n + share, 0);
  const most = Math.max(...shares.values());
  const best = paid.find(([, share]) => share === most)![0];
  const at = (uid: number) => ({ x: ((uid % 16) - 7.5) * 0.4, z: (Math.floor(uid / 16) - 7.5) * 0.3 });
  const { x, z } = at(best);
  return {
    note: `主网区块 ${network.block.toLocaleString("en-US")} 快照中，SN64 已注册 ${uids} 个 UID，仅 ${paid.length} 个席位获得非零激励，其余灰柱均为零。`,
    pieces: range(uids).map((uid) => {
      const share = shares.get(uid) ?? 0;
      const tell = `UID ${uid} ${share ? `激励占 ${((share / sum) * 100).toFixed(1)}%` : "激励为 0"}`;
      return { ...at(uid), w: 0.37, d: 0.27, h: 0.1 + (share / most) * 2.7, blue: Number(share > 0), tone: share ? 0 : 0.5, tell };
    }),
    marks: [{ at: [x, 2.8, z], text: `头名占 ${((most / sum) * 100).toFixed(1)}%`, blue: true }],
  };
}
function cliff(): Thing {
  const X = (n: number) => (n - 50) * 0.335;
  const h = (share: number) => share * 4.6;
  const dividend = (n: number) => settle(n, true, 1, 1).modern[2];
  return {
    note: `评分矩阵固定，验证者丙的质押占比从 40% 增至 60%：Yuma 3 首轮结算中，49% 质押对应 ${(dividend(49) * 100).toFixed(0)}% 分红，升至 51% 时跃升为 ${(dividend(51) * 100).toFixed(0)}%。`,
    pieces: range(21).flatMap((i) => [
      { x: X(40 + i), z: -0.7, w: 0.31, d: 1.1, h: h((40 + i) / 100), tell: `质押 ${40 + i}%` },
      { x: X(40 + i), z: 0.75, w: 0.31, d: 1.1, h: h(dividend(40 + i)), blue: 1, tell: `质押 ${40 + i}%，分红 ${(dividend(40 + i) * 100).toFixed(0)}%` },
    ]),
    marks: [
      { at: [X(40), h(0.4), -1.25], text: "质押 40%" },
      { at: [X(60), h(0.6), -1.25], text: "60%" },
      { at: [X(50), 0, 1.35], text: "50%", side: "bottom" },
      { at: [X(43), 0, 1.35], text: "分红", side: "bottom", blue: true },
    ],
  };
}
function queue(): Thing {
  const list = [...network.subnets].sort((a, b) => b.tao - a.tao);
  const [first, edge] = [list[0].tao, list[47].tao];
  const at = (i: number) => ({ x: ((i % 16) - 7.5) * 0.43, z: (Math.floor(i / 16) - 4.5) * 0.45 });
  const h = (tao: number) => 0.12 + (tao / first) * 2.7;
  const last = at(47);
  return {
    note: `主网区块 ${network.block.toLocaleString("en-US")} 快照中，${list.length} 个非根子网按折算日排放量降序排列，蓝柱标出第 48 名价格门槛位置。`,
    pieces: list.map(({ netuid, name, tao }, i) => ({
      ...at(i),
      w: 0.39,
      d: 0.41,
      h: h(tao),
      tone: i < 48 ? 0 : 0.5,
      blue: Number(i === 47),
      tell: `第 ${i + 1} 名 ${name || "SN" + netuid} ${tao}`,
    })),
    marks: [
      { at: [at(0).x, h(first), at(0).z], text: "第 1 名", note: String(first) },
      { at: [last.x + 0.2, h(edge), last.z], text: "第 48 名", note: String(edge), side: "right", blue: true },
    ],
  };
}
function gap(): Thing {
  return {
    note: "主网非根子网名额上限已扩至 160 个，官方子网指南仍滞后记为 128 个，蓝色标出新增的 32 个槽位。",
    pieces: pile(160, [8, 4], 0.6, 0, (i) => ({ blue: Number(i >= 128) })),
    marks: [
      { at: [-2.4, 1.2, -1.2], text: "文档 128", side: "left" },
      { at: [-2.4, 2.7, -1.2], text: "新增 32", side: "left", blue: true },
      { at: [0, 3, -1.2], text: "链上 160" },
    ],
  };
}
function eras(): Thing {
  const starts: [string, string][] = [
    ["2021-01-03", "单一网络"],
    ["2023-03-20", "管理定额"],
    ["2023-10-02", "根网投票"],
    ["2025-02-13", "平滑价格"],
    ["2025-11-04", "净流入"],
    ["2026-06-23", "价格与门槛"],
  ];
  const [from, to] = [day(starts[0][0]), day("2026-12-26")];
  const X = (date: number) => ((date - from) / (to - from) - 0.5) * 7;
  const parts = starts.map(([date, name], i) => {
    const [a, b] = [X(day(date)), X(i + 1 < starts.length ? day(starts[i + 1][0]) : to)];
    return { name, date, x: (a + b) / 2, w: b - a - 0.05, h: 0.45 + i * 0.6, blue: Number(i === starts.length - 1) };
  });
  return {
    note: "子网间 TAO 排放分配历经六代规则更替，各阶横宽对应主网生效时长，蓝色为现行带成熟度折扣的价格门槛模型。",
    pieces: parts.map(({ name, date, x, w, h, blue }) => ({ x, z: 0, w, d: 2.6, h, blue, tone: blue ? 0 : 0.5, tell: `${name}，${date} 起` })),
    marks: parts.map(({ name, x, h, blue }) => ({ at: [x, h, -1.3], text: name, blue: !!blue })),
  };
}

export const things: Record<string, Thing> = {
  network: split(),
  tao: sales(),
  mining: seats(),
  validator: cliff(),
  subnet: queue(),
  source: gap(),
  history: eras(),
};
