// 事件页里“换一种情形会怎样”的图：一个能拖的量，加上几种情形。数字都取自所在页面。
import { lasting } from "./incidents.ts";
import type { Vector } from "./board.ts";
import type { Handle, Mark, Solid } from "./solids.ts";

interface Scene {
  solids: Solid[];
  marks: Mark[];
  handle: Pick<Handle, "at" | "along">;
}
export interface Comparison {
  ask: string;
  cases?: string[]; // 按钮，一打开选最后一个
  dial: { name: string; min: number; max: number; step: number; start: number; read: (value: number) => string };
  tell: (value: number, n: number) => [result: string, note: string]; // *…* 之间用蓝字
  goal: (value: number, n: number) => number[]; // 用弹簧跟随的量
  draw: (now: number[], value: number, n: number, narrow: boolean) => Scene;
  stage: Vector;
  tall: [wide: number, phone: number]; // 图的高度，像素
  lines: 1 | 2; // 手机上结果最多占几行
  pitch: number;
  caption?: string;
}

const part = (n: number) => Math.min(1, Math.max(0, n));
const list = <T>(length: number, make: (i: number) => T) => Array.from({ length }, (_, i) => make(i));
// 满高的柱子，得到的一截是蓝色，被截掉的画斜线
const column = (key: string, at: Pick<Solid, "x" | "z" | "w" | "d">, tall: number, got: number): Solid[] => [
  { ...at, key, h: tall * got, y: 0.08, blue: 1 },
  { ...at, key: key + " cut", h: tall * (1 - got), y: 0.08 + tall * got, tone: 1 },
];

const W = 9; // 各图一样宽
const START = 35; // 09-14 14:35，从 14:00 数的分钟
const END = 147; // 16:27
const clock = (minute: number) => `${14 + Math.floor(minute / 60)}:${String(minute % 60).padStart(2, "0")}`;
const WALLETS = ["Talisman", "Taostats", "Crucible", "Nova", "tao.app", "TAO.com", "taoswap"];

export const comparisons: Record<string, Comparison> = {
  "sn28-weights": {
    ask: "根网质押并入前后的子网内部权重与全网份额",
    dial: { name: "根网占内部权重", min: 0, max: 95, step: 1, start: 95, read: (value) => value + "%" },
    tell: (value) => [
      `根网占内部权重的 ${value}%，SN28 仍分到全网的 *1%*`,
      `本地贡献 5，折算后的根网贡献 ${+((5 * value) / (100 - value)).toFixed(1)}。`,
    ],
    goal: (value) => [value / 100],
    draw([root], value, _, narrow) {
      const [bar, cell] = [{ z: -0.95, d: 1.2, h: 1.35, y: 0.12 }, W / 20];
      const cut = W / 2 - W * root;
      const name = (key: string, text: string, x: number, w: number): Mark =>
        w > 1.7
          ? { key, text, at: [x, 0.75, -0.35], side: "on", pale: key === "root" }
          : { key, text, at: [Math.max(x, 0.9 - W / 2), 1.47, -1.55] };
      return {
        solids: [
          { key: "inside", x: 0, z: -0.95, w: W, d: 1.3, h: 0.12, blue: 1 },
          { ...bar, key: "own", x: (cut - W / 2) / 2, w: W * (1 - root), tone: 0.5 },
          { ...bar, key: "root", x: (cut + W / 2) / 2, w: W * root },
          ...list(100, (i): Solid => {
            const one = i === 9; // 紧挨着放大的那一块
            return { key: "cell" + i, x: ((i % 20) + 0.5) * cell - W / 2, z: (Math.floor(i / 20) + 0.5) * cell - 0.25, w: cell - 0.06, d: cell - 0.06, h: one ? 0.4 : 0.2, tone: one ? 0 : 0.5, blue: Number(one) };
          }),
        ],
        marks: [
          name("own", `本地 ${100 - value}%`, (cut - W / 2) / 2, W * (1 - root)),
          ...(value ? [name("root", `根网 ${value}%`, (cut + W / 2) / 2, W * root)] : []),
          { key: "net", at: [0, 0, 2.25], text: narrow ? "全网 100 格，后排展示 SN28 内部结构" : "全网 100 格（蓝色 1 格为 SN28），后排展示 SN28 内部权重结构", side: "bottom" },
        ],
        handle: { at: [cut, 1.47, -0.4], along: [-W / 100, 0, 0] },
      };
    },
    stage: [W, 1.5, 3.7],
    tall: [330, 230],
    lines: 2,
    pitch: 0.62,
    caption: "按算例基准数值绘制。",
  },

  "covenant-emission": {
    ask: "流量均值跌破零线时的入池 TAO 与参与者 alpha 发放对照",
    dial: { name: "流量均值", min: -1, max: 1, step: 0.05, start: -0.6, read: (value) => value.toFixed(2).replace("-", "−") },
    tell: (value) => [
      value > 0 ? "双轨均正常发放，参与者侧每块 *1 枚 alpha*" : "入池 TAO 归零，参与者侧仍维持每块 *1 枚 alpha*",
      value > 0 ? "入池 TAO 随净流入均值等比增减。" : "三个样本子网均同此规则，个人实收另按 tempo 结算。",
    ],
    goal: (value) => [value],
    draw([flow], value, _, narrow) {
      const [left, zero] = [-3.4, 1.15];
      const swing = 1.05 * flow;
      const nets = [["SN39", 9102], ["SN3", 274201], ["SN81", 966552]] as const;
      const spot = (i: number) => 2.3 * i - 0.85;
      return {
        solids: [
          { key: "zero", x: left, z: 0, w: 2.2, d: 1.9, h: 0.07, y: zero - 0.07, tone: 0.5, loose: true },
          ...[-1, 1].map((side) => ({ key: "post" + side, x: left + side * 1.06, z: 0, w: 0.09, d: 0.09, h: zero - 0.07 })),
          { key: "flow", x: left, z: 0, w: 1.3, d: 1.2, h: Math.abs(swing), y: swing > 0 ? zero : zero - 0.07 + swing },
          { key: "base", x: spot(1), z: 0, w: 6.9, d: 2.5, h: 0.08, tone: 0.5 },
          ...nets.flatMap(([name, rao], i): Solid[] => [
            ...column(name, { x: spot(i), z: -0.6, w: 1.9, d: 1 }, (2.1 * rao) / 966552, part(flow)),
            { key: "alpha" + i, x: spot(i), z: 0.65, w: 1.9, d: 0.9, h: 0.62, y: 0.08, blue: 1 },
          ]),
        ],
        marks: [
          { key: "zero", at: [left - 1.1, zero, 0.95], text: "0", side: "right" },
          { key: "flow", at: [left, 0, 1.25], text: "流量均值", side: "bottom" },
          ...nets.flatMap(([name, rao], i): Mark[] => [
            { key: name, at: [spot(i), 0, 1.25], text: name, side: "bottom" },
            { key: name + "tao", at: [spot(i), 0.08 + (2.1 * rao) / 966552, -0.6], text: Math.round(rao * part(value)).toLocaleString("en-US") + " rao" },
            { key: name + "alpha", at: [spot(i), 0.4, 1.1], text: narrow ? "1 枚" : "1 枚 alpha", side: "on", pale: true },
          ]),
        ],
        handle: { at: [left, zero + swing, 0.6], along: [0, 1.05, 0] },
      };
    },
    stage: [W + 0.1, 2.3, 2.6],
    tall: [350, 250],
    lines: 2,
    pitch: 0.42,
    caption: "后排表示各子网入池 TAO（斜纹代表停发份额，流量均值为 1 时对应归零前一块读数），前排表示参与者侧固定铸造的 alpha。",
  },

  "wallet-outage": {
    ask: "元数据哈希校验升级期间钱包中断与链上出块对照",
    dial: { name: "09-14，UTC", min: 0, max: 180, step: 1, start: END, read: clock },
    tell(value) {
      if (value < START) return ["约 14:35 前，客户端验签与链上出块均正常", "运行时 456、457 上线后，启用元数据摘要校验的钱包与交易前端无法提交交易。"];
      const long = Math.min(value, END) - START;
      const chain = `链上持续出块约 *${long * 5} 块*`;
      return value < END
        ? [`客户端中断已达 *${lasting(long)}*，${chain}`, "携带 metadata hash 校验的签名交易在入池阶段被拒收。"]
        : [`客户端共中断约 *${lasting(long)}*，${chain}`, "运行时 458 补入元数据摘要后恢复；起止时刻为约数，块数按 12 秒/块折算。"];
    },
    goal: (value) => [value, ...WALLETS.map(() => Number(value < START || value >= END))],
    draw([now, ...up], value, _, narrow) {
      const across = narrow ? 4 : 7;
      const [wide, deep] = [W / across, narrow ? 1.1 : 1.4];
      const spot = (i: number) => [((i % across) + 0.5) * wide - W / 2, narrow ? Math.floor(i / 4) * 1.2 - 0.2 : 0.3];
      const rail = narrow ? 1.95 : 1.4;
      const at = (minute: number) => (minute / 180 - 0.5) * W;
      return {
        solids: [
          ...list(36, (i): Solid => ({ key: "chain" + i, x: at(i * 5 + 2.5), z: -1.35, w: 0.21, d: 1, h: 0.08 + 0.75 * part(now / 5 - i), tone: 0.5 })),
          ...WALLETS.map((name, i): Solid => {
            const [x, z] = spot(i);
            const off = value >= START && value < END;
            return { key: name, x, z, w: wide - 0.08, d: deep, h: 0.1 + 0.75 * up[i], tone: off ? 1 : 0, blue: Number(value >= END) };
          }),
          { key: "rail", x: 0, z: rail, w: W, d: 0.12, h: 0.06 },
          ...[0, 60, 120, 180].map((minute) => ({ key: "tick" + minute, x: at(minute), z: rail + 0.1, w: 0.05, d: 0.3, h: 0.06 })),
        ],
        marks: [
          { key: "chain", at: [-W / 2, 0.08 + 0.75 * part(now / 5), -1.35], text: "链" },
          ...WALLETS.map((name, i): Mark => {
            const [x, z] = spot(i);
            const off = value >= START && value < END;
            return { key: name, at: off ? [x, 0.1, z] : [x, 0.45, z + deep / 2], text: name, side: "on", pale: !off };
          }),
          { key: "now", at: [at(now), 0, rail + 0.45], text: clock(value), side: "bottom", blue: true },
          ...[0, 60, 120, 180].filter((minute) => Math.abs(minute - now) > 20).map((minute): Mark => ({ key: "t" + minute, at: [at(minute), 0, rail + 0.2], text: clock(minute), side: "bottom" })),
        ],
        handle: { at: [at(now), 0.06, rail], along: [W / 180, 0, 0] },
      };
    },
    stage: [W, 0.95, 4],
    tall: [320, 260],
    lines: 2,
    pitch: 0.62,
    caption: "后排每根柱体对应 25 个区块，前排列出点名受影响的 7 个钱包与交易平台。",
  },

  "sn7-slash": {
    ask: "SN7 超时误判漏洞期间的到账结算与押金罚没流向",
    cases: ["正常判定", "漏洞期间"],
    dial: { name: "兑换结算阶段", min: 0, max: 3, step: 0.05, start: 3, read: (value) => ["兑换开始", "已到账", "已判定", "已结算"][Math.floor(value)] },
    tell(value, n) {
      const note = n ? "10-20 06:22 至 07:10 的 48 分钟内，已履约兑换被漏洞误标为超时。" : "仅在矿工逾期未交割时罚没押金赔付吃单方。";
      if (value < 1) return ["矿工在目标链向吃单方划转资产", note];
      if (value < 2) return ["目标链已到账，等待验证者核验事件", note];
      if (value < 3) return [`验证者将该笔兑换判定为*${n ? "超时" : "完成"}*`, note];
      return [n ? "资产已到账，履约押金亦被划归*吃单方*" : "资产已到账，履约押金退回*矿工*", note];
    },
    goal: (value, n) => [value, n * part(value - 2), part(value - 1), value],
    draw([step, moved, judged, rail], value, n) {
      const [miner, user] = [-3.2, 3.2];
      const lane = (n: number) => miner + (user - miner) * n;
      const hop = (n: number) => 0.5 * Math.sin(Math.PI * part(n));
      const at = (n: number) => (n / 3 - 0.5) * (W - 1.2);
      return {
        solids: [
          ...[miner, user].map((x) => ({ key: "base" + x, x, z: -0.1, w: 2.6, d: 2.5, h: 0.22, tone: 0.5 })),
          { key: "judge", x: 0, z: -0.1, w: 1.9, d: 2.5, h: 0.22, tone: 0.5 },
          { key: "verdict", x: 0, z: -0.3, w: 1.5, d: 0.9, y: 0.22, h: 0.85 * part(judged), tone: n ? 1 : 0.5 },
          { key: "paid", x: lane(part(step)) + 0.6, z: -0.3, w: 1.05, d: 1.4, y: 0.22 + hop(step), h: 0.75, blue: 1 },
          ...list(3, (i): Solid => {
            const gone = part(moved * 1.5 - (2 - i) * 0.25);
            return { key: "stake" + i, x: lane(gone) - 0.6, z: -0.3, w: 1.05, d: 1.4, y: 0.22 + 0.38 * i + hop(gone), h: 0.34 };
          }),
          { key: "rail", x: 0, z: 1.8, w: at(3) * 2, d: 0.12, h: 0.06 },
          ...list(4, (i) => ({ key: "tick" + i, x: at(i), z: 1.9, w: 0.05, d: 0.3, h: 0.06 })),
        ],
        marks: [
          { key: "stake", at: [lane(part(moved)) - 0.6, 1.36 + hop(moved), -0.95], text: "押金" },
          { key: "paid", at: [lane(part(step)) + 0.6, 0.97 + hop(step), -0.95], text: "交割资产", blue: true },
          { key: "miner", at: [miner, 0.22, 0.8], text: "矿工", side: "on" },
          { key: "user", at: [user, 0.22, 0.8], text: "用户", side: "on" },
          { key: "judge", at: [0, 0.22, 0.8], text: "验证者", side: "on" },
          ...["开始", "到账", "判定", "结算"].flatMap((text, i): Mark[] => (Math.abs(i - rail) < 0.3 ? [] : [{ key: "t" + i, at: [at(i), 0, 2], text, side: "bottom" }])),
          ...(value >= 2 ? [{ key: "verdict", at: [0, 0.65, 0.15] as Vector, text: n ? "超时" : "完成", side: "on" as const }] : []),
        ],
        handle: { at: [at(rail), 0.06, 1.8], along: [at(1) - at(0), 0, 0] },
      };
    },
    stage: [W, 1.4, 3.8],
    tall: [310, 220],
    lines: 1,
    pitch: 0.58,
    caption: "柱体数量仅作示意；官方周报未披露被误扣押金总额。",
  },

  "limit-gate": {
    ask: "子网名额扩容至 160 与价格门槛移至第 48 名的影响对照",
    cases: ["扩容之前", "名额扩至 160", "门槛移至第 48 名"],
    dial: { name: "本子网占全网", min: 0.2, max: 4, step: 0.1, start: 1, read: (value) => value + "%" },
    tell(value, n) {
      const gate = n < 2 ? 2 : 1;
      const pass = percent(gate, value);
      const note = ["基准第 32 名占 2%。", "新增 32 个子网空位，价格门槛维持第 32 名（2%）。", "基准第 48 名占 1%。"][n];
      return [`占 ${value}% 时，通过系数 *${pass}*`, `${note}1 ÷ (1 + (${gate} ÷ ${value})³) = ${pass}`];
    },
    goal: (value, n) => [value, n < 2 ? 2 : 1, n ? 160 : 128, passed(n < 2 ? 2 : 1, value)],
    draw([own, gate, seats, pass], value, n, narrow) {
      const tall = 2;
      const [cell, floor] = [0.225, { z: 0, d: 3, h: 0.08, tone: 0.5 }];
      return {
        solids: [
          { ...floor, key: "field", x: -3.1, w: 2.8 },
          { ...floor, key: "stand", x: 0.1, w: 3.3 },
          { ...floor, key: "end", x: 3.3, w: 2.4 },
          ...list(160, (i): Solid => ({
            key: "seat" + i,
            x: -3.1 + ((i % 12) - 5.5) * cell,
            z: (Math.floor(i / 12) - 6.5) * 0.205,
            w: cell - 0.04,
            d: 0.165,
            y: 0.08,
            h: 0.06 + 0.45 * part(seats - i),
            tone: seats > i ? 0 : 0.5,
          })),
          { key: "gate", x: -0.75, z: 0, w: 1.3, d: 2.2, y: 0.08, h: (tall * gate) / 4, tone: 0.5 },
          { key: "own", x: 0.85, z: 0, w: 1.3, d: 2.2, y: 0.08, h: (tall * own) / 4 },
          { key: "line", x: 0.1, z: 1.16, w: 3.1, d: 0.08, y: 0.05 + (tall * gate) / 4, h: 0.06, blue: 1, loose: true },
          ...column("pass", { x: 3.3, z: 0, w: 1.8, d: 2.2 }, tall, pass),
        ],
        marks: [
          { key: "seats", at: [-3.1, 0.6, -1.4], text: narrow ? String(n ? 160 : 128) : `${n ? 160 : 128} 个名额` },
          { key: "gate", at: [-0.75, 0.08 + (tall * gate) / 4, -1.1], text: (narrow ? "" : `第 ${n < 2 ? 32 : 48} 名 `) + `${n < 2 ? 2 : 1}%` },
          { key: "own", at: [0.85, 0.08 + (tall * own) / 4, -1.1], text: (narrow ? "" : "本子网 ") + value + "%" },
          { key: "pass", at: [3.3, 0.08 + tall, -1.1], text: percent(n < 2 ? 2 : 1, value), blue: true },
          { key: "seatname", at: [-3.1, 0, 1.55], text: "名额", side: "bottom" },
          { key: "share", at: [0.1, 0, 1.55], text: "占全网的比例", side: "bottom" },
          { key: "passname", at: [3.3, 0, 1.55], text: "通过系数", side: "bottom" },
        ],
        handle: { at: [0.85, 0.08 + (tall * own) / 4, 1.1], along: [0, tall / 4, 0] },
      };
    },
    stage: [W, 2.1, 3],
    tall: [350, 260],
    lines: 1,
    pitch: 0.46,
    caption: "蓝色横杆代表门槛占比（两档名次占比为算例设定值）；通过系数仍须与全网子网重新归一化后得出最终排放份额。",
  },
};

function passed(gate: number, own: number) {
  return 1 / (1 + (gate / own) ** 3);
}
function percent(gate: number, own: number) {
  return (passed(gate, own) * 100).toFixed(1) + "%";
}
