// 事件页里“换一种情形会怎样”的图。数字都取自所在页面。
export interface Bar {
  height: number; // 0 到 1，同一组里按比例
  text: string; // 写在柱顶
  look?: "result" | "lost" | "same"; // 蓝、斜线、灰，不写是黑
  count?: [number, number]; // 不画柱子，改画一格一格的积木：共有几格，其中几格立起来
}
interface Case {
  name: string;
  result: string; // *…* 之间用蓝字
  note: string;
  bars: Bar[];
}
export interface Comparison {
  ask: string;
  bars: [name: string, note?: string][]; // 各柱的名字，每种情形都一样
  cases: Case[] | ((value: number) => Case[]); // 有 dial 时随它变
  caption?: string;
  dial?: { name: string; unit: string; bar: number; min: number; max: number; step: number; start: number }; // 第几根柱子能拖，拖到 max 是满高
}

const same = (text: string, height = 1): Bar => ({ height, text, look: "same" });
const settled = (text: string, height: number): Bar => ({ height, text, look: "result" });
const waiting: Bar = { height: 0, text: "" };
const takeover = (cost: string, cheap: number, short: number): Bar[] => [
  settled(cost, +cost.replace(",", "") / 3915),
  { height: 0, text: cheap + " 个", count: [88, cheap] },
  { height: 0, text: short + " 个", count: [88, short] },
];

export const comparisons: Record<string, Comparison> = {
  "sn28-weights": {
    ask: "根网质押加进来，哪个百分比会变？",
    bars: [["SN28 份额", "占全网"], ["本地质押", "占内部权重"], ["根网质押", "占内部权重"]],
    cases: [
      { name: "只有本地质押", result: "本地质押说了算，SN28 仍分到全网的 *1%*", note: "本地贡献 5，没有根网质押。", bars: [settled("1%", 0.01), { height: 1, text: "100%" }, waiting] },
      { name: "加上根网质押", result: "根网占内部权重的 95%，SN28 仍分到全网的 *1%*", note: "本地贡献 5，折算后的根网贡献 95。", bars: [settled("1%", 0.01), { height: 0.05, text: "5%" }, { height: 0.95, text: "95%" }] },
    ],
    caption: "都是教学假设。第一根以全网为 100%，后两根以 SN28 内部为 100%。",
  },
  "halving-block": {
    ask: "越过 1,050 万的那一块，自己发多少？",
    bars: [["7,103,974", "13:31:12"], ["7,103,975", "13:31:24"], ["7,103,976", "13:31:36"]],
    cases: [
      { name: "第 974 块", result: "计数还不到 1,050 万，发 *1 TAO*", note: "这一块结束时，计数是 10,499,999.69。", bars: [settled("1 TAO", 1), waiting, waiting] },
      { name: "第 975 块", result: "开始时还差 0.31 枚，仍发 *1 TAO*", note: "这一块结束时，计数是 10,500,000.69，越过了线。", bars: [{ height: 1, text: "1 TAO" }, settled("1 TAO", 1), waiting] },
      { name: "第 976 块", result: "开始时已经过线，只发 *0.5 TAO*", note: "这一块结束时，计数是 10,500,001.19。", bars: [{ height: 1, text: "1 TAO" }, { height: 1, text: "1 TAO" }, settled("0.5 TAO", 0.5)] },
    ],
    caption: "柱高是该块的发行预算，时间为 UTC。",
  },
  "halving-subnet": {
    ask: "全网减半，子网里的人少拿多少？",
    bars: [["全网预算", "TAO"], ["分给子网", "TAO"], ["配对入池", "TAO"], ["剩余", "TAO"], ["参与者", "alpha"]],
    cases: [
      { name: "减半前", result: "参与者侧每块 *1 枚 alpha*", note: "该子网占全网份额的 2%。", bars: [same("1"), same("0.02"), same("0.01"), same("0.01"), settled("1", 1)] },
      { name: "减半后", result: "TAO 各项减半，参与者侧仍是 *1 枚 alpha*", note: "池价每枚 0.01 TAO，本子网的 alpha 还没减半。", bars: [same("0.5", 0.5), same("0.01", 0.5), same("0.005", 0.5), same("0.005", 0.5), settled("1", 1)] },
    ],
    caption: "每根柱以自己减半前的数为满高。",
  },
  "covenant-emission": {
    ask: "排放归零的那一块，停的是哪一份？",
    bars: [["SN39", "TAO"], ["SN39", "alpha"], ["SN3", "TAO"], ["SN3", "alpha"], ["SN81", "TAO"], ["SN81", "alpha"]],
    cases: [
      { name: "归零前一块", result: "两份都在发", note: "TAO 是入池的，单位 rao。alpha 发给参与者，单位枚。", bars: [{ height: 1, text: "9,102" }, settled("1", 1), { height: 1, text: "274,201" }, settled("1", 1), { height: 1, text: "966,552" }, settled("1", 1)] },
      { name: "归零的一块", result: "入池的 TAO 停了，参与者侧仍是 *每块 1 枚 alpha*", note: "三个子网都一样，个人到账另看结算。", bars: [{ height: 0, text: "0" }, settled("1", 1), { height: 0, text: "0" }, settled("1", 1), { height: 0, text: "0" }, settled("1", 1)] },
    ],
    caption: "每根柱以自己前一块的数为满高，三个子网的 TAO 不能互相比高低。",
  },
  "takeover-cost": {
    ask: "两次改动，让接管变便宜还是变贵？",
    bars: [["成本中位数", "TAO"], ["不到 1,000", "TAO"], ["买不到", "足够 alpha"]],
    cases: [
      { name: "修改前", result: "接管成本的中位数是 *2,182 TAO*", note: "88 个子网里，13 个不到 1,000 TAO 就能接管。", bars: takeover("2,182", 13, 2) },
      { name: "v446", result: "只改分母，中位数降到 *1,765 TAO*", note: "不到 1,000 TAO 就能接管的增加到 23 个。", bars: takeover("1,765", 23, 1) },
      { name: "v447", result: "改看单个 hotkey，中位数升到 *3,915 TAO*", note: "21 个子网在市场上已经买不到足够的 alpha。", bars: takeover("3,915", 5, 21) },
    ],
    caption: "一小块是一个子网，两边各 88 块，只表示个数，不对应具体子网。",
  },
  "limit-gate": {
    ask: "两次改动，各影响了什么？",
    bars: [["名额", "一块一个"], ["门槛", "占比"], ["本子网", "占比"], ["通过系数"]],
    dial: { name: "本子网占全网", unit: "%", bar: 2, min: 0.2, max: 4, step: 0.1, start: 1 },
    cases: (own) =>
      [
        { name: "改动之前", seats: 128, gate: 2, note: "第 32 名占 2%" },
        { name: "名额加到 160", seats: 160, gate: 2, note: "多出 32 个空位，门槛没动" },
        { name: "门槛移到第 48 名", seats: 160, gate: 1, note: "第 48 名占 1%" },
      ].map(({ name, seats, gate, note }) => {
        const pass = 1 / (1 + (gate / own) ** 3);
        const text = (pass * 100).toFixed(1) + "%";
        return {
          name,
          result: `占 ${own}% 的子网，通过系数 *${text}*`,
          note: `${note}。1 ÷ (1 + (${gate} ÷ ${own})³) = ${text}`,
          bars: [
            { height: 0, text: String(seats), count: [seats, 128] },
            { height: gate / 4, text: gate + "%", look: "same" },
            { height: own / 4, text: own + "%" },
            settled(text, pass),
          ],
        };
      }),
    caption: "两个名次的占比是假设。通过系数还要经全网归一化，才是最终份额。",
  },
};
