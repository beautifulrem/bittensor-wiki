<script setup lang="ts">
import Facts from "../.vitepress/theme/Facts.vue";
</script>

# 2025-02 dTAO 上线

> **证据**：v2.0.0 迁移源码、Finney 归档区块 4,920,350 至 4,920,351、官方概念文档  
> **相关**：[alpha 与兑换池](../mechanisms/alpha-pool.md)、[根网投票时代](../history/root-voting.md)、[排放规则变迁](../history/emission-rules.md)、[SN28 meme 子网](2025-02-sn28-meme.md)

2025 年 2 月 13 日，Finney 主网在区块 4,920,351 执行 `v2.0.0`（`spec_version 233`）升级：子网 TAO 排放不再由 64 名根网验证者投票分配，改为按各子网独立的 TAO/alpha 自动做市商兑换池定价（Dynamic TAO，简称 dTAO）。全网既有质押在同一区块迁入根网 `netuid 0`，64 个存量非根子网各以 `1 TAO ∶ 1 alpha` 的初始储备开盘。[^launch]

<Facts :of='[["切换区块", "4,920,351", "2025-02-13 UTC"], ["初始池储备", "1 TAO ∶ 1 alpha", "各 10⁹ rao，现价 1.0"], ["根网折算系数", "0.18", "首块起固定不变"], ["慢线起点", "全部为 0", "升级前旧份额已清零"]]' />

## 区块 4,920,351 的一次性迁移

迁移函数 `migrate_rao` 在升级首块一次性改写了根网与全部存量子网的账本状态：[^migrate]

| 迁移对象 | `migrate_rao.rs` 执行动作 | 上线首块链上结果 |
|---|---|---|
| 全网历史 TAO 质押 | 全额迁入根网 `netuid 0`，写入 `SubnetTAO(0)` 与 `SubnetAlphaOut(0)` | 既有质押者无需手动迁移，本金仍以 TAO 计价 |
| 最低建网锁定金 | `NetworkMinLockCost` 设为 `1,000,000,000` rao（1 TAO） | 同步作为所有存量子网兑换池的初始 TAO 储备额 |
| 64 个存量非根子网 | 从子网主历史锁定的 `SubnetLocked` 中扣留 1 TAO 入池（不足者补齐），超出 1 TAO 的历史锁仓差额当场退回子网主 `coldkey` | 每个子网均写入 `SubnetTAO = 1 TAO`、`SubnetAlphaIn = 1 alpha`、`SubnetAlphaOut = 0` |
| 全局根网折算权重 | `TaoWeight` 直接写入 `3,320,413,933,267,719,290`（除以 `2⁶⁴ − 1` 等于 `0.18`） | 根网每 1 TAO 在子网共识中折算为 0.18 权重单位 |

早期白皮书草案与部分旧文档曾写“兑换池以 `1 rao`（`10⁻⁹`）极小流动性初始化”；主网正式上线前合入的 PR `#1212` 与 PR `#1274` 已将初始双边储备统一抬升至 1 TAO 与 1 alpha（各 `10⁹` rao，初始边际现价 `1.0 TAO/alpha`，池最低流动性保护线 `DefaultMinimumPoolLiquidity` 设为 `0.01 TAO`），防止首笔极小买单将边际现价推至极端高位。[^migrate]

<figure class="illustration">
  <strong>区块 4,920,351 账本状态一次性迁移</strong>
  <span class="plate"><img src="/images/dtao-migration-4920351.webp" alt="左侧为升级前单一 TAO 账本由根网至多 64 席验证者手工打分分配各子网份额；中间经区块 4,920,351 的 v2.0.0 一次性迁移；右侧存量 TAO 质押统一迁入根网 netuid 0（固定 TaoWeight = 0.18），64 个存量子网各以 1 TAO 比 1 alpha 初始储备建池且平滑慢线全部从 0 起步。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption><code>migrate_rao</code> 在同一区块内把存量 TAO 质押迁入根网 <code>netuid 0</code>，并为 64 个存量子网初始化等量双边储备与零起点慢线。</figcaption>
</figure>

## 两处常见的历史误读

### 64 个存量子网统一从零慢线起步

单读 `v2.0.0` 标签下的 `migrate_rao.rs`，代码确有一段过渡分支：把升级前各子网的 `EmissionValues` 除以 `10⁹`，折算为初始慢线价格 `SubnetMovingPrice`。但核查 Finney 主网归档节点可知，升级前夕各子网的 `EmissionValues` 已被提前清零；到区块 4,920,351 执行迁移时，全部 64 个非根子网写入的 `SubnetMovingPrice` 均为 `0`，所有老子网均从同一零慢线起跑积累平滑价格。详见[源码写法与主网升级块的实际差异](../history/root-voting.md#源码写法与主网升级块的差异)。

### 固定系数 `TaoWeight = 0.18` 与动态稀释的根网权重占比

不少二手文章把上线头 100 天的根网影响力退潮，误解成链上将 `TaoWeight` 参数从 `1.0` 调降到了 `0.18`。源码与链上存储显示，`TaoWeight` 自区块 4,920,351 写入 `0.18` 起，直至 `v602` 始终保持 `0.18` 不变（运行时代码里的编译期类型默认值反而是更低的约 `0.0527`）。[^taoweight]

从 `100%`（`1.0`）随时间自然衰减的指标是**根网有效权重占比**（`root_proportion`）：

```text
子网内单验证者权重 = 本地 alpha + 0.18 × 根网 TAO
根网有效权重占比   = (根网总 TAO × 0.18) / (根网总 TAO × 0.18 + 子网已发行 alpha)
```

在区块 4,920,351，各子网池外流通的 `SubnetAlphaOut` 全为 `0`，即使乘上 `0.18`，根网 TAO 仍占子网投票权与验证者分红的 `100%`。选定 `0.18` 这一固定系数，对应当时的存量规模：约 550 万至 600 万枚根网质押 TAO 折合有效权重约 100 万，在各子网每块新铸最多 2 枚 alpha 的稀释下，无需人工调参即可在约 100 至 120 天后自然降至 `50% ∶ 50%` 平价（至 2026 年底，发行量达 646 万枚 alpha 的成熟子网中根网基线占比已降至约 `5.7%`）。[^taoweight]

## 影响与后续改版

dTAO 消除了 64 个根网席位跨数十个行业人工打分的瓶颈，子网名额上限随后在 2025 年 9 月（`v3.2.8`）扩至 128 个、2026 年 11 月扩至 160 个，同时把押注单一子网业务的波动收束在各自兑换池内。

单靠平滑价格分配在上线首周即引发新博弈：2025 年 2 月 [SN28 被改成按持币量发奖的 meme 子网](2025-02-sn28-meme.md)，趁早期 `SubnetAlphaOut` 极小、根网权重仍占绝对优势的过渡窗口，基金会动用根网质押介入子网评分将其压下。此后二十二个月里，为抑制买盘自循环与平滑价格惯性，协议先后上线了 [TaoFlow 净流入分配](../history/taoflow.md)（2025-11）、[烧毁惩罚](../history/burn-penalty.md)（2026-06）、三次方价格门槛（2026-07）、根网[篮子 Root Reborn](../mechanisms/root.md)（2026-08）、[池税](../mechanisms/alpha-pool.md#池税)与[资金成熟度折扣](../mechanisms/credited-flow.md)（2026-12）。

## 教训

- 核对硬分叉或大版本迁移时，必须同时查迁移源码与升级前后两个归档区块的实际存储；源码里保留的平滑过渡分支在主网上可能因前置清零而从未生效。
- 区分固定协议系数（`TaoWeight = 0.18`）与随发行量变化的动态比例（`root_proportion`），避免把分母增发带来的自然稀释误写成治理调参。
- 排放份额直接挂钩浅池边际价格后，容易诱发“拉高币价套取协议增发”的资金博弈；后续上线的成熟度折扣与价格门槛，均在为首版纯慢线公式修补防刷边界。

## 来源

- 官方：[Emissions 概念文档](https://www.bittensor.com/docs/concepts/emissions)、[Dynamic TAO 说明](https://docs.learnbittensor.org/dynamic-tao)、[`v2.0.0` GitHub Release（2025-02-13）](https://github.com/RaoFoundation/subtensor/releases/tag/v2.0.0)
- 源码：[`v2.0.0` `migrate_rao.rs`](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/migrations/migrate_rao.rs)、[PR #1274](https://github.com/RaoFoundation/subtensor/pull/1274)

[^launch]: 官方：[Emissions: Alpha emission](https://www.bittensor.com/docs/concepts/emissions)（明确标注首个 dTAO 区块为 `4,920,351`）、[`v2.0.0` Release（2025-02-13T20:59:21Z）](https://github.com/RaoFoundation/subtensor/releases/tag/v2.0.0)。
[^migrate]: 源码：[`v2.0.0` `pallets/subtensor/src/migrations/migrate_rao.rs` 第 80–115 行](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/migrations/migrate_rao.rs#L80-L115)（设置 `NetworkMinLockCost = 10^9`、退还超出 1 TAO 的历史 `SubnetLocked`、写入 `1 TAO : 1 alpha` 初始储备）、[PR #1274](https://github.com/RaoFoundation/subtensor/pull/1274)。
[^taoweight]: 源码：[`migrate_rao.rs` 第 80–85 行](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/migrations/migrate_rao.rs#L80-L85)（`// Set global weight to 18% from the start`，写入 `3_320_413_933_267_719_290`）、[`v602` `runtime/src/lib.rs` 默认常量 `SubtensorInitialTaoWeight`](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1527)。三方：[Chain of Thought：dTAO After 120 Days 社区电话会纪要（2025-07）](https://podcasts.chainofthought.xyz/podcast-summaries/dtao-after-120-days-tao-weight-debate-bittensor-community-call)。
