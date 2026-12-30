# 其他已退役的规则

> **状态**：已失效（退役规则与残留存储汇总）<br>
> **核对**：v602 源码、官方发布页与主网归档区块，2026-12-28<br>
> **相关**：[排放规则变迁](emission-rules.md)、[参议院与早期链上治理](senate.md)、[已失效的说法](../reference/outdated-claims.md)

除子网间 TAO 分配公式（另列于 [排放规则变迁](emission-rules.md)）外，Bittensor 历次升级还停用过多套早期链级机制、客户端接口与子网内部评测协议，各条退役规则的有效期、停用版本与现行替代方案逐项汇总在册。

| 已退役规则 | 有效期与停用节点 | 现行替代方案 |
|---|---|---|
| 单一全局网络，全体矿工答同一类题 | 2021-01 至 2023-03-20（Finney 上线设内部多 `netuid`，2023-10-02 开放自建子网） | 多子网独立激励市场 |
| 竞拍 Polkadot 平行链插槽 | 2023-01 赢得第 36 次拍卖（租期 2023-02 至 2024-12），2023-03-20 放弃接入[^para] | 独立 Substrate L1 链（Finney，PoA） |
| Senate 与 Triumvirate 链上提案表决 | 2023-03 至 2025-11-04（`v3.2.10-334` / PR #2126 移除模块）[^senate] | `pallet-sudo` 配合两层 2-of-3 多签，见 [参议院与早期链上治理](senate.md) |
| 手动两步哈希提交揭示（CRv1 / CRv2） | 2024-06-11（`v1.1.1`）至 2024-12-16（`v1.2.2` 切 CRv3） | Drand 时间锁加密自动揭示（CRv4），见 [早期手动提交揭示](commit-reveal-early.md) |
| 按排放最低注销满员子网 | 2023-10-02 至 2025-02-13（dTAO 上线暂停注销） | 2025-09-25（`v3.2.8-320`）起改为按平滑价格淘汰免保外最弱子网 |
| 子网注册锁定金注销可退 | 仅区块 6,573,966（2025-10-02）之前注册的老子网保留差额退还资格[^lock-refund] | 该块之后注册的子网，锁定金换入兑换池，注销时不退 |
| 根网逐块自动卖出分红 alpha | 2025-02-13（`v2.0.0`）至 2025-11-04（`v3.2.10-334`） | 先改为按条件保留 alpha，现统一进验证者篮子 |
| 用户自选根网分红保留或卖出（`RootClaimType`） | 2025-11 至 2026-08-03（`v441` Root Reborn） | 全部根网分红进入验证者篮子铸造 `β`，见 [根网与篮子](../mechanisms/root.md#沿革) |
| 根网席位免费按质押量入场 | 至 2026-08-03（`v441`） | 付费入场，满员淘汰时仍比较根网质押，见 [根网席位](../mechanisms/uid-registration.md#根网席位) |
| 按权重调配篮子（第二个 `set_root_weights`） | 2026-08-27（`v450`）至 2026-09-17（`v464` 移除） | 验证者通过 `swap_basket` 逐笔调仓（`v468` 主网开放） |
| 固定 18 / 41 / 41 子网内部拆分 | 2023-10 至 2026-10-19（`v481` Etao） | 子网主在上限约束内自定 [拆分向量](../mechanisms/emission-split.md) |
| 拆分向量每周最多改一次 | 2026-10-19（`v481`）至 2026-11-23（`v494`） | 参数化冷却间隔，主网设为 360 块 |
| 拆分向量中矿工槽位至少 33% | 2026-10-19（`v481`）至 2026-12-15（`v505` / 运行时 `506`） | 取消矿工下限，同时开放直接 `burn` 与 `recycle` 槽位 |
| 更换 coldkey 须提前公告并等待约 5 天 | 至 2026-12-10（`v501` 上线 `v500` 改动）[^swap-ck] | 立即生效，固定收费 `0.1 TAO`（由延时代理承担被盗否决窗口） |
| 原生交易费全部按移除模式回收或销毁 | 2026-08-12（`v445`）至 2026-12-21（`v601`） | 原生、alpha 代付及 EVM 手续费统一付给当块授权出块节点 |
| 用户向兑换池双边提供流动性（User LP） | `v2.x` 至 `v3.x` 早期曾含 `pallet-swap` 用户 LP 接口（主网开关关闭） | 兑换池流动性仅由建网锁定金与协议逐块配对注资提供 |
| Python SDK 内置 `Axon`、`Dendrite`、`Synapse` | 至 Python SDK `v10` | SDK `v11`（2026 年）移除通信框架，链上仅保留 `serve_axon` 端点登记 |

## Polkadot 平行链插槽的弃用始末

2023 年 1 月中旬，Bittensor 以自筹的 `76,148 DOT`（无外部众贷奖励，Para ID `2097`）赢得 Polkadot 第 36 次平行链插槽拍卖，租期覆盖第 11 至 18 个租赁期（2023 年 2 月中旬至 2024 年 12 月中旬）。[^para]

两个月后（2023 年 3 月 20 日），团队在从 Nakamoto 升级到 Finney 时放弃接入 Polkadot 中继链，直接以独立 Substrate L1 启动。放弃平行链主要出于两项约束：一是 Polkadot 平行链受中继链区块验证（PoV）权重上限与跨链升级节奏限制，难以承载高频矩阵结算（Yuma 共识）与免手续费权重提交（`Pays::No`）；二是独立链允许基金会通过授权节点（PoA）与 `sudo` 直接控制 12 秒出块、运行时热升级以及紧急安全模式。已拍下的 Polkadot 插槽此后一直处于未出块的平行线程（Parathread）状态，直到 2024 年底租期结束。

## 子网自行停用的评测协议

除链级规则外，各子网也频繁废止旧的评分与通信方案。这类改动不经过链上运行时升级，只能核对各子网仓库和状态接口：

| 子网 | 已停用的内部方案 | 停用节点与现行替代 |
|---|---|---|
| SN3 Teutonic | 整模对决（2026-04 至 08）及 35B LoRA 批次合并（12-20 至 12-26 标为 `RETIRED protocols`） | 经 5 次发散重置后于 12-27 改走双留出集同步残差协议（Run 6），见 [Teutonic 的两类训练赛制](../subnets/teutonic.md) |
| SN120 Affine | 9 月整模对决，以及 12 月 22 至 27 日短暂试行的 8 进程连续训练 | 12 月 28 日改走每轮至多 7 份提交的同步轮次，见 [Affine 的训练与复评](../subnets/affine.md) |
| SN64 Chutes | 第一代基于显存矩阵工作量的 `GraVal` 显卡核验 | 2026 年 10 至 11 月全网强制切换为 Intel TDX 与 NVIDIA SPDM 硬件远程证明（`sek8s`），见 [Chutes 的机密容器推理](../subnets/chutes.md) |
| SN7 Allways | 早期跨链兑换押金罚没与流动性激励（归档至 `allways-old` 分支） | 2026 年 10 月事故后先改按 24 小时手续费封顶，后改为将 `100%` 权重固定打给金库席位 `TREASURY_UID = 78`，见 [2026-10 SN7 履约押金误扣](../events/2026-10-sn7-collateral.md) |

## 退役规则留下的链上痕迹

已停用的机制往往不会立刻清空底层存储，直接读取链上原始键值对时需排查三类残留：

1. 存储项仍在但已脱离执行路径。例如 `SubtensorModule.BlockEmission` 在首次减半后仍读出 `1,000,000,000 rao`（1 TAO），实际每块发行改由 `get_block_emission_for_issuance` 计算；`MinerBurned` 仍有非零百分比，但在 `v505` 之后不再参与子网份额计算；质押份额迁移至 `AlphaV2` 后，旧 `Alpha` 映射不再反映现行持仓。
2. 超参数查询接口仍返回弃用字段。`btcli query subnet-hyperparameters` 输出中的 `rho`、`difficulty`（未开 PoW 注册的子网）等字段多为历史兼容保留值。
3. 官方文档滞后于运行时代码。多处指南仍沿用已退役的数值或命令，逐项核对表见 [官方文档与代码不一致处](../reference/docs-vs-code.md)。

## 来源

- 源码：[`RaoFoundation/subtensor` 各版本标签与迁移目录](https://github.com/RaoFoundation/subtensor/tree/v602/pallets/subtensor/src/migrations)
- 官方：[GitHub Releases](https://github.com/RaoFoundation/subtensor/releases)、[bittensor.com/releases](https://www.bittensor.com/releases)

[^para]: 三方：[Parachains.info 第 33–39 次拍卖记录](https://parachains.info/auctions/polkadot-33-39)、[Bittensor 插槽详情](https://parachains.info/details/bittensor)、[Polkadot Ecosystem Weekly Digest（2023-01-15）](https://medium.com/polkadot-news/polkadot-ecosystem-weekly-digest-january-9-15-23-e7d8b2267893)、[Messari Polkadot Q1 2023 报告](https://messari.io/report/state-of-polkadot-q1-2023)。
[^senate]: 源码：[PR #2126 Remove governance deadcode](https://github.com/RaoFoundation/subtensor/pull/2126)、[`v3.2.10-334` 发布页](https://github.com/RaoFoundation/subtensor/releases/tag/v3.2.10-334)。
[^lock-refund]: 源码：[v602 子网注销锁定金退还分界块 `6,573,966`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs)。
[^swap-ck]: 官方：[V500 / V501 升级说明](https://github.com/RaoFoundation/subtensor/releases/tag/v501)、[`v601` 费用调整](https://www.bittensor.com/releases/v601-upgrade)。
