# 发行与减半

> **状态**：现行  
> **核对**：v602 源码；主网区块 9,790,995（2026-12-24）  
> **相关**：[子网份额](subnet-share.md)、[首次减半](../events/2025-12-first-halving.md)、[补贴与真实需求](../analysis/subsidy-vs-demand.md)

TAO 上限 2,100 万，没有预挖，也没有代币销售。每块新发多少由**已发行量**决定，与区块高度无关：发行量每越过剩余额度的一半，单块发行减半。

| 阶段 | 发行量达到 | 每块 | 每天约 | 时间 |
|---|---:|---:|---:|---|
| 起始 | 0 | 1 | 7,200 | 至 2025-12-15 |
| 第一次减半 | 10,500,000 | 0.5 | 3,600 | 2025-12-15，区块 7,103,976 起 |
| 第二次减半 | 15,750,000 | 0.25 | 1,800 | 估计 2029-12 至 2030-01 |
| 第三次减半 | 18,375,000 | 0.125 | 900 | 约再过四年 |
| 第四次减半 | 19,687,500 | 0.0625 | 450 | 约再过四年 |

<figure class="diagram trend steps">
  <strong>发行量到达门槛后的每块产量 · TAO</strong>
  <div class="plot">
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H150V50H300V75H450V87.5H600V100H0Z" fill="currentColor" opacity=".09"/>
      <path d="M0 0H150V50H300V75H450V87.5H600" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <span style="left: 12.5%; --level: 0%"><b>1</b>起始</span>
    <span style="left: 37.5%; --level: 50%"><b>0.5</b>1,050</span>
    <span style="left: 62.5%; --level: 75%"><b>0.25</b>1,575</span>
    <span style="left: 87.5%; --level: 87.5%"><b>0.125</b>1,837.5</span>
  </div>
  <figcaption>横轴按顺序列出累计发行量门槛，单位为万 TAO。每发完剩余额度的一半，单块产量就减半。</figcaption>
</figure>

## 计算方法

链取 `log2(1 / (1 − 发行量 / 21,000,000))` 的整数部分 n，单块发行为 `1 / 2^n` TAO。[^code] 发行量 11,864,428 时 n = 1，所以是 0.5。

存储项 `BlockEmission` 在主网仍显示 1 TAO。它是旧值，没有参与现在的计算，直接读它会得出错误的发行速度。[^chain]

## 为什么算不准减半日期

有些 TAO 会从发行计数里扣掉，等于把钟往回拨。这类 TAO 叫 recycled。dTAO 之前的注册费这样处理。2025-02-13 起子网 UID 的注册费换进子网池（换得的 alpha 才被回收或销毁），不再减少 TAO 发行量；根网注册费按 `RemovalMode` 处理，现为 Burn。被 burned 的 TAO 则留在计数里，只是再也没人能用。

v508 起，几种销毁来源共用一个开关 `RemovalMode`，默认是 Burn。余额模块记录的总量会下降，子网模块用来算减半的 `TotalIssuance` 不变，所以池税和利息的销毁不会推迟减半。[^v508]

按 2026 年 9 月到 10 月的净发行速度推算，第二次减半落在 2030 年 1 月初；按每块足额 0.5 推算则是 2029 年 12 月初。[^grey]

## alpha 的发行

每个子网的 alpha 用同一条曲线，各算各的。每种 alpha 上限 2,100 万。发行量到 1,050 万之前，每块给参与者铸 1 个 alpha，另外最多再铸 1 个配进兑换池。FalconX 在 2026 年 5 月引用的估计是，最老的一批子网最早在 2027 年迎来首次 alpha 减半。[^falconx]

TAO 减半只影响进池子的 TAO 和配套 alpha。矿工、验证者和子网主拿到的 alpha 数量不受影响。

## 最小单位

1 TAO = 10⁹ rao。账户余额低于 500 rao 会被清除（存在性押金）。

## 参见

- [已失效的说法：每块 1 TAO、每天 7,200](../reference/outdated-claims.md)

[^code]: 源码：[`block_emission.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_emission.rs)。
[^chain]: 链上：`SubtensorModule.TotalIssuance`、`BlockEmission`，区块 9,790,995。
[^v508]: 官方：[V508 发布页](https://www.bittensor.com/releases/v508-upgrade)。
[^grey]: 三方：Grey Area Labs，[The Bittensor Halving](https://greyarealabs.co/2026/03/23/bittensor-halving-tokenomics)。
[^falconx]: 三方：[FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)，2026-05-13。作者持有子网数据公司，文中已披露。
