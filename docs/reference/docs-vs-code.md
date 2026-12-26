# 官方文档与代码不一致处

> **核对**：bittensor.com/docs 与 v602 源码、链上存储，2026-12-24  
> **相关**：[参数速查](../mechanisms/parameters.md)、[来源与证据等级](sources.md)

规则冲突时按这个顺序采信：链上存储，已部署版本的源码，发布页，指南。以下是核对中发现的不一致，文档可能随时修正。

| 位置 | 文档写的 | 代码或链上 |
|---|---|---|
| 子网指南 | 名额 128 | 160 |
| 子网指南 | 免疫期 1,296,000 块，约 6 个月 | 432,000 块，60 天 |
| 子网指南 | 最低锁定金默认 1,000 TAO | 1 TAO |
| 子网指南 | 价格在 100,800 块内回落 | 14,400 块回到上次价格，约 28,800 块到下限 |
| 子网指南 | 注册间隔 7,200 块 | 10,800 块 |
| 子网指南 | UID 免疫期默认 4,096 块 | 新子网默认 5,000 块 |
| 子网指南 | dTAO 以后注册的子网注销时不退锁定金 | 分界是区块 6,573,966（2025-10-02），此前注册的仍可能退一部分 |
| 子网指南 | 注销清算时池内 alpha 计入分母 | 只对区块 8,334,450（2026-06-04）之后注册的子网计入 |
| 超参数索引 | `min_difficulty` 只有根权限可改 | 子网主也可改 |
| 子网指南 | 矿工至少 33%，每周改一次拆分 | 无下限，360 块 |
| 子网指南 | `yuma3_enabled` 默认 false | 新子网注册时设为开 |
| 子网指南 | `max_allowed_validators` 为 128 | 新子网注册时设为 64 |
| 发放概念页 | 基础发放每块 1 TAO | 0.5。1 是减半前的起点 |
| 发放概念页 | 矿工槽位至少 33% | 已取消 |
| 发放概念页 | 链会把扣留的比例同步到 burn 或 recycle 槽 | 同步函数已弃用，不再执行 |
| 发放概念页 | 门槛默认在第 32 名 | 代码默认 32（与文档一致），主网设为 48 |
| 多机制指南 | 全网上限默认 2 | 代码默认 2（与文档一致），主网设为 8 |
| 篮子交易指南 | 单一持仓 1/16，滑点 2% | 主网约 12%，5% |
| Root Reborn 指南 | 篮子交易命令只在测试网可用 | 主网 2026-09-21 起可用 |

<figure class="diagram tracks">
  <strong>文档里的默认值和主网读数</strong>
  <div><i data-art="lens" aria-hidden="true"></i><b>价格门槛</b><span>默认第 32 名</span><span>主网第 48 名</span></div>
  <div><i data-art="layers" aria-hidden="true"></i><b>机制数上限</b><span>默认 2 条</span><span>主网 8 条</span></div>
  <figcaption>2026-12-24 核对。文档即使写对了代码默认值，也可能与部署后的配置不同。</figcaption>
</figure>

## 存储项里的陷阱

- `BlockEmission` 仍是 1 TAO，没有参与计算。
- `NetworkLockReductionInterval` 的值是 28,800，公式里乘以“当前每块发行量 ÷ 1 TAO”（现为 0.5，以后减半会再缩小）。
- `MinerBurned` 有值，但不影响份额。
- `SubnetInitialFunding` 对 2026 年 12 月以前的子网存的是升级时已经衰减过的值，不要从注册日再衰减一次。
- 多机制子网在 v499 以前的 `Emission` 读数偏低。
- 生产运行时已迁移到 `AlphaV2` 与 `TotalHotkeySharesV2`（`SafeFloat` 份额池），直接查旧的 `Alpha` 或 `TotalHotkeyShares` 存储项会漏掉现行质押份额。
- `v2.0.0` 标签的 `migrate_rao` 虽写有 `EmissionValues / 10⁹ → SubnetMovingPrice`，但主网在区块 `4,920,351` 切换前已将 `EmissionValues` 清零，64 个老子网实际从相同的零慢线起步（见 [根网投票时代](../history/root-voting.md#怎么结束的源码写法与主网升级块的实际差异)）。

## 自己核对

```bash
git clone --branch v602 --depth 1 https://github.com/RaoFoundation/subtensor
btcli query subnet-hyperparameters --netuid 1 --json
uv run --no-project --with 'bittensor==11.3.17' python tools/params.py
```
