# 发行与减半

> **状态**：现行  
> **核对**：v602 源码；主网区块 9,805,628（2026-12-26）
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

链取 `log2(1 / (1 − 发行量 / 21,000,000))` 的整数部分 n，单块发行为 `1 / 2^n` TAO。[^code] 发行计数约为 11,871,744 TAO 时 n = 1，所以是 0.5。

存储项 `BlockEmission` 在主网仍显示 1 TAO。它是旧值，没有参与现在的计算，直接读它会得出错误的发行速度。[^chain]

### 用纸笔走过一道减半线

先不用对数。把上限 2,100 万的一半 1,050 万写在左边，再把剩下的 1,050 万取一半，加到左边，就得到第二道线 1,575 万。每跨过一道线，新发速度减半。公式中的 n 只是在数已经跨过几道线。

假设计算本块发行时计数为 15,749,999 TAO，之后没有额外移除、上限截断或其他变动。

| 计算开始时的计数 | 本块应发 | 加上后 |
|---:|---:|---:|
| 15,749,999 | 0.5 | 15,749,999.5 |
| 15,749,999.5 | 0.5 | 15,750,000 |
| 15,750,000 | 0.25 | 15,750,000.25 |

<details>
<summary>第二行结束后，在下次计算前移除 1 TAO。销毁和回收的结果一样吗？</summary>

若按 Burn 销毁，流通中少了 1，判定阶段的计数仍为 15,750,000，下一块发 0.25。若按 Recycle 回收，计数退回 15,749,999，按公式下一块发 0.5。两个分支只是对照实验。要核历史上的切换顺序，见[首次减半的真实区块](../events/2025-12-first-halving.md)。

</details>

### 同名的两本账

子网模块和余额模块都有一个叫 `TotalIssuance` 的数。前者决定处在哪个减半阶段，后者记录余额系统的总量。算出本块应发的数量后，铸造函数还会对两本账取较大值，用 2,100 万减去它，限制本次最多能铸多少。[^supply]

以主网区块 9,805,628 为例，按最小单位 rao 核对：

| 账目 | 读数（rao） |
|---|---:|
| 余额模块 `Balances.TotalIssuance` | 11,861,809,849,217,526 |
| 加上 `TotalTaoBurned` | 9,934,209,446,981 |
| 加上历史差额 `IssuanceAccountingGap` | 0 |
| 等于 `SubtensorModule.TotalIssuance` | 11,871,744,058,664,507 |

同名的两个数相差约 9,934.21 TAO。这个区块的历史差额恰好是零；若读别的区块，要按带符号的差额核算。见[用同一块数据对账](../reference/block-audit.md)。[^ledger]

## 为什么算不准减半日期

有些 TAO 会从发行计数里扣掉，等于把钟往回拨。这类 TAO 叫 recycled。dTAO 之前的注册费这样处理。2025-02-13 起子网 UID 的注册费换进子网池（换得的 alpha 才被回收或销毁），不再减少 TAO 发行量；根网注册费按 `RemovalMode` 处理，现为 Burn。被 burned 的 TAO 则留在计数里，只是再也没人能用。

v508 起，几种销毁来源共用一个开关 `RemovalMode`，默认是 Burn。余额模块记录的总量会下降，子网模块用来算减半的 `TotalIssuance` 不变，所以池税和利息的销毁不会推迟减半。[^v508]

假设还差 2 TAO 到下次减半，期间没有其他变动，每块足额发 0.5 TAO。原本再发 4 块就到门槛。若此刻回收 1 TAO，差额变成 3，要发 6 块；若改为销毁 1 TAO，仍只要 4 块。两种方式都让余额减少，只有回收把减半日期往后推。[^remove]

按 2026 年 9 月到 10 月的净发行速度推算，第二次减半落在 2030 年 1 月初；按每块足额 0.5 推算则是 2029 年 12 月初。[^grey]

## alpha 的发行

每个子网的 alpha 用同一条曲线，各算各的。每种 alpha 上限 2,100 万。发行量到 1,050 万之前，每块给参与者铸 1 个 alpha，另外最多再铸 1 个配进兑换池。FalconX 在 2026 年 5 月引用的估计是，最老的一批子网最早在 2027 年迎来首次 alpha 减半。[^falconx]

### 为什么同样分到 TAO，铸出的 alpha 却不同

假设两个子网平分本块的 0.5 TAO。甲的 alpha 尚未减半，乙的 alpha 已经减半一次。甲乙各有 0.25 TAO 预算，但给参与者拆分的毛额分别为 1 和 0.5 枚各自的 alpha。配池另算，上限是本子网当块的 alpha 曲线值乘根比例。[^alpha]

TAO 减半不会直接把这笔参与者毛额除以二。若减半前后都触及配池上限，连配池 alpha 也可能不变，减少的是链上买入。见[同一笔 TAO 预算的两种用途](alpha-pool.md#每块的注资)。

### 回收会改变下次计算的基数

算 alpha 的减半档位，链加总池内、池外和已铸出但暂未参与定价的 alpha。假如一个子网本块给参与者铸 1 枚，另铸 0.25 枚配池，拆分时销毁 0.10、回收 0.05，忽略其他变动，发行计数净增 `1 + 0.25 − 0.05 = 1.20`。销毁的 0.10 仍在计数里。协议另外买走旧 alpha，只改变归属，不能再加一遍。[^count]

## 最小单位

1 TAO = 10⁹ rao。账户余额低于 500 rao 会被清除（存在性押金）。

## 参见

- [已失效的说法：每块 1 TAO、每天 7,200](../reference/outdated-claims.md)

[^code]: 源码：[`block_emission.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_emission.rs)。
[^chain]: 链上：`SubtensorModule.TotalIssuance`、`BlockEmission`，区块 9,805,628。
[^v508]: 官方：[V508 发布页](https://www.bittensor.com/releases/v508-upgrade)。
[^grey]: 三方：Grey Area Labs，[The Bittensor Halving](https://greyarealabs.co/2026/03/23/bittensor-halving-tokenomics)。
[^falconx]: 三方：[FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)，2026-05-13。作者持有子网数据公司，文中已披露。
[^supply]: 源码：[v602 `calculate_block_emission` 和减半函数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_emission.rs#L21-L80)、[旧存储已弃用](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L2129-L2133)、[`mint_tao` 的上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/tao.rs#L343-L360)。
[^ledger]: 链上：区块 9,805,628，表中四项。源码：[v602 `issuance_accounting_holds`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/tao.rs#L304-L310)、[历史差额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L2200-L2205)。
[^remove]: 源码：[v602 `note_tao_removal`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/tao.rs#L249-L285)。本例把回收作为反事实比较，取样时主网选择 Burn。
[^alpha]: 源码：[v602 TAO 预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L111-L127)、[`get_subnet_terms` 的两笔 alpha](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L327-L372)。
[^count]: 源码：[v602 `get_alpha_issuance`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L34-L38)、[配池铸造](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L272-L289)、[毛额及扣除](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L407-L432)、[销毁和回收](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/alpha.rs#L38-L58)、[资产模块计数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/alpha-assets/src/lib.rs#L357-L387)。
