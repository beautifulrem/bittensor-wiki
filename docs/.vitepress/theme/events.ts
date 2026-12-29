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
    fact: "初代网络 Kusanagi 于 2021 年 1 月启动，5 月中旬停摆，11 月 2 日以新链 Nakamoto 从零区块重启。",
    bars: [
      { value: 4.4, top: "约 4 个半月", foot: "运行" },
      { value: 5.6, top: "约 5 个半月", foot: "停摆", look: "lost" },
    ],
  },
  "2023-06-miner-collusion": {
    fact: "6 月 15 日单块排放由 1 TAO 下调至 0.1 TAO，7 月 4 日恢复；社区流传的矿工与验证者合谋指控未获独立证实。",
    bars: [
      { value: 1, top: "1 TAO", foot: "调整前每块" },
      { value: 0.1, top: "0.1 TAO", foot: "持续约 19 天", look: "settled" },
    ],
  },
  "2024-07-pypi-theft": {
    fact: "PyPI 上的 bittensor 6.12.2 软件包植入了密钥窃取逻辑，民事起诉书列明三批次被盗总额达 61,793.90 TAO。",
    bars: [
      { value: 1030.9, top: "1,030.9", foot: "5 月 30 日", look: "lost" },
      { value: 28368, top: "28,368", foot: "6 月 1 日", look: "lost" },
      { value: 32395, top: "32,395", foot: "7 月 2 日", look: "lost" },
    ],
  },
  "2025-02-dtao-launch": {
    fact: "主网区块 4,920,351 激活 dTAO，64 个子网均按 1 TAO 兑 1 alpha 初始化兑换池，根网权重由 100% 随增发自然稀释。",
    bars: [
      { value: 100, top: "100%", foot: "首块根网权重" },
      { value: 50, top: "约 50%", foot: "约 110 天后", look: "settled" },
      { value: 5.7, top: "约 5.7%", foot: "2026 年底成熟网", look: "settled" },
    ],
  },
  "2025-02-sn28-meme": {
    fact: "SN28 按矿工持币量而非算力计分；据外部署名分析，基金会动用根网质押介入权重后，该网币价在数小时内下跌约 98%。",
    bars: [
      { value: 100, top: "100%", foot: "介入前" },
      { value: 2, lost: 98, top: "跌约 98%", foot: "数小时后" },
    ],
  },
  "2025-12-first-halving": {
    fact: "累计发行计数跨过 1,050 万枚门槛，自区块 7,103,976 起单块基础发行由 1 TAO 减半至 0.5 TAO。",
    bars: [
      { value: 7200, top: "7,200 TAO", foot: "减半前日额" },
      { value: 3600, top: "3,600 TAO", foot: "减半后日额", look: "settled" },
    ],
  },
  "2026-04-covenant-exit": {
    fact: "同时运营 SN3 等三个子网的 Covenant AI 宣布退出生态，TAO 二级市场价格当日下跌 15% 至 24%。",
    bars: [
      { value: 100, top: "100%", foot: "公告前" },
      { value: 76, lost: 24, top: "跌 24%", foot: "日内最大回撤" },
    ],
  },
  "2026-07-oro-theft": {
    fact: "攻击者借伪造会议软件控制团队成员终端，潜伏 25 天后在 10 小时内分批抛售 147,000 alpha。",
    cube: 0.42,
    bars: [
      { value: 25, row: 5, top: "25 天", foot: "潜伏" },
      { value: 10 / 24, row: 1, top: "10 小时", foot: "抛售 147,000 枚", look: "lost" },
    ],
  },
  "2026-08-takeover-cost": {
    fact: "运行时 v446 误压分母导致子网接管中位成本降至 1,765 TAO，同日紧急发布的 v447 将门槛抬升至 3,915 TAO。",
    bars: [
      { value: 2182, top: "2,182", foot: "升级前" },
      { value: 1765, top: "1,765", foot: "v446" },
      { value: 3915, top: "3,915", foot: "v447", look: "settled" },
    ],
  },
  "2026-08-evm-delegatecall": {
    fact: "预编译合约未拦截 DELEGATECALL 导致恶意合约可冒用调用者身份转走资产；漏洞于 8 月 29 日修补、48 天后披露，为 2026 年唯一严重级公告。",
    cube: 0.55,
    bars: [
      { value: 4, row: 1, top: "4 份", foot: "低" },
      { value: 3, row: 1, top: "3 份", foot: "中" },
      { value: 2, row: 1, top: "2 份", foot: "高" },
      { value: 1, row: 1, top: "1 份", foot: "严重" },
    ],
  },
  "2026-09-wallet-outage": {
    fact: "运行时升级遗漏元数据哈希构建参数，致使 7 款主流钱包与交易前端在约两小时内无法广播签名交易，底层出块与资金未受损。",
    cube: 0.72,
    bars: [{ value: 7, row: 3, top: "交易受阻约两小时", foot: "7 款钱包与前端", look: "lost" }],
  },
  "2026-10-sn100-validator": {
    fact: "SN100 主验证者连续约 121 小时未揭示新权重，期间链上公开向量停留在旧的 32 项，恢复后扩至 47 项。",
    bars: [
      { value: 32, top: "32 项", foot: "停更期间" },
      { value: 47, top: "47 项", foot: "恢复后", look: "settled" },
    ],
  },
  "2026-10-sn7-collateral": {
    fact: "攻击者利用验证者跨链核验漏洞将已完成兑换误判为超时，48 分钟内罚没多名矿工押金；周报称仅首名受害矿工获赔。",
    bars: [
      { value: 1, top: "完成或退款", foot: "兑换用户", look: "settled" },
      { value: 1, top: "获赔", foot: "首名矿工", look: "settled" },
      { value: 1, top: "未获赔", foot: "后续矿工", look: "lost" },
    ],
  },
  "2026-11-limit-160": {
    fact: "管理多签在社区讨论期间直接将非根子网名额上限由 128 上调至 160，事前未发布治理提案。",
    bars: [
      { value: 128, top: "128", foot: "原上限" },
      { value: 160, top: "160", foot: "新上限", look: "settled" },
    ],
  },
  "2026-12-shorting-launch": {
    fact: "主网开放 alpha 做空后六天内，单子网可做空比例上限由 1% 分三次调升至 20%。",
    bars: [
      { value: 1, top: "1%", foot: "12-15" },
      { value: 5, top: "5%", foot: "12-16" },
      { value: 10, top: "10%", foot: "12-18" },
      { value: 20, top: "20%", foot: "12-21", look: "settled" },
    ],
  },
  "2026-12-sudo-handover": {
    fact: "拥有链级最高权限的 sudo 移交至新 2-of-3 多签地址，随后在 351 块内升级至 v601，再隔 7,252 块升级至 v602。",
    bars: [
      { value: 351, top: "351 块", foot: "升至 v601" },
      { value: 7252, top: "7,252 块", foot: "升至 v602" },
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
