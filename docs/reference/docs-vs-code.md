# 官方文档与代码不一致处

> **状态**：核对清单<br>
> **核对**：`bittensor.com/docs`、各子网官方文档与 `v602` / `v603` 源码及主网存储，2026-12-29<br>
> **相关**：[参数速查](../mechanisms/parameters.md)、[来源与证据等级](sources.md)、[已失效的说法](outdated-claims.md)

官方文档指南、发布说明与实际部署的运行时代码偶尔存在参数滞后或口径差异。核对当前参数与状态取值时以主网实测存储为准；核对执行规则及存储项是否仍在调用路径内，则以已部署版本源码为准，其次参考 GitHub 发布页与官方概念指南，上游文档可能随后续维护修订。

## 链级协议文档偏差

| 文档位置 | 文档写法 | 源码或主网实测 |
|---|---|---|
| 子网指南 | 非根子网名额上限 128 | 主网 `MaxNetworks = 160`（2026-11-23 起生效） |
| 子网指南 | 子网免疫期 1,296,000 块（约 6 个月） | 主网 `NetworkImmunityPeriod = 432,000` 块（60 天） |
| 子网指南 | 最低建网锁定金默认 1,000 TAO | 主网 `NetworkMinLockCost = 1 TAO` |
| 子网指南 | 建网锁定金报价在 100,800 块内线性回落 | 实际 `14,400` 块（2 天）回到上次成交价，约 `28,800` 块（4 天）探底 |
| 子网指南 | 全网建网最小冷却间隔 7,200 块 | 主网 `NetworkRateLimit = 10,800` 块（约 36 小时） |
| 子网指南 | UID 免疫期默认 4,096 块 | 新子网初始化时设为 `5,000` 块 |
| 子网指南 | dTAO 上线后注册的子网注销时一律不退锁定金 | 真实分界为区块 `6,573,966`（2025-10-02），此前注册的老子网仍保留差额退还资格 |
| 子网指南 | 注销清算时池内 `SubnetAlphaIn` 一律计入分母 | 仅对区块 `8,334,450`（2026-06-04）之后注册的子网计入分母 |
| 超参数索引与注册说明 | PoW 难度按 `adjustment_interval` 与 `adjustment_alpha` 周期调节，且 `min_difficulty` 仅根权限可改 | `v602` `registration.rs` 中 PoW 难度已改为与销毁注册共用 `BurnIncreaseMult`（注册即跳升）和 `BurnHalfLife`（逐块指数衰减）；`min_difficulty` 子网主也可修改 |
| 子网指南与发放概念页 | 拆分向量中矿工槽位至少占 33%，每周最多改一次 | `v505` 已取消矿工下限并放开直接销毁/回收槽位；修改冷却期主网设为 `360` 块（约 72 分钟） |
| 发放概念页 | 链上自动把子网主截留比例同步进 `burn` 或 `recycle` 槽 | 同步辅助函数已弃用，结算路径不再调用 |
| 子网指南 | 新子网 `yuma3_enabled` 默认 `false`，`max_allowed_validators` 默认 128 | `v602` 新子网初始化默认开启 `yuma3_enabled = true`，`max_allowed_validators = 64` |
| 发放概念页 | 每块基础发行 1 TAO | 2025-12 首次减半后现为每块 `0.5 TAO`（1 TAO 仅为初始起点） |
| 发放概念页 | 价格门槛默认取第 32 名 | 源码类型默认值确为 32，但主网存储 `EmissionGateK` 设为 `48` |
| 多机制指南 | 单子网机制数上限默认 2 | 源码默认值为 2，主网存储 `MaxMechanismCount` 设为 `8` |
| 篮子交易与 Root Reborn 指南 | 单一子网持仓上限 `1/16`、滑点上限 `2%`，且命令仅测试网可用 | 主网持仓上限在区块 `9,814,877`（2026-12-27）由约 `12%` 放宽至 `100%`（`65,535/65,535`）、单笔滑点上限 `5%`，`swap_basket` 自 2026-09-21 起已在主网开放 |
| 做多借贷说明 | 开立杠杆多单所需抵押仅覆盖借款本金与滑点缓冲 | `SPEC-longs.md` 与 `longs.rs` 另强制计入利息缓冲 `h`（按平仓抛售后池态测算 `max_duration + 7,200` 块封顶利率 `I_max` 所需的额外押金） |
| dTAO 白皮书与旧迁移说明 | 初始兑换池注入 `1 rao`，或沿用根网历史排放作初始慢线 | 主网区块 `4,920,351` 实际按 `1 TAO : 1 alpha` 建池（旧锁定金超出 1 TAO 部分退还子网主），且升级前 `EmissionValues` 已清零，64 个老子网统一从零慢线起步 |
| 根网权重旧说明 | `TaoWeight` 会随 dTAO 过渡逐步下调至零 | 自 2025-02 dTAO 上线起主网长期固定在 `0.18`（内部 `u64` 定点值 `3,320,423,499,220,528,332`） |
| 历史参议院文档归档 | 参议员准入门槛为全网前 `2%` 质押 | `v124` 源码实为 12 席上限加 `1%` 门槛（后改为根网前 12 名），模块已于 `v3.2.10-334` 彻底删除，见 [参议院与早期链上治理](../history/senate.md) |

## 代表性子网文档与源码偏差

| 子网与文档位置 | 文档写法 | 源码或现网实测 |
|---|---|---|
| [SN4 Targon](../subnets/targon.md) `docs/miner/miner.md` | 在线卡数低于 `target_cards` 时，每张卡均能拿满单价上限 `max_price`；示例端点指向 `tower.targon.com/api/v1/auctions` 且配置写成测试网 | 验证者 `weights.go` 在 `N* = (target_price × target_cards) / max_price`（远低于 `target_cards`）处即开始稀释单卡报酬；`/v1/auctions` 已返回 `HTTP 410` |
| [SN64 Chutes](../subnets/chutes.md) 安全架构页与早期简介 | 称核心代码开源可审计，`cllmv` 逐 token 拦截偷换模型，且矿工按过去 7 天积分结算 | `chutes-api` 自 2026-09-03 最后一次公开提交后停更并归档为只读；最后公开源码中 `INSTANCES_QUERY` 实为滑动 **24 小时**，网关默认剥离普通请求的 `logprobs`，且 `tee=True` 实例在 `cllmv` 失败后仅打警告日志并继续流式返回结果 |

## 历史遗留与易误读存储项

- `BlockEmission` 存储项读出值仍为 `1,000,000,000 rao`（1 TAO），现行出块铸币改调 `get_block_emission_for_issuance`，不再读该旧键值。
- `NetworkLockReductionInterval` 存储值为 `28,800`，但回落公式在运行时会乘以“当前每块发行量 ÷ 1 TAO”（首次减半后为 `0.5`，未来再次减半会继续对半缩短）。
- `MinerBurned` 仍有非零累计读数，自 `v505` 取消烧毁惩罚后不再进入子网份额计算；且该字段同时混计 `burn` 与 `recycle`，拆分时须联查 `RecycleOrBurn`。
- `SubnetInitialFunding` 对 2026 年 12 月升级前已存在的老子网，存入的是升级当刻已按网龄折算过的值，外部复算时不可从建网日再重复衰减一次；`v603`（PR `#3566`）另修正了负向信用流量及销毁/锁定流量的剔除边界。
- 多机制子网在 `v499` 以前的 `Emission` 监控字段存在汇总漏计，读数偏低。
- 主网质押份额已迁移至 `AlphaV2` 与 `TotalHotkeySharesV2`（`SafeFloat` 份额池），直接读旧 `Alpha` 或 `TotalHotkeyShares` 映射会漏掉现行仓位。

## 自行核对命令

```bash
git clone --branch v603 --depth 1 https://github.com/RaoFoundation/subtensor
btcli query subnet-hyperparameters --netuid 1 --json
uv run --no-project --with 'bittensor==11.3.17' python tools/params.py
```
