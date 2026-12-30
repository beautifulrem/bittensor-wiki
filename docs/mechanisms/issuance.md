<script setup lang="ts">
import IssuanceLab from "../.vitepress/theme/IssuanceLab.vue";
</script>

# 发行与减半

> **状态**：现行  
> **核对**：v602 源码；主网区块 9,805,628（2026-12-26）
> **相关**：[子网份额](subnet-share.md)、[首次减半](../events/2025-12-first-halving.md)、[补贴与真实需求](../analysis/subsidy-vs-demand.md)、[已失效的说法](../reference/outdated-claims.md)

TAO 总发行上限为 2,100 万枚，零预挖、无首次代币销售；每当累计发行计数（`SubtensorModule.TotalIssuance`）跨过剩余未发额度的一半时，单块名义产量即减半一次。首次减半已于累计发行达 1,050 万枚时触发（单块产量由 1 TAO 降至 0.5 TAO），下一道门槛为 1,575 万枚；两次减半间隔的具体区块数取决于期间回收冲减计数的 TAO 数量，而各非根子网的 [alpha](../start/overview.md) 则按本网累计发行量独立触发减半。

| 阶段 | 发行量达到 | 每块 | 每天约 | 时间 |
|---|---:|---:|---:|---|
| 起始 | 0 | 1 | 7,200 | 至 2025-12-15 |
| 第一次减半 | 10,500,000 | 0.5 | 3,600 | 2025-12-15，区块 7,103,976 起 |
| 第二次减半 | 15,750,000 | 0.25 | 1,800 | 估计 2029-12 至 2030-01 |
| 第三次减半 | 18,375,000 | 0.125 | 900 | 约再过四年 |
| 第四次减半 | 19,687,500 | 0.0625 | 450 | 约再过四年 |

## 按累计发行量触发减半的原因

比特币固定每 210,000 个区块减半一次，只要知道平均出块间隔就能推算大致年份。Bittensor 早期把席位注册费直接退回未发行额度（`Recycle`）：有人注册席位，已发总量就倒退一截，相当于把这些代币留给未来的区块重新铸出。为了让重新铸出的代币不挤占后续阶段的额度，协议把减半触发条件绑在累计发行计数 `SubtensorModule.TotalIssuance` 上，只有净发出的总量真正跨过 1,050 万、1,575 万等门槛时才减半。

这套规则与按固定区块高度减半的区块链有两点不同：

- 只要链上存在回收（`Recycle`），减半发生的具体区块高度无法事先写死，只能按当时的净增长速度动态逼近。
- 一旦协议把移除模式切到销毁（`Burn`，主网自 v508 起默认如此），代币从流通余额中消失，却不再从减半计数中扣回，销毁从此只减少流通盘，不再推迟减半。

<figure class="illustration">
  <strong>TAO 与不同时间上线子网 alpha 的独立供应减半曲线</strong>
  <span class="plate"><img src="/images/papers/dtao-supply-halving.webp" alt="纵轴为代币供应量（上限 2.1 × 10⁷），横轴为年数（0 至 24 年）：蓝色 TAO 曲线自第 0 年起按累计发行阶梯式减半，红色 Alpha1 与绿色 Alpha2 分别在更晚年份建网起步，各自沿独立累计发行量跨过 1,050 万与 1,575 万门槛并收敛至 2,100 万上限。" width="1440" height="1031" loading="lazy" decoding="async" /></span>
  <figcaption>全网 TAO 与各非根子网 alpha 分别维护独立发行计数，晚建网的子网从零累计并在各自跨过 1,050 万门槛时独立触发首次减半（来源：Rao Foundation，<a href="https://bittensor.com/dtao-whitepaper">Dynamic TAO 白皮书</a> 图 5，收录于 <a href="https://github.com/RaoFoundation/subtensor"><code>RaoFoundation/subtensor</code></a>，<a href="https://www.apache.org/licenses/LICENSE-2.0">Apache-2.0 许可</a>，原图转换 WebP）。</figcaption>
</figure>

## 计算方法

链在每块开始铸币时读取 `SubtensorModule.TotalIssuance`，按 32 位小数定点数（`I96F32`）求取减半档位与单块产量：[^code]

```text
n = floor( log2( 1 / (1 − S / 21,000,000) ) )
单块发行量 = E₀ / 2^n
```

| 符号 | 含义与来源 | 单位与范围 | 计算意义 |
|---|---|---|---|
| `S` | `SubtensorModule.TotalIssuance`，子网模块的减半判定计数 | 代码内为整数 `rao`，`0 ≤ S < 2.1 × 10¹⁶`（即 2,100 万 TAO） | 度量历史上已占用的发行额度 |
| `21,000,000` | 代码内写作 `2.0 × 10,500,000,000,000,000` rao，对应 `TotalSupply` | 整数 `rao` | 总发行上限；`S` 达到上限时函数直接返回 `0` |
| `1 − S / 21,000,000` | 尚未发出的剩余额度占比 | 比值，`(0, 1]` | 每减半一次，剩余占比缩小到原来的 `1/2` |
| `n` | 对数结果的向下取整（`floored_residual`） | 非负整数 `0, 1, 2, …` | 当前处于第几次减半档位 |
| `E₀` | `DefaultBlockEmission`，初始单块产量 | `1,000,000,000 rao`（1 TAO） | 第 0 档的基准产量 |

用普通计算器代入主网区块 9,805,628 的 `S = 11,871,744.058664507` TAO 逐步复算：

1. 算已发占比：`11,871,744.058664507 / 21,000,000 ≈ 0.56532115`。
2. 算剩余未发占比：`1 − 0.56532115 = 0.43467885`。
3. 取倒数并求以 2 为底的对数：`1 / 0.43467885 ≈ 2.300549`，`log2(2.300549) = ln(2.300549) / ln(2) ≈ 1.201978`。
4. 向下取整得 `n = 1`，单块发行量 `1 / 2¹ = 0.5 TAO`（`500,000,000 rao`）。

存储项 `BlockEmission` 在主网仍显示 1 TAO。它是旧值，没有参与现在的计算，直接读它会得出错误的发行速度。[^chain]

### 跨越 1,575 万门槛的逐块切换算例

不借助对数也能直接切分门槛：2,100 万取半为 1,050 万，剩余额度再取半累加得 1,575 万。每跨过一道线，单块产量减半，公式中的 n 即已跨过的门槛数。

假设计算本块发行时计数为 15,749,999 TAO，之后没有额外移除、上限截断或其他变动。

| 计算开始时的计数 | 本块应发 | 加上后 |
|---:|---:|---:|
| 15,749,999 | 0.5 | 15,749,999.5 |
| 15,749,999.5 | 0.5 | 15,750,000 |
| 15,750,000 | 0.25 | 15,750,000.25 |

<details>
<summary>算例：临界点移除 1 TAO 时销毁与回收对下一块档位的差异</summary>

在累计计数刚达 `15,750,000 TAO` 后且下一块铸币前移除 `1 TAO`：若按现行 `Burn` 模式销毁，流通余额减少 `1 TAO`，但减半判定计数仍为 `15,750,000`，下一块切入 `0.25 TAO` 档位；若按旧版 `Recycle` 模式回收，减半判定计数退回 `15,749,999`，下一块仍按 `0.5 TAO` 计发。首次减半的主网逐块读数见 [2025-12 首次减半](../events/2025-12-first-halving.md)。

</details>

### 子网模块与余额模块的双发行账本

`SubtensorModule` 与 `Balances` 模块各自维护一项名为 `TotalIssuance` 的总量存储：`SubtensorModule` 的计数决定当前减半档位，`Balances` 的计数汇总全链账户流通余额；每块铸造前，运行时取两项存储中的较大值与 `2,100 万` 上限求差，作为当块实际可铸造额度的硬上限。[^supply]

以主网区块 9,805,628 为例，按最小单位 rao 核对：

| 账目 | 读数（rao） |
|---|---:|
| 余额模块 `Balances.TotalIssuance` | 11,861,809,849,217,526 |
| 加上 `TotalTaoBurned` | 9,934,209,446,981 |
| 加上历史差额 `IssuanceAccountingGap` | 0 |
| 等于 `SubtensorModule.TotalIssuance` | 11,871,744,058,664,507 |

同名的两个发行量读数相差约 `9,934.21 TAO`；该区块的历史差额项恰好为零，核对其他历史高度时须代入带符号的 `IssuanceAccountingGap`，详见 [单区块发行与注资对账](../reference/block-audit.md)。[^ledger]

<details>
<summary>协议单元测试对“触顶后销毁不重开铸币空间”的校验</summary>

v602 的 [`tests/tao_removal.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/tao_removal.rs#L47-L151) 用三组断言锁死了两本账的边界行为：

1. `recycle_mode_lowers_both_tis_and_counts`：切到 `TaoRemovalMode::Recycle` 后从账户移除 500 rao，`Balances.TotalIssuance` 与 `SubtensorModule.TotalIssuance` 同时减 500，`TotalTaoRecycled` 记 500，恒等式 `Subtensor TI == Balances TI + TotalTaoBurned + IssuanceAccountingGap` 保持成立。
2. `switch_flip_changes_subsequent_accounting`：先在 `Burn` 下移除 100 rao，再切到 `Recycle` 移除 50 rao，最终 `TotalTaoBurned = 100`、`TotalTaoRecycled = 50`，`SubtensorModule.TotalIssuance` 只减少后一次的 50 rao。
3. `mint_tao_caps_against_subtensor_ti_so_burns_do_not_open_headroom`：先把 `SubtensorModule.TotalIssuance` 钉在 `MAX_TAO_ISSUANCE`（`2.1 × 10¹⁶` rao），再在 `Burn` 模式下销毁 1,000 rao。此时 `Balances.TotalIssuance` 已低于 2,100 万，但由于 `mint_tao` 取 `max(SubtensorModule.TotalIssuance, Balances.TotalIssuance)` 与上限相减，调用 `mint_tao(1)` 返回的铸币额度仍严格为 0。

</details>

## 回收与销毁对减半日期的影响

有些 TAO 会从发行计数里扣掉，等于把减半时钟往回拨，这类移除方式称为回收（recycled）。dTAO 之前的注册费采用回收记账；2025-02-13 起子网 UID 的注册费换入子网兑换池（换得的 alpha 才回收或销毁），不再减少 TAO 发行量；根网注册费按全局 `RemovalMode` 处理，现为 Burn。销毁（burned）的 TAO 仍留在减半计数里，只是彻底退出流通余额。

v508 起，几种销毁来源共用一个开关 `RemovalMode`，默认是 Burn。余额模块记录的总量会下降，子网模块用来算减半的 `TotalIssuance` 不变，所以池税和利息的销毁不会推迟减半。[^v508]

假设还差 2 TAO 到下次减半，期间没有其他变动，每块足额发 0.5 TAO。原本再发 4 块就到门槛。若此刻回收 1 TAO，差额变成 3，要发 6 块；若改为销毁 1 TAO，仍只要 4 块。两种方式都让余额减少，只有回收把减半日期往后推。[^remove]

按 2026 年 9 月到 10 月的净发行速度推算，第二次减半落在 2030 年 1 月初；按每块足额 0.5 推算则是 2029 年 12 月初。[^grey]

### 移除规模与记账模式试算

每日 TAO 移除量（如 400 至 1,800 TAO/天）在现行销毁（Burn）与早期回收（Recycle）两种记账模式下，对第二次、第三次减半预计触发日期产生不同影响：销毁模式不扣减减半计数，回收模式则按日移除量相应拉长各档位持续时间。

<IssuanceLab />

## alpha 的发行

各子网 alpha 沿用同一条供应减半曲线，但按子网独立累计发行量：每个子网总上限均为 `2,100 万` 枚；已满足排放启动条件的子网在累计发行达 `1,050 万` 枚之前，每块面向参与者新铸 `1` 枚 alpha，并至多另铸 `1` 枚用于兑换池双边配池。据 FalconX 2026 年 5 月测算，最早注册的一批子网预计最快于 2027 年触及首次 alpha 减半门槛。[^falconx]

### TAO 减半与子网 alpha 减半的分账规则

假设两个子网平分本块的 0.5 TAO。甲的 alpha 尚未减半，乙的 alpha 已经减半一次。甲乙各有 0.25 TAO 预算，但给参与者拆分的毛额分别为 1 和 0.5 枚各自的 alpha。配池另算，上限是本子网当块的 alpha 曲线值乘根比例。[^alpha]

TAO 减半不会直接把这笔参与者毛额除以二。若减半前后都触及配池上限，连配池 alpha 也可能不变，减少的是协议买入。见[同一笔 TAO 预算的两种用途](alpha-pool.md#每块的注资)。

### 回收会改变下次计算的基数

算 alpha 的减半档位，链调用 `get_alpha_issuance(netuid)`，把三项相加：池内定价储备 `SubnetAlphaIn`、池外流通总量 `SubnetAlphaOut`，以及因权重触底暂存在水库里的 `BalancerAlphaReservoir`。假如一个子网本块给参与者铸 1 枚，另铸 0.25 枚配池，拆分时销毁 0.10、回收 0.05，忽略其他变动，发行计数净增 `1 + 0.25 − 0.05 = 1.20`。销毁的 0.10 仍在 `SubnetAlphaOut` 计数里。

多余的 TAO 用于协议买入（`chain buy`）时，只是把池里的 `SubnetAlphaIn` 换出来记入协议持仓 `SubnetProtocolAlpha`（归在 `SubnetAlphaOut` 名下）。`SubnetAlphaIn` 减少多少，`SubnetAlphaOut` 就增加多少，两者之和不变，因此协议买入不会加快该子网的 alpha 减半。[^count]

<details>
<summary>算例：协议买入占比高低对子网 alpha 减半进度的影响</summary>

设甲、乙两个同日启动的子网每块分到的 TAO 相同、alpha 现价相同且内部回收率均为 `0`，但甲因配池上限较低，大部分 TAO 转为协议买入；乙的配池上限更高，全部 TAO 均按现价配对新铸 alpha 入池。此时两网每块面向参与者新铸的 `alpha_out` 同为 `1` 枚，而乙每块按 `TAO / 现价` 足额新铸了更多配池 `alpha_in`。甲超出上限的部分走协议买入，只从池内买出既有储备记入 `SubnetProtocolAlpha`，不新铸任何 alpha，因此乙的 `SubnetAlphaIn + SubnetAlphaOut` 会更早达到 1,050 万枚首次减半门槛（若两网 TAO 预算或现价不同，则须直接比较每块实际新铸的 `alpha_in` 绝对量）。

</details>

### 两道减半线恰好接近时

把全网 TAO 发行计数和某子网的 alpha 发行计数分开。设子网始终分到全网 TAO 的 6%，现价为 0.1 TAO，根比例近似固定在 25%，忽略回收、池税与定点取整；四种减半组合构成各自独立的单块情景：[^twolines]

| 所处档位 | 全网每块 TAO | 子网 TAO | 参与者 alpha | 配池 alpha | 协议买入预算 TAO | alpha 计数净增 |
|---|---:|---:|---:|---:|---:|---:|
| 两者都未首次减半 | 1 | 0.06 | 1 | 0.25 | 0.035 | 1.25 |
| 只有 TAO 已减半 | 0.5 | 0.03 | 1 | 0.25 | 0.005 | 1.25 |
| 只有该网 alpha 已减半 | 1 | 0.06 | 0.5 | 0.125 | 0.0475 | 0.625 |
| 两者均已减半 | 0.5 | 0.03 | 0.5 | 0.125 | 0.0175 | 0.625 |

对比第二行与第四行：子网 alpha 减半后，参与者单块新币由 `1` 枚降至 `0.5` 枚，协议买入预算反而从 `0.005 TAO` 升至 `0.0175 TAO`。这是因为配池 alpha 上限随参与者产出同步减半（由 `0.25` 降至 `0.125` 枚），原本用于配池的 `0.125 × 0.1 = 0.0125 TAO` 转为协议买入；若边际池价足够高、子网 TAO 预算未触及新配池上限，协议买入仍可为 `0`。

再设该网本块开始时的 alpha 发行计数离减半还差 0.8 枚，TAO 已减半。先按第二行计算，本块净增 1.25，跨线 0.45 枚。下一块才按新档计算，不能把刚过去的一块拆成前后两个档。实际复盘时要用下一块自己的价格、份额与根比例。

[^twolines]: 源码：[v602 先读取各子网发行计数，再求曲线值和两笔预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L331-L372)、[发行档位](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_emission.rs#L21-L80)。

## 最小单位与发行账本查询

1 TAO = 10⁹ rao；普通 Substrate 账户余额低于 500 rao（存在性押金）时会被清理回收。使用 Python SDK 对账两本 TAO 发行计数以及指定子网距首次 alpha 减半的剩余额度：

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
ti_sub = sub.substrate.query("SubtensorModule", "TotalIssuance").value
ti_bal = sub.substrate.query("Balances", "TotalIssuance").value
burned = sub.substrate.query("SubtensorModule", "TotalTaoBurned").value

netuid = 1
alpha_issuance = (
    sub.substrate.query("SubtensorModule", "SubnetAlphaIn", [netuid]).value
    + sub.substrate.query("SubtensorModule", "SubnetAlphaOut", [netuid]).value
    + sub.substrate.query("Swap", "BalancerAlphaReservoir", [netuid]).value
)
print(f"TAO Subtensor TI={ti_sub/1e9:,.2f}, Balances TI={ti_bal/1e9:,.2f}, Burned={burned/1e9:,.2f}")
print(f"SN{netuid} alpha issuance={alpha_issuance/1e9:,.2f}, to 1st halving={(10_500_000 - alpha_issuance/1e9):,.2f}")
```

## 来源

- 官方：[Emissions 概念文档](https://www.bittensor.com/docs/concepts/emissions)、[V508 发布页](https://www.bittensor.com/releases/v508-upgrade)
- 源码：[`v602` `block_emission.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/block_emission.rs)、[`v602` `tao.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/tao.rs)、[`v602` `alpha.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/alpha.rs)
- 三方：[Grey Area Labs: The Bittensor Halving](https://greyarealabs.co/2026/03/23/bittensor-halving-tokenomics)（2026-03-23）、[FalconX Research](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)（2026-05-13）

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
