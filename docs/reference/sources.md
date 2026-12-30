# 来源与证据等级

> **状态**：参考<br>
> **核对**：v603，2026-12-29<br>
> **相关**：[未核实清单](unverified.md)、[写作规范](style-guide.md)、[官方文档与代码不一致处](docs-vs-code.md)

全站脚注里的每条引用都带有证据类型标签，标明材料出处及其可证明的事实边界。链上规则如何执行，只认归档区块读数与对应运行时标签的源码；行业报告与社群记录仅用于佐证事件经过、链下运营数据与各方观点。

## 证据标签定义

| 标签 | 材料来源 | 可独立支撑的结论 |
|---|---|---|
| 链上 | 从主网公开或归档 RPC 直接读取存储与事件，必注区块高度 | 超参数现值、账户余额、真实排放与结算金额 |
| 源码 | `RaoFoundation/subtensor` 或子网仓库在对应版本标签/提交下的代码 | 公式、门控条件、舍入顺序与真实执行分支 |
| 官方 | 官方文档、GitHub 发布页、事后复盘公告及项目方公开 API | 设计意图、升级时间线与项目自报口径（具体数值须再与源码或链上核对） |
| 论文 | arXiv 预印本或联合技术白皮书 | 压缩算法、训练架构与离线实验基准（现网是否启用须再查仓库代码） |
| 三方 | 独立密码学审计、研究机构报告、状态监控页与社群摘要 | 外部实测结果、跨平台账单核对、行业批评与争议线索 |
| 推断 | 作者基于上述一手材料按公开算式推导的结果 | 供读者验算参考，不代表官方定论 |
| 单一来源 / 未核实 | 仅见于一家社群频道、无交叉证据或双方陈述冲突 | 仅作事件线索列出，不作既定事实 |

软件标签发布日与主网运行时生效块往往相差数小时至数天。还原历史某一天的真实规则时，必须先查该时刻主网区块的 `System.LastRuntimeUpgrade`（`spec_version`），再检出对应标签源码。

## 核心官方来源

- 协议单仓 [`RaoFoundation/subtensor`](https://github.com/RaoFoundation/subtensor) 同仓维护运行时 pallet、EVM 预编译、文档站 `.mdx` 源文件与相关规范（旧路径 `opentensor/subtensor` 自动跳转）。
- 现行文档站 [`bittensor.com/docs`](https://www.bittensor.com/docs) 提供官方概念与命令指南，部分子页滞后于 `v602` / `v603`，核对偏差见 [官方文档与代码不一致处](docs-vs-code.md)。
- 版本发布说明见 [`bittensor.com/releases`](https://www.bittensor.com/releases) 与 [GitHub Releases](https://github.com/RaoFoundation/subtensor/releases)（全量索引见 [运行时版本表](../history/runtime-releases.md)）。
- 安全漏洞公告见 [`RaoFoundation/subtensor/security/advisories`](https://github.com/RaoFoundation/subtensor/security/advisories)，收录 `GHSA-*` 编号公告（如 2026 年 8 月 EVM 预编译漏洞群与 11 月交易优先级公告）。
- 历史官方博客 [`blog.bittensor.com`](https://blog.bittensor.com) 保留 2023 至 2024 年早期升级与事故声明。
- 搜索引擎仍能检出的旧文档站 `docs.bittensor.com` 及其镜像停留在根网投票与参议院时期，不可当作现行规则引用。

## 常用第三方来源及局限

| 来源 | 适用查询范围 | 引用注意事项 |
|---|---|---|
| [taostats](https://taostats.io) / [tao.app](https://tao.app) | 区块浏览器、历史存储曲线、子网市值面板 | 各站对流通市值与份额的折算口径略有差异，对比时须固定同一家；站内早期科普文多已过时 |
| [Own Your Mind](https://ownyourmind.ai/projects/bittensor) | 多签密钥变更追踪、OpenRouter 调用核对、治理集中度 | 口径审慎，区分可核实收入与子网自报收入 |
| [zoan.space](https://zoan.space/llm-verification/chutes.html) | 机密虚拟机飞地度量复现构建、`cllmv` 与网关 `logprobs` 实测审计 | 针对特定时间点的线上二进制与接口行为 |
| [Khala Research](https://www.khala.io) | 年度综述与多子网月度收入/回购 CSV 汇总 | 收入列主要采信项目方披露数据，回购列包含部分 Gamma 销毁 |
| [SubnetLedger](https://subnetledger.com) | 链上 Gamma 支付穿透统计与真实下单试购记录 | 不覆盖链下银行卡及直售 API 渠道 |
| [SubnetRadar](https://subnetradar.com) | 子网实时排放流向、项目调研页与故障动态 | 部分子网故障与封号记录属单一汇总源 |
| [Grey Area Labs](https://greyarealabs.co) | 首次减半机制拆解、质押集中度与头部子网深度评述 | 注意核对文章发布日之后的规则补丁 |
| [FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure) | 2026 年春夏季子网采用率与 Covenant 离场背景 | 报告合著方经营生态内数据业务（文中已披露利益关系） |
| [Cyber Capital](https://www.cyber.capital/research/zh/bittensor-subsidies-versus-demand) | 补贴与真实需求失衡的代表性批评 | 写于 2026 年 4 月（`v481` 放开拆分向量之前），部分前提已变 |
| [Payout Junction](https://payoutjunction.com/firms/vanta-trading) | 读取链上主验证者公开记录核验 SN8 Vanta 过关率与存活数 | 仅覆盖自营交易类子网 |
| [Parachains.info](https://parachains.info/details/bittensor) | 2023 年 1 月 Polkadot 第 36 次平行链插槽拍卖历史记录 | 静态历史归档 |
| [tao.media](https://www.tao.media) / [Bittensor Weekly](https://newsletter.bittensor.quest) | 运行时升级资讯与子网商业动态 | 升级上线前撰写的预告稿可能与最终合并代码有出入 |
| [1t1b.ai](http://1t1b.ai) | Discord 各子网频道每日中文摘要 | 属于社群消息二次整理，无其他佐证时须标注“单一来源” |

## 本站核查基线与边界

核心机制条目以 `v602` 标签（提交 `2b776f21d01e`，2026-12-22）及 `v603` 标签（2026-12-27，修正信用流量计算）的 Rust 源码为准。链上超参数与全网分布通过 Python SDK `11.3.17` 直接查询主网归档节点（基准区块 `9,786,638`、`9,805,628` 及 `9,820,830` / `9,820,880`）；重大历史转折（如区块 `4,920,351` dTAO 激活、区块 `9,066,680` 签名扩展升级）均回到对应历史高度与当时版本标签核对，不用主分支提交时间倒推上线时间。头部子网专篇于 2026 年 12 月 28 至 29 日逐一核对了各自公开仓库与免鉴权统计接口。

未覆盖的核查边界：本站未在本地重跑 `subtensor` 完整 Cargo 集成测试套件；未对任何子网团队的银行法币流水、Stripe 后台或闭源网关二进制做过内部财务与代码审计。
