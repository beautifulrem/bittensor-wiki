# 2025-12 首次减半

> **证据**：链上区块、第三方逐块核对  
> **相关**：[发行与减半](../mechanisms/issuance.md)、[补贴与真实需求](../analysis/subsidy-vs-demand.md)

2025 年 12 月 15 日 13:31:24 UTC，发行量越过 1,050 万，区块 7,103,975 是最后一个发 1 TAO 的块，下一块起每块 0.5。每天按 7,200 块估算，发行预算从 7,200 降到 3,600 TAO。

<figure class="diagram">
  <strong>越线的那一块，为什么仍发 1 TAO？</strong>
  <div class="columns" style="--unit: 110px">
    <span class="said" style="--n: 1"><b>1</b><i></i>7,103,974<small>10,499,999.69</small></span>
    <span class="said" style="--n: 1"><b>1</b><i></i>7,103,975<small>10,500,000.69</small></span>
    <span class="paid" style="--n: 0.5"><b>0.5</b><i></i>7,103,976<small>10,500,001.19</small></span>
  </div>
  <figcaption>2025-12-15。区块号下面是该块末尾的发行计数。每块开始时先读上一块留下的数，第 7,103,975 块读到的还不足 1,050 万，下一块才按 0.5 TAO 发。参与者的 alpha 发放量不随这次减半。</figcaption>
</figure>

## 哪一个块开始减半

归档记录中，跨线前后运行的都是 v3.3.1-362。下表读的是块末的 `SubtensorModule.TotalIssuance`，单位为 TAO。[^blocks]

| 区块 | 时间（UTC） | 发行计数 | 该块的发行预算 |
|---|---|---:|---:|
| 7,103,974 | 13:31:12 | 10,499,999.689133872 | 1 |
| 7,103,975 | 13:31:24 | 10,500,000.687756743 | 1 |
| 7,103,976 | 13:31:36 | 10,500,001.186311010 | 0.5 |

第 7,103,975 块开始时尚未跨线，按 1 TAO 计算。下一块读到越线后的计数，才切到 0.5 TAO。两块的计数净增分别是 0.998622871 和 0.498554267 TAO。净增还受回收等操作影响，不能直接当成毛发行预算。

## 影响

假设一个子网占全网份额的 2%，池价为每枚 alpha 0.01 TAO，本子网的 alpha 还没减半。按当时的代码把配对注资、剩余 TAO 和参与者发放分开列。[^old]

| 每块 | 减半前 | 减半后 |
|---|---:|---:|
| 全网 TAO 预算 | 1 | 0.5 |
| 分给该子网的 TAO | 0.02 | 0.01 |
| 配对入池的 alpha 上限 | 1 | 0.5 |
| 配对入池的 TAO | 0.01 | 0.005 |
| 剩余的 TAO | 0.01 | 0.005 |
| 参与者侧的 alpha | 1 | 1 |

减半后的 0.01 TAO 按池价可以买 1 枚 alpha。当时上限只有 0.5 枚，所以配对用掉 0.005 TAO。子网主、矿工和验证者分的仍是 1 枚 alpha。个人实得还要看评分与分配比例。v602 的配池上限已经改为[根网比例乘本地 alpha 发行量](../mechanisms/alpha-pool.md#每块的注资)，不能照搬这个例子预测下一次减半。

ForkLog 记录当日价格下跌约 8%，CriptoNoticias 在 12 月 17 日写过去七天下跌 17.4%。统计窗口不同，两个跌幅都不足以单独证明减半对价格的影响。[^price]

## 教训

- 减半由发行计数触发。[回收与销毁](../mechanisms/issuance.md)对计数的影响不同，倒计时的估算也可能相差几周。
- 名义发行预算、子网的 TAO 份额、个人拿到的 alpha 要分列。只在子网份额不变时，这个子网的 TAO 预算才会恰好减半。
- `BlockEmission` 在第 7,103,976 块仍读到 1 TAO。估算当时的日额要用发行公式，按每天 7,200 块折算为约 3,600 TAO。

## 来源

[^blocks]: 链上：主网表中三个区块的时间戳和 `TotalIssuance`、第 7,103,975 至 7,103,976 块的 `System.LastRuntimeUpgrade` 和 `BlockEmission`，2026-12-26 复查。
[^old]: 官方：[减半前热修](https://github.com/RaoFoundation/subtensor/releases/tag/v3.3.1-362)。源码：[v3.3.1-362 两种发行量与注资上限](https://github.com/RaoFoundation/subtensor/blob/v3.3.1-362/pallets/subtensor/src/coinbase/run_coinbase.rs#L127-L164)、[v602 的配池上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L331-L365)。
[^price]: 三方：[CriptoNoticias](https://www.criptonoticias.com/mercados/bittensor-tao-primer-halving)、[ForkLog](https://forklog.com/en/bittensor-token-drops-8-following-first-halving)；逐块核对见 [Grey Area Labs](https://greyarealabs.co/2026/03/23/bittensor-halving-tokenomics)。
