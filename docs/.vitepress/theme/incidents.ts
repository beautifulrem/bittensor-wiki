// 把页面里写的日期或时刻换算成分钟。省略年份时用 year，只写到月按 1 日算，写“中旬”按 15 日算。
export function minutes(text: string, year = "") {
  const [, y = year, month, day, clock = "00:00"] =
    text.match(/(?:(\d{4})-)?(\d{2})(?:-(\d{2})| 月|(?= 中旬|$))(?:\s+(\d{2}:\d{2}(?::\d{2})?))?/) ?? [];
  if (!month) return undefined;
  return Date.parse(`${y}-${month}-${day ?? (text.includes("中旬") ? "15" : "01")}T${clock}Z`) / 60000;
}

// 时间条上的一段。时刻的写法与页面表格相同，不写 to 的是一个时间点。
export interface Span {
  lane: number;
  from: string;
  to?: string;
  look: "harm" | "recover" | "fix" | "calm" | "value"; // value 是一段时间里的读数，游标所在的一段变蓝
  text: string; // 印在积木上
  short?: string; // 放不下时的短写法
  say?: string; // 游标走到这一段时，结果行怎么说
  size?: number; // 高度占满格的比例，用来表示数量
}
export interface Sequence {
  ask: string;
  start: string; // 一打开时游标停在哪里
  calm: string; // 游标没有碰到任何一段时说什么
  spans: Span[];
  views: { name: string; from: string; to: string }[]; // 第一个是全程
  lead?: string; // 引用表格原文时加在前面的说明
  names?: Partial<Record<Span["look"], string>>; // 图例的叫法
  caption?: string;
}

export const sequences: Record<string, Sequence> = {
  "2021-05-kusanagi-halt": {
    ask: "第一条网络停了多久？",
    start: "2021-05 中旬",
    calm: "还没有网络",
    spans: [
      { lane: 0, from: "2021-01-03", to: "2021-05 中旬", look: "calm", text: "Kusanagi", say: "Kusanagi 在运行" },
      { lane: 0, from: "2021-05 中旬", to: "2021-11-02", look: "harm", text: "停摆约五个半月", short: "停摆", say: "没有网络在运行" },
      { lane: 1, from: "2021-11-02", to: "2023-03-20", look: "fix", text: "Nakamoto，从区块 0 重新数起", short: "Nakamoto", say: "Nakamoto 在运行" },
      { lane: 2, from: "2023-03-20", to: "2023-07-01", look: "fix", text: "Finney", say: "Finney 在运行，就是现在的主网" },
    ],
    views: [{ name: "全程", from: "2020-12-15", to: "2023-07-01" }],
    names: { harm: "停摆", fix: "重启后的网络", calm: "第一条网络" },
    caption: "一道是一条链，区块高度各数各的。",
  },
  "2023-06-miner-collusion": {
    ask: "在这一刻取一个样本，会读到多少？",
    start: "06-15 14:45:12",
    calm: "",
    lead: "三个网络合计，TAO／块：",
    spans: [
      { lane: 0, from: "06-14", to: "06-15 14:45:12", look: "value", text: "1 TAO", say: "每块 1 TAO" },
      { lane: 0, from: "06-15 14:45:12", to: "06-15 15:11:36", look: "value", text: "0，26 分钟", short: "0", say: "每块 0 TAO", size: 0 },
      { lane: 0, from: "06-15 15:11:36", to: "06-15 16:43:48", look: "value", text: "1 TAO，92 分钟", short: "1 TAO", say: "每块 1 TAO" },
      { lane: 0, from: "06-15 16:43:48", to: "07-04 22:11:36", look: "value", text: "0.1 TAO，19 天 5 小时", short: "0.1 TAO", say: "每块 0.1 TAO", size: 0.1 },
      { lane: 0, from: "07-04 22:11:36", to: "07-07", look: "value", text: "1 TAO", say: "每块 1 TAO" },
    ],
    views: [
      { name: "全程 23 天", from: "06-14", to: "07-07" },
      { name: "6 月 15 日下午", from: "06-15 14:00", to: "06-15 17:30" },
    ],
    caption: "全程里，归零的 26 分钟只剩一条缝。",
  },
  "2024-07-pypi-theft": {
    ask: "从恶意包上架到转账恢复，用了多久？",
    start: "07-02 19:41",
    calm: "没有限制，转账照常",
    spans: [
      { lane: 0, from: "05-22 19:14", to: "05-29 18:47", look: "harm", text: "恶意包可下载 7 天", short: "可下载", say: "恶意包可以下载" },
      { lane: 1, from: "05-30", look: "harm", text: "1,031 TAO", short: "1,031", size: 1031 / 32395, say: "第一波盗取" },
      { lane: 1, from: "06-01", look: "harm", text: "28,368 TAO", short: "28,368", size: 28368 / 32395, say: "第二波盗取" },
      { lane: 1, from: "07-02 19:06", look: "harm", text: "32,395 TAO", short: "32,395", say: "第三波盗取" },
      { lane: 2, from: "07-02 19:41", to: "07-02 23:22:36", look: "harm", text: "限制访问 3 小时 41 分", short: "限制访问", say: "外面连不上出块节点" },
      { lane: 2, from: "07-02 23:22:36", to: "07-09 21:00", look: "harm", text: "安全模式近 7 天", short: "安全模式", say: "安全模式，不能转账" },
      { lane: 2, from: "07-09 21:00", to: "07-12 21:11:48", look: "recover", text: "有限开放 3 天", short: "有限开放", say: "能提交权重，不能转账和质押" },
      { lane: 2, from: "07-12 21:11:48", to: "07-13 04:34:48", look: "fix", text: "开放 7 小时 23 分", short: "开放", say: "转账恢复" },
      { lane: 2, from: "07-13 04:34:48", to: "07-13 08:05:24", look: "harm", text: "安全模式 3 小时 30 分", short: "再次限制", say: "再次进入安全模式" },
      { lane: 2, from: "07-13 08:05:24", to: "07-15", look: "fix", text: "恢复", say: "再次退出安全模式" },
    ],
    views: [
      { name: "全程 52 天", from: "05-22", to: "07-15" },
      { name: "7 月 2 日，发现前后", from: "07-02 18:30", to: "07-03 00:30" },
      { name: "7 月 12 日，两次退出", from: "07-12 18:00", to: "07-13 11:00" },
    ],
    caption: "中间一道的高度是起诉状所列的盗取量，法院没有认定。",
  },
  "2026-04-covenant-exit": {
    ask: "SN3 换人经营，用了多久？",
    start: "04-13",
    calm: "",
    spans: [
      { lane: 0, from: "03-25", to: "04-09", look: "calm", text: "原团队", say: "原团队在运行" },
      { lane: 0, from: "04-09", to: "04-13", look: "harm", text: "4 天", say: "原团队宣布退出，新机制还没上线" },
      { lane: 0, from: "04-13", to: "08-14", look: "recover", text: "新机制在运行，链上没有易主，123 天", short: "123 天", say: "新机制在运行，链上还没易主" },
      { lane: 0, from: "08-14", to: "09-05", look: "fix", text: "易主", say: "链上易主，改名 Teutonic" },
      { lane: 1, from: "05-28", to: "09-05", look: "calm", text: "信念锁规则可用", short: "信念锁" },
    ],
    views: [{ name: "全程", from: "03-25", to: "09-05" }],
    names: { harm: "退出到重启", recover: "只换了机制", fix: "链上易主", calm: "规则与原状" },
  },
  "2026-07-oro-theft": {
    ask: "发现之后，为什么还卖了 10 小时？",
    start: "07-13 10:27",
    calm: "卖出已经停止，报告还没公开",
    spans: [
      { lane: 0, from: "06-18 06:28", to: "07-13 10:27", look: "harm", text: "潜伏 25 天", say: "攻击者潜伏在成员的电脑里", size: 0.5 },
      { lane: 1, from: "07-13 10:27", to: "07-13 20:27", look: "harm", text: "连续卖出 10 小时", short: "10 小时", say: "147,000 alpha 在卖出，没法暂停" },
      { lane: 2, from: "07-13 10:27", to: "07-14 10:27", look: "recover", text: "切断连接、轮换凭证，24 小时内", short: "24 小时内处置" },
      { lane: 2, from: "07-21", look: "fix", text: "公开报告", say: "公开完整报告" },
    ],
    views: [
      { name: "全程 34 天", from: "06-18", to: "07-23" },
      { name: "卖出那天", from: "07-13 08:00", to: "07-14 12:00" },
    ],
    names: { harm: "受害", recover: "处置", fix: "公开" },
  },
  "2026-08-evm-delegatecall": {
    ask: "修好之后，过了多久才告诉大家？",
    start: "08-29",
    calm: "",
    spans: [
      { lane: 0, from: "08-05", to: "08-29", look: "harm", text: "可被利用", say: "恶意合约能以用户名义转走资产" },
      { lane: 0, from: "08-29", to: "10-16", look: "recover", text: "已修复，48 天没有公告", short: "48 天没说", say: "已修复，没有人被告知曾经暴露" },
      { lane: 0, from: "10-16", to: "11-05", look: "fix", text: "公告已发", short: "公开", say: "公开安全公告" },
    ],
    views: [{ name: "全程", from: "08-05", to: "11-05" }],
    names: { harm: "可被利用", recover: "已修复，未公开", fix: "已公开" },
    caption: "左端只表示修复之前，漏洞存在了多久没有核实。",
  },
  "2026-09-wallet-outage": {
    ask: "钱包停了多久，链停了吗？",
    start: "09-14 14:35",
    calm: "钱包照常",
    spans: [
      { lane: 0, from: "09-14 14:00", to: "09-14 17:00", look: "calm", text: "链照常出块" },
      { lane: 1, from: "09-14 14:35", to: "09-14 16:27", look: "harm", text: "多数钱包发不出交易，约 1 小时 52 分", short: "约 1 小时 52 分", say: "多数钱包发不出交易" },
      { lane: 1, from: "09-14 16:27", to: "09-14 17:00", look: "fix", text: "458 修复", short: "修复", say: "458 修复，钱包恢复" },
    ],
    views: [{ name: "全程", from: "09-14 14:00", to: "09-14 17:00" }],
    names: { harm: "不能签名", fix: "恢复", calm: "照常" },
    caption: "起止时刻都是约数。",
  },
  "2026-10-sn100-validator": {
    ask: "哪一刻才算恢复？",
    start: "10-14 16:30:12",
    calm: "",
    spans: [
      { lane: 0, from: "10-09 15:23:12", to: "10-14 16:30:12", look: "harm", text: "121 小时没有新的承诺", short: "121 小时", say: "没有新的承诺" },
      { lane: 0, from: "10-14 16:30:12", to: "10-14 17:18:36", look: "recover", text: "等揭示 48 分钟", short: "等揭示", say: "承诺已提交，还没揭示" },
      { lane: 0, from: "10-14 23:36", look: "fix", text: "又一次承诺" },
      { lane: 1, from: "10-12 03:23:24", to: "10-14 17:18:36", look: "calm", text: "公开权重：旧的 32 项", short: "旧 32 项", say: "公开的仍是旧的 32 项" },
      { lane: 1, from: "10-14 17:18:36", to: "10-15 12:00", look: "fix", text: "新的 47 项", short: "47 项", say: "公开权重换成 47 项" },
    ],
    views: [
      { name: "全程 6 天", from: "10-09 12:00", to: "10-15 12:00" },
      { name: "10 月 14 日，恢复前后", from: "10-14 15:30", to: "10-15 00:30" },
    ],
    names: { harm: "没有提交", recover: "等待揭示", fix: "恢复", calm: "旧权重" },
    caption: "旧权重从第一个取样点画起。",
  },
  "2026-10-sn7-collateral": {
    ask: "错罚持续了多久？",
    start: "10-20 06:22",
    calm: "周报没有写这段时间的经过",
    spans: [
      { lane: 0, from: "10-20 06:22", to: "10-20 07:10", look: "harm", text: "错罚 48 分钟", say: "完成的兑换被标成超时，押金被划走" },
      { lane: 1, from: "10-21", to: "10-22", look: "fix", text: "3.7.3 版恢复", short: "恢复", say: "子网以 3.7.3 版恢复" },
    ],
    views: [
      { name: "两天", from: "10-20 02:00", to: "10-22" },
      { name: "那 48 分钟", from: "10-20 06:00", to: "10-20 07:30" },
    ],
    names: { harm: "错罚", fix: "恢复" },
    caption: "周报没有写暂停和恢复的钟点，恢复按 10 月 21 日整天画。",
  },
  "2026-11-limit-160": {
    ask: "两个月里，哪些数被改了？",
    start: "11-23 15:52:36",
    calm: "",
    spans: [
      { lane: 0, from: "10-05", to: "10-13", look: "value", text: "免疫期 120 天", short: "120 天", say: "免疫期 120 天" },
      { lane: 0, from: "10-13", to: "12-01", look: "value", text: "免疫期 60 天", short: "60 天", say: "免疫期 60 天", size: 0.5 },
      { lane: 1, from: "10-05", to: "11-23 15:52:36", look: "value", text: "名额 128", short: "128", say: "名额 128", size: 0.8 },
      { lane: 1, from: "11-23 15:52:36", to: "12-01", look: "value", text: "名额 160", short: "160", say: "名额 160" },
      { lane: 2, from: "10-05", to: "11-23 18:54:24", look: "value", text: "门槛在第 32 名", short: "第 32 名", say: "门槛在第 32 名", size: 2 / 3 },
      { lane: 2, from: "11-23 18:54:24", to: "12-01", look: "value", text: "门槛在第 48 名", short: "第 48 名", say: "门槛在第 48 名" },
    ],
    views: [
      { name: "全程 57 天", from: "10-05", to: "12-01" },
      { name: "11 月 23 日，隔三小时", from: "11-23 14:00", to: "11-23 21:00" },
    ],
  },
  "2026-12-shorting-launch": {
    ask: "这一刻，主网用的是哪组参数？",
    start: "12-21 23:14",
    calm: "",
    spans: [
      { lane: 0, from: "12-15 18:49", to: "12-20 22:08", look: "value", text: "利率上限 200%", short: "200%", say: "利率上限 200%" },
      { lane: 0, from: "12-20 22:08", to: "12-21 23:10", look: "value", text: "利率上限 100%", short: "100%", say: "利率上限 100%", size: 0.5 },
      { lane: 0, from: "12-21 23:10", to: "12-23", look: "value", text: "利率上限 18%", short: "18%", say: "利率上限 18%", size: 0.09 },
      { lane: 1, from: "12-15 18:49", to: "12-20 22:08", look: "value", text: "做多担保系数 100%", short: "100%", say: "担保系数 100%" },
      { lane: 1, from: "12-20 22:08", to: "12-21 23:10", look: "value", text: "担保系数 50%", short: "50%", say: "担保系数 50%", size: 0.5 },
      { lane: 1, from: "12-21 23:10", to: "12-22 14:59", look: "value", text: "担保系数 25%", short: "25%", say: "担保系数 25%", size: 0.25 },
      { lane: 1, from: "12-22 14:59", to: "12-23", look: "value", text: "担保系数 75%", short: "75%", say: "担保系数 75%", size: 0.75 },
      { lane: 2, from: "12-15 18:49", to: "12-18 20:10", look: "value", text: "做多可借 1%", short: "1%", say: "做多可借 1%", size: 0.1 },
      { lane: 2, from: "12-18 20:10", to: "12-21 23:13", look: "value", text: "做多可借 5%", short: "5%", say: "做多可借 5%", size: 0.5 },
      { lane: 2, from: "12-21 23:13", to: "12-23", look: "value", text: "做多可借 10%", short: "10%", say: "做多可借 10%" },
      { lane: 3, from: "12-15 18:49", to: "12-16 13:51", look: "value", text: "可做空 1%", short: "1%", say: "可做空 1%", size: 0.05 },
      { lane: 3, from: "12-16 13:51", to: "12-18 15:53", look: "value", text: "可做空 5%", short: "5%", say: "可做空 5%", size: 0.25 },
      { lane: 3, from: "12-18 15:53", to: "12-21 23:14", look: "value", text: "可做空 10%", short: "10%", say: "可做空 10%", size: 0.5 },
      { lane: 3, from: "12-21 23:14", to: "12-23", look: "value", text: "可做空 20%", short: "20%", say: "可做空 20%" },
    ],
    views: [
      { name: "全程 7 天", from: "12-15 18:49", to: "12-23" },
      { name: "12 月 21 日，4 分钟改 4 项", from: "12-21 23:06", to: "12-21 23:18" },
    ],
    caption: "每一道按自己的最高值定高度。最小名义额和到期窗口只列在表里。",
  },
  "2026-12-sudo-handover": {
    ask: "权限移交后，多久开始升级？",
    start: "12-21 21:02",
    calm: "",
    spans: [
      { lane: 0, from: "12-16", to: "12-21 21:02", look: "calm", text: "旧的 2-of-3 多签", short: "旧多签", say: "sudo 在旧多签手里" },
      { lane: 0, from: "12-21 21:02", to: "12-23 12:00", look: "fix", text: "新的 2-of-3 多签", short: "新多签", say: "sudo 在新多签手里" },
      { lane: 1, from: "12-21 22:12", look: "harm", text: "v601", say: "升级到 601" },
      { lane: 1, from: "12-22 22:22", look: "harm", text: "v602", say: "升级到 602" },
    ],
    views: [
      { name: "全程", from: "12-16", to: "12-23 12:00" },
      { name: "移交之后", from: "12-21 19:00", to: "12-23 00:00" },
    ],
    names: { harm: "升级", fix: "新多签", calm: "旧多签" },
    caption: "两次升级的时刻按每块 12 秒从区块高度推算。",
  },
};
