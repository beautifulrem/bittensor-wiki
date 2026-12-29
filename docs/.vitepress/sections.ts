export const sections = [
  {
    text: "入门",
    items: [
      { text: "阅读指南", link: "/guide/" },
      { text: "概览", link: "/start/overview/" },
      { text: "角色", link: "/start/roles/" },
      { text: "一枚 TAO 如何流动", link: "/start/one-tao/" },
      { text: "一个 tempo 里发生了什么", link: "/start/one-tempo/" },
      { text: "交互试算", link: "/lab/" },
    ],
  },
  {
    text: "发行与分配",
    items: [
      { text: "发行与减半", link: "/mechanisms/issuance/" },
      { text: "alpha 与兑换池", link: "/mechanisms/alpha-pool/" },
      { text: "子网份额", link: "/mechanisms/subnet-share/" },
      { text: "信用流量与成熟度", link: "/mechanisms/credited-flow/" },
      { text: "子网内部拆分", link: "/mechanisms/emission-split/" },
    ],
  },
  {
    text: "评分与共识",
    items: [
      { text: "Yuma 共识", link: "/mechanisms/yuma/" },
      { text: "Yuma 1 与早期共识", link: "/history/yuma-1/" },
      { text: "Yuma 2 的分红", link: "/mechanisms/yuma-2/" },
      { text: "Yuma 3 的分红", link: "/mechanisms/yuma-3/" },
      { text: "Liquid Alpha", link: "/mechanisms/liquid-alpha/" },
      { text: "Null 共识", link: "/mechanisms/null/" },
      { text: "多机制", link: "/mechanisms/multi-mechanism/" },
      { text: "提交揭示与承诺", link: "/mechanisms/commit-reveal/" },
      { text: "早期手动提交揭示", link: "/history/commit-reveal-early/" },
    ],
  },
  {
    text: "质押与交易",
    items: [
      { text: "质押与兑换池", link: "/mechanisms/staking/" },
      { text: "MEV 防护与限价单", link: "/mechanisms/mev-and-orders/" },
      { text: "根网与篮子", link: "/mechanisms/root/" },
      { text: "Gamma 服务积分", link: "/mechanisms/gamma/" },
      { text: "做空与借贷", link: "/mechanisms/lending/" },
      { text: "平仓、到期与子网注销", link: "/mechanisms/lending-settlement/" },
    ],
  },
  {
    text: "子网与席位",
    items: [
      { text: "子网生命周期", link: "/mechanisms/subnet-lifecycle/" },
      { text: "UID 注册与淘汰", link: "/mechanisms/uid-registration/" },
      { text: "注册押金", link: "/mechanisms/collateral/" },
      { text: "信念锁与易主", link: "/mechanisms/conviction/" },
    ],
  },
  {
    text: "链与治理",
    items: [
      { text: "出块与终局", link: "/mechanisms/chain-consensus/" },
      { text: "治理与升级", link: "/mechanisms/governance/" },
      { text: "钱包、代理与后量子", link: "/mechanisms/wallets/" },
      { text: "EVM", link: "/mechanisms/evm/" },
      { text: "参数速查", link: "/mechanisms/parameters/" },
    ],
  },
  {
    text: "沿革",
    items: [
      { text: "排放规则变迁", link: "/history/emission-rules/" },
      { text: "根网投票时代", link: "/history/root-voting/" },
      { text: "参议院与早期链上治理", link: "/history/senate/" },
      { text: "TaoFlow", link: "/history/taoflow/" },
      { text: "烧毁惩罚", link: "/history/burn-penalty/" },
      { text: "其他已退役的规则", link: "/history/retired/" },
      { text: "运行时版本表", link: "/history/runtime-releases/" },
    ],
  },
  {
    text: "事件",
    items: [
      { text: "事件总表", link: "/events/" },
      { text: "2021-05 Kusanagi 停摆", link: "/events/2021-05-kusanagi-halt/" },
      { text: "2023-06 评分争议与排放骤降", link: "/events/2023-06-miner-collusion/" },
      { text: "2024-07 PyPI 恶意包盗币", link: "/events/2024-07-pypi-theft/" },
      { text: "2025-02 dTAO 上线", link: "/events/2025-02-dtao-launch/" },
      { text: "2025-02 SN28 变成 meme 子网", link: "/events/2025-02-sn28-meme/" },
      { text: "2025-12 首次减半", link: "/events/2025-12-first-halving/" },
      { text: "2026-04 Covenant AI 退出", link: "/events/2026-04-covenant-exit/" },
      { text: "2026-07 ORO 子网主钱包失窃", link: "/events/2026-07-oro-theft/" },
      { text: "2026-08 接管成本下降与补救", link: "/events/2026-08-takeover-cost/" },
      { text: "2026-08 EVM 委托调用漏洞", link: "/events/2026-08-evm-delegatecall/" },
      { text: "2026-09 升级后钱包停摆", link: "/events/2026-09-wallet-outage/" },
      { text: "2026-10 SN100 验证者停摆", link: "/events/2026-10-sn100-validator/" },
      { text: "2026-10 SN7 矿工押金被罚走", link: "/events/2026-10-sn7-collateral/" },
      { text: "2026-11 子网名额扩到 160", link: "/events/2026-11-limit-160/" },
      { text: "2026-12 做空与杠杆做多上线", link: "/events/2026-12-shorting-launch/" },
      { text: "2026-12 sudo 密钥移交", link: "/events/2026-12-sudo-handover/" },
    ],
  },
  {
    text: "分析",
    items: [
      { text: "补贴与真实需求", link: "/analysis/subsidy-vs-demand/" },
      { text: "谁控制这条链", link: "/analysis/decentralisation/" },
      { text: "刷排放的手法史", link: "/analysis/gaming/" },
      { text: "验证为什么难", link: "/analysis/verification/" },
      { text: "护城河与退出", link: "/analysis/moat-and-exit/" },
      { text: "新子网的账", link: "/analysis/new-subnet-economics/" },
    ],
  },
  {
    text: "子网",
    items: [
      { text: "头部子网一览", link: "/subnets/overview/" },
      { text: "个案笔记", link: "/subnets/cases/" },
      { text: "Templar 与 Covenant-72B", link: "/subnets/templar/" },
      { text: "Teutonic 的两种训练比赛", link: "/subnets/teutonic/" },
      { text: "Affine 的训练与复评", link: "/subnets/affine/" },
    ],
  },
  {
    text: "教训",
    items: [{ text: "按角色汇总的教训", link: "/lessons/" }],
  },
  {
    text: "参考",
    items: [
      { text: "全部目录", link: "/directory/" },
      { text: "术语表", link: "/reference/glossary/" },
      { text: "用一个区块对账", link: "/reference/block-audit/" },
      { text: "已失效的说法", link: "/reference/outdated-claims/" },
      { text: "官方文档与代码不一致处", link: "/reference/docs-vs-code/" },
      { text: "来源与证据等级", link: "/reference/sources/" },
      { text: "未核实清单", link: "/reference/unverified/" },
      { text: "写作规范", link: "/reference/style-guide/" },
    ],
  },
];

// 一篇文章属于哪一章
export const chapterOf = (link?: string) => sections.find(({ items }) => items.some((item) => item.link === link));
