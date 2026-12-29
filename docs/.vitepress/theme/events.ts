// 首页纸带上的事件。数字和说法都取自各自的事件页，柱高只在同一件事里按比例。
import { sections } from "../sections";

export interface Bar {
  value: number;
  lost?: number; // 在 value 上面再叠一段斜线，画失去的部分
  row?: number; // 按个数摆方块，每排几块
  top?: string; // 写在柱顶的数
  foot?: string; // 写在柱脚的说明
  look?: "settled" | "lost"; // 链上的结果是蓝色，损失是斜线，其余黑色
}
// cube 是方块的边长
const facts: Record<string, { fact: string; bars: Bar[]; cube?: number }> = {
  "2021-05-kusanagi-halt": {
    fact: "第一条网络 1 月启动，5 月中旬停摆，11 月 2 日以 Nakamoto 的名字重启。",
    bars: [
      { value: 4.4, top: "约 4 个半月", foot: "运行" },
      { value: 5.6, top: "约 5 个半月", foot: "停摆", look: "lost" },
    ],
  },
  "2023-06-miner-collusion": {
    fact: "6 月 15 日每块排放从 1 TAO 降到 0.1，7 月 4 日才恢复。矿工串通的说法没有核实。",
    bars: [
      { value: 1, top: "1 TAO", foot: "原来每块" },
      { value: 0.1, top: "0.1 TAO", foot: "约 19 天里", look: "settled" },
    ],
  },
  "2024-07-pypi-theft": {
    fact: "PyPI 上的 bittensor 6.12.2 藏有窃取密钥的代码。起诉状列出三波盗取，合计 61,793.90 TAO。",
    bars: [
      { value: 1030.9, top: "1,030.9", foot: "5 月 30 日", look: "lost" },
      { value: 28368, top: "28,368", foot: "6 月 1 日", look: "lost" },
      { value: 32395, top: "32,395", foot: "7 月 2 日", look: "lost" },
    ],
  },
  "2025-02-dtao-launch": {
    fact: "区块 4,920,351 上线 dTAO，64 个子网各以 1 TAO 兑 1 alpha 开池，根网有效权重从 100% 随增发自然稀释。",
    bars: [
      { value: 100, top: "100%", foot: "首块根网权重" },
      { value: 50, top: "约 50%", foot: "约 110 天后", look: "settled" },
      { value: 5.7, top: "约 5.7%", foot: "2026 年底成熟网", look: "settled" },
    ],
  },
  "2025-02-sn28-meme": {
    fact: "矿工不做任何工作，持币越多得分越高。据一篇署名分析，基金会用根网质押影响评分后，币价几小时内跌约 98%。",
    bars: [
      { value: 100, top: "100%", foot: "出手前" },
      { value: 2, lost: 98, top: "跌约 98%", foot: "几小时后" },
    ],
  },
  "2025-12-first-halving": {
    fact: "发行量越过 1,050 万枚。从区块 7,103,976 起，每块从 1 TAO 减到 0.5。",
    bars: [
      { value: 7200, top: "7,200 TAO", foot: "减半前每天" },
      { value: 3600, top: "3,600 TAO", foot: "减半后每天", look: "settled" },
    ],
  },
  "2026-04-covenant-exit": {
    fact: "运营 SN3 等三个子网的 Covenant AI 宣布离开，TAO 当天跌 15% 到 24%。",
    bars: [
      { value: 100, top: "100%", foot: "宣布前" },
      { value: 76, lost: 24, top: "跌 24%", foot: "跌得最深时" },
    ],
  },
  "2026-07-oro-theft": {
    fact: "假会议控制了一名成员的电脑。攻击者潜伏 25 天，再用 10 小时卖出 147,000 alpha。",
    cube: 0.42,
    bars: [
      { value: 25, row: 5, top: "25 天", foot: "潜伏" },
      { value: 10 / 24, row: 1, top: "10 小时", foot: "卖出 147,000 枚", look: "lost" },
    ],
  },
  "2026-08-takeover-cost": {
    fact: "v446 让接管一个子网的中位成本降到 1,765 TAO，当天补发的 v447 又把它抬到 3,915。",
    bars: [
      { value: 2182, top: "2,182", foot: "修改前" },
      { value: 1765, top: "1,765", foot: "v446" },
      { value: 3915, top: "3,915", foot: "v447", look: "settled" },
    ],
  },
  "2026-08-evm-delegatecall": {
    fact: "恶意合约能以用户名义转走资产。漏洞 8 月 29 日修复，48 天后公开，是 2026 年十份公告里唯一定为严重的。",
    cube: 0.55,
    bars: [
      { value: 4, row: 1, top: "4 份", foot: "低" },
      { value: 3, row: 1, top: "3 份", foot: "中" },
      { value: 2, row: 1, top: "2 份", foot: "高" },
      { value: 1, row: 1, top: "1 份", foot: "严重" },
    ],
  },
  "2026-09-wallet-outage": {
    fact: "一次运行时升级后，7 个钱包和平台约两小时发不了交易。链照常出块，资产没有损失。",
    cube: 0.72,
    bars: [{ value: 7, row: 3, top: "约两小时发不了交易", foot: "7 个钱包和平台", look: "lost" }],
  },
  "2026-10-sn100-validator": {
    fact: "子网主验证者两次提交相隔约 121 小时，抽查到的公开权重一直是旧的 32 项，恢复后变成 47 项。",
    bars: [
      { value: 32, top: "32 项", foot: "停摆期间" },
      { value: 47, top: "47 项", foot: "恢复后", look: "settled" },
    ],
  },
  "2026-10-sn7-collateral": {
    fact: "有人利用验证者的漏洞，把完成的兑换标成超时，48 分钟里划走矿工押金。周报称只有首位矿工获赔。",
    bars: [
      { value: 1, top: "完成或退款", foot: "兑换用户", look: "settled" },
      { value: 1, top: "获赔", foot: "首位矿工", look: "settled" },
      { value: 1, top: "未获赔", foot: "后续矿工", look: "lost" },
    ],
  },
  "2026-11-limit-160": {
    fact: "社群还在讨论，管理密钥就直接把子网名额从 128 提到 160，事前没有提案。",
    bars: [
      { value: 128, top: "128", foot: "原名额" },
      { value: 160, top: "160", foot: "新名额", look: "settled" },
    ],
  },
  "2026-12-shorting-launch": {
    fact: "alpha 做空开放后六天，单个子网可做空的比例从 1% 分三次调到 20%。",
    bars: [
      { value: 1, top: "1%", foot: "12-15" },
      { value: 5, top: "5%", foot: "12-16" },
      { value: 10, top: "10%", foot: "12-18" },
      { value: 20, top: "20%", foot: "12-21", look: "settled" },
    ],
  },
  "2026-12-sudo-handover": {
    fact: "sudo 能改任何余额和全部代码。它移交给新的 2-of-3 多签后，351 块内升级到 v601，再过 7,252 块升级到 v602。",
    bars: [
      { value: 351, top: "351 块", foot: "到 v601" },
      { value: 7252, top: "7,252 块", foot: "到 v602" },
    ],
  },
};

export const events = sections
  .find((group) => group.text === "事件")!
  .items.filter((item) => /^\d{4}-\d{2}/.test(item.text))
  .map(({ text, link }) => {
    const [year, month] = text.slice(0, 7).split("-").map(Number);
    return { title: text.slice(8), link, date: `${year} 年 ${month} 月`, month: year * 12 + month, ...facts[link.split("/")[2]] };
  });
