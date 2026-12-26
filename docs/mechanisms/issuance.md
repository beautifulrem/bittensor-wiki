<script setup lang="ts">
import IssuanceLab from "../.vitepress/theme/IssuanceLab.vue";
</script>

# 发行与减半

> **状态**：现行  
> **核对**：v602 源码；主网区块 9,805,628（2026-12-26）
> **相关**：[子网份额](subnet-share.md)、[首次减半](../events/2025-12-first-halving.md)、[补贴与真实需求](../analysis/subsidy-vs-demand.md)

TAO 上限 2,100 万，没有预挖，也没有代币销售。每块新发多少由**已发行量**决定，与区块高度无关：发行量每越过剩余额度的一半，单块发行减半。读本页前只需了解 [概览](../start/overview.md) 中的 TAO 与 alpha 区分；读完后可以回答：为什么减半日期会随链上移除规则漂移、销毁（Burn）与回收（Recycle）如何分别改动两本账、各子网的 alpha 为什么有自己独立的减半进度。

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

## 为什么按发行量触发减半，不按区块高度

比特币固定每 210,000 个区块减半一次，只要知道平均出块间隔就能推算大致年份。Bittensor 早期把席位注册费直接退回未发行额度（`Recycle`）：有人注册席位，已发总量就倒退一截，相当于把这些代币留给未来的区块重新铸出。为了让“重新铸出的代币”不挤占后续阶段的额度，协议把减半触发条件绑在累计发行计数 `SubtensorModule.TotalIssuance` 上，只有净发出的总量真正跨过 1,050 万、1,575 万等门槛时才减半。

这套设计带来了两个直接后果：

- 只要链上存在回收（`Recycle`），减半发生的具体区块高度无法事先写死，只能按当时的净增长速度动态逼近。
- 一旦协议把移除模式切到销毁（`Burn`，主网自 v508 起默认如此），代币从流通余额中消失，却不再从减半计数中扣回，销毁从此只减少流通盘，不再推迟减半。

## 计算方法

链在每块开始铸币时读取 `SubtensorModule.TotalIssuance`，按 32 位小数定点数（`I96F32`）执行以下公式：[^code]

```text
n = floor( log2( 1 / (1 − S / 21,000,000) ) )
单块发行量 = E₀ / 2^n
```

| 符号 | 含义与来源 | 单位与范围 | 计算意义 |
|---|---|---|---|
| `S` | `SubtensorModule.TotalIssuance`，子网模块的减半判定计数 | 代码内为整数 `rao`，`0 ≤ S < 2.1 × 10¹⁶`（即 2,100 万 TAO） | 度量历史上已占用的发行额度 |
| `21,000,000` | 代码内写作 `2.0 × 10,500,000,000,000,000` rao，对应 `TotalSupply` | 整数 `rao` | 总发行上限；`S` 达到上限时函数直接返回 `0` |
| `1 − S / 21,000,000` | 尚未发出的剩余额度占比 | 无量纲，`(0, 1]` | 每减半一次，剩余占比缩小到原来的 `1/2` |
| `n` | 对数结果的向下取整（`floored_residual`） | 非负整数 `0, 1, 2, …` | 当前处于第几次减半档位 |
| `E₀` | `DefaultBlockEmission`，初始单块产量 | `1,000,000,000 rao`（1 TAO） | 第 0 档的基准产量 |

用普通计算器代入主网区块 9,805,628 的 `S = 11,871,744.058664507` TAO 逐步复算：

1. 算已发占比：`11,871,744.058664507 / 21,000,000 ≈ 0.56532115`。
2. 算剩余未发占比：`1 − 0.56532115 = 0.43467885`。
3. 取倒数并求以 2 为底的对数：`1 / 0.43467885 ≈ 2.300549`，`log2(2.300549) = ln(2.300549) / ln(2) ≈ 1.201978`。
4. 向下取整得 `n = 1`，单块发行量 `1 / 2¹ = 0.5 TAO`（`500,000,000 rao`）。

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

<details>
<summary>协议单元测试如何验证“到顶后销毁也不会重新打开铸币空间”</summary>

v602 的 [`tests/tao_removal.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/tao_removal.rs#L47-L151) 用三组断言锁死了两本账的边界行为：

1. **回收模式同步下调两本账**（`recycle_mode_lowers_both_tis_and_counts`）：切到 `TaoRemovalMode::Recycle` 后从账户移除 `500 rao`，`Balances.TotalIssuance` 与 `SubtensorModule.TotalIssuance` 同时减 `500`，`TotalTaoRecycled` 记 `500`，恒等式 `Subtensor TI == Balances TI + TotalTaoBurned + IssuanceAccountingGap` 保持成立。
2. **中途切换模式不污染历史累计**（`switch_flip_changes_subsequent_accounting`）：先在 `Burn` 下移除 `100 rao`，再切到 `Recycle` 移除 `50 rao`，最终 `TotalTaoBurned = 100`、`TotalTaoRecycled = 50`，`SubtensorModule.TotalIssuance` 只减少后一次的 `50 rao`。
3. **满上限 2,100 万后销毁不能腾出新铸额度**（`mint_tao_caps_against_subtensor_ti_so_burns_do_not_open_headroom`）：测试先把 `SubtensorModule.TotalIssuance` 钉在 `MAX_TAO_ISSUANCE`（`2.1 × 10¹⁶ rao`），再在 `Burn` 模式下销毁 `1,000 rao`。此时 `Balances.TotalIssuance` 已低于 2,100 万，但由于 `mint_tao` 取 `max(SubtensorModule.TotalIssuance, Balances.TotalIssuance)` 与上限相减，调用 `mint_tao(1)` 返回的铸币额度仍严格为 `0`。

</details>

## 为什么算不准减半日期

有些 TAO 会从发行计数里扣掉，等于把钟往回拨。这类 TAO 叫 recycled。dTAO 之前的注册费这样处理。2025-02-13 起子网 UID 的注册费换进子网池（换得的 alpha 才被回收或销毁），不再减少 TAO 发行量；根网注册费按 `RemovalMode` 处理，现为 Burn。被 burned 的 TAO 则留在计数里，只是再也没人能用。

v508 起，几种销毁来源共用一个开关 `RemovalMode`，默认是 Burn。余额模块记录的总量会下降，子网模块用来算减半的 `TotalIssuance` 不变，所以池税和利息的销毁不会推迟减半。[^v508]

假设还差 2 TAO 到下次减半，期间没有其他变动，每块足额发 0.5 TAO。原本再发 4 块就到门槛。若此刻回收 1 TAO，差额变成 3，要发 6 块；若改为销毁 1 TAO，仍只要 4 块。两种方式都让余额减少，只有回收把减半日期往后推。[^remove]

按 2026 年 9 月到 10 月的净发行速度推算，第二次减半落在 2030 年 1 月初；按每块足额 0.5 推算则是 2029 年 12 月初。[^grey]

### 试算：改变移除量与记账模式

先在心里预测：保持主网快照发行量不变，把“每日移除量”从 400 TAO 拉到 1,800 TAO，在现行 `Burn` 模式下距离第二次减半的天数会变吗？再切换到 `Recycle` 观察天数如何跳变。

<IssuanceLab />

## alpha 的发行

每个子网的 alpha 用同一条曲线，各算各的。每种 alpha 上限 2,100 万。发行量到 1,050 万之前，每块给参与者铸 1 个 alpha，另外最多再铸 1 个配进兑换池。FalconX 在 2026 年 5 月引用的估计是，最老的一批子网最早在 2027 年迎来首次 alpha 减半。[^falconx]

### 为什么同样分到 TAO，铸出的 alpha 却不同

假设两个子网平分本块的 0.5 TAO。甲的 alpha 尚未减半，乙的 alpha 已经减半一次。甲乙各有 0.25 TAO 预算，但给参与者拆分的毛额分别为 1 和 0.5 枚各自的 alpha。配池另算，上限是本子网当块的 alpha 曲线值乘根比例。[^alpha]

TAO 减半不会直接把这笔参与者毛额除以二。若减半前后都触及配池上限，连配池 alpha 也可能不变，减少的是链上买入。见[同一笔 TAO 预算的两种用途](alpha-pool.md#每块的注资)。

### 回收会改变下次计算的基数

算 alpha 的减半档位，链调用 `get_alpha_issuance(netuid)`，把三项相加：池内定价储备 `SubnetAlphaIn`、池外流通总量 `SubnetAlphaOut`，以及因权重触底暂存在水库里的 `BalancerAlphaReservoir`。假如一个子网本块给参与者铸 1 枚，另铸 0.25 枚配池，拆分时销毁 0.10、回收 0.05，忽略其他变动，发行计数净增 `1 + 0.25 − 0.05 = 1.20`。销毁的 0.10 仍在 `SubnetAlphaOut` 计数里。

协议用多余 TAO 执行链上买入（`chain buy`）时，只是把池里的 `SubnetAlphaIn` 换出来记入协议持仓 `SubnetProtocolAlpha`（归在 `SubnetAlphaOut` 名下）。`SubnetAlphaIn` 减少多少，`SubnetAlphaOut` 就增加多少，两者之和不变，因此协议买入不会加快该子网的 alpha 减半。[^count]

<details>
<summary>练习：假设两个同日启动的子网每块分到的 TAO 预算相同、alpha 现价相同且内部回收率均为 0，但甲因配池上限较低，大部分 TAO 走了协议买入；乙的配池上限更高，全部 TAO 都按现价配对新铸 alpha 入池。哪个子网会先迎来首次 alpha 减半？</summary>

子网乙会先迎来首次 alpha 减半（若不限定两者的 TAO 预算和现价相同，则仅凭协议买入占比无法直接判定快慢，必须比较每块实际新铸的 `alpha_in` 绝对量）。在相同 TAO 预算与现价下，两网每块都为参与者新铸 1 枚 `alpha_out`，而乙每块按 `TAO / 现价` 足额新铸了更多配池 `alpha_in`；甲超出上限的那部分 TAO 走了协议买入，只是从池内买出已有 alpha 记入 `SubnetProtocolAlpha`，不新铸任何 alpha，因此乙的 `SubnetAlphaIn + SubnetAlphaOut` 更快触达 1,050 万枚门槛。

</details>

### 两道减半线恰好接近时

把全网 TAO 发行计数和某子网的 alpha 发行计数分开。假设子网始终分到全网 TAO 的 6%，现价为 0.1 TAO，根比例近似固定在 25%，没有回收、池税和取整。下面四行是独立的单块情景。[^twolines]

| 所处档位 | 全网每块 TAO | 子网 TAO | 参与者 alpha | 配池 alpha | 协议买入预算 TAO | alpha 计数净增 |
|---|---:|---:|---:|---:|---:|---:|
| 两者都未首次减半 | 1 | 0.06 | 1 | 0.25 | 0.035 | 1.25 |
| 只有 TAO 已减半 | 0.5 | 0.03 | 1 | 0.25 | 0.005 | 1.25 |
| 只有该网 alpha 已减半 | 1 | 0.06 | 0.5 | 0.125 | 0.0475 | 0.625 |
| 两者均已减半 | 0.5 | 0.03 | 0.5 | 0.125 | 0.0175 | 0.625 |

从第二行到第四行，参与者新币减半，协议买入预算却从 0.005 增到 0.0175 TAO。原因是配池上限也减半了。少配的 `0.125 × 0.1 = 0.0125 TAO` 改走买入。若现价足够高，让预算连新上限都用不完，买入仍可为零。

再设该网本块开始时的 alpha 发行计数离减半还差 0.8 枚，TAO 已减半。先按第二行计算，本块净增 1.25，跨线 0.45 枚。下一块才按新档计算，不能把刚过去的一块拆成前后两个档。实际复盘时要用下一块自己的价格、份额与根比例。

[^twolines]: 源码：[v602 先读取各子网发行计数，再求曲线值和两笔预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L331-L372)、[发行档位](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_emission.rs#L21-L80)。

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
