<script setup lang="ts">
import Plot from "../.vitepress/theme/Plot.vue";
</script>

# 信用流量与成熟度

> **状态**：v602 主网已启用资金成熟度折扣，未启用资金流排名对发放的调整；v603（2026-12-27 发布）修正了空头回补与循环 Gamma 记账  
> **核对**：v602 源码与主网区块 9,805,628（2026-12-26），并附 v603（PR #3566）规则变更
> **相关**：[子网份额](subnet-share.md)、[早期 TaoFlow](../history/taoflow.md)、[做空与借贷](lending.md)、[Gamma](gamma.md)

**信用流量**（`R`）与**未成熟资金余额**（`U`）是 subtensor 自 `v509` 起按子网汇总维护的双时钟资金账本；计算[子网份额](subnet-share.md)时，新进买盘与建网锁定金均按约 13.9 天等效半衰期拆封，按未成熟部分占池内 TAO 的比例折减慢线价格。单笔 100 TAO 普通买入在成交当块的净流入与未成熟余额同增 100 TAO，相减所得信用流量 `R` 初始为零，随后随未成熟余额更快拆封而在约第 33 天升至峰值，再按 60 天时间常数缓慢衰减。

## 衰减与成熟双时钟

早期的 [TaoFlow](../history/taoflow.md) 在买入当块就增加净流入分，套利者可赶在结算前买入、拿到排放后再卖出。v509 将流入记账与信用生效拆开：成交当块即记录流入，资金须随时间逐渐成熟才计入信用流量。

净流入 `N` 与未成熟余额 `U` 从同一笔 100 TAO 起步，各自按不同时间常数衰减：`N` 的衰减时间常数为 60 天（`FlowDecayRate = 432,000` 块，约 41.6 天减半）；`U` 除承受上述 60 天衰减外，还按 30 天成熟时间常数（`FlowMaturityRate = 216,000` 块）逐步拆封，两项叠加后的等效时间常数为 `1 ÷ (1/60 + 1/30) = 20` 天（半衰期约 13.86 天）。

单看这笔普通买入，信用流量为两者之差 `R = N − U`。成交当块两项相等，`R = 0`；随后 `U` 下降更快，差值逐渐拉大，到第 `30 × ln(3) ≈ 32.96` 天达到峰值约 38.49 TAO，此后两项一同趋近于零。

两本账均按子网汇总，链不为单个钱包分别记账（源码注明 `No per-account flow storage`）。若甲昨天买进 100 TAO、乙今天卖出 30 TAO，乙的卖单会按后进先出规则（`retire_lifo`）直接冲减同一子网尚未成熟的 `U`，并同步改变[子网份额](subnet-share.md)计算时的价格折扣。

## 四类子网级子账

| 符号 | 记录内容 | 用途 |
|---|---|---|
| N | 带正负号、随时间衰减的净流入 | 信用流量的起算基数 |
| U | 普通买入中仍在等待成熟的部分（`U.withheld`） | 同时用于价格成熟度折扣与信用流量扣减 |
| F | 建网时投入、尚未成熟的锁定金（`SubnetInitialFunding`） | 仅用于价格成熟度折扣 |
| H | 空头回补中待成熟的部分（`U.covers`） | v602 从信用流量中扣减；v603 起仅用于空头未平仓量上限 |

计算慢线价格成熟度折扣的分子取 `U + F`，除以池中 TAO 后在 1 处封顶（主网折扣强度 `FlowPriceMaturityLambda = 1`）。v602 计算信用流量的公式为 `R = N − U − H`，结果可为负值；即使未开启资金流排名门槛，链每块仍持续更新这套账本。[^records] 若误把查询接口在 v602 下返回的待成熟合计 `U + H` 代入价格折扣公式，既会漏计建网锁定金 `F`，又会把空头回补 `H` 混入价格折扣。

## 单笔买入的衰减与成熟曲线

假设普通买入实际进池 100 TAO，之前各项为零，没有额外奖励。以每天 7,200 块近似，两个时间常数分别是 432,000 块（60 天）和 216,000 块（30 天）。天数 t 从买入开始。[^clocks]

```text
净流入余额 N = 100 × exp(−t / 60)
未成熟余额 U = 100 × exp(−t / 60) × exp(−t / 30)
信用流量 R   = N − U
```

| 经过时间 | N | U | R |
|---|---:|---:|---:|
| 刚买入 | 100.00 | 100.00 | 0.00 |
| 14 天 | 79.19 | 49.66 | 29.53 |
| 30 天 | 60.65 | 22.31 | 38.34 |
| 60 天 | 36.79 | 4.98 | 31.81 |
| 120 天 | 13.53 | 0.25 | 13.29 |

<figure class="diagram">
  <strong>单笔 100 TAO 买入后的 N、U、R 曲线</strong>
  <Plot :to="120" :step="1" :start="33" :top="100"
    :solids="[{ f: (d) => 100 * Math.exp(-d / 60), tone: 'rest' }, { f: (d) => 100 * (Math.exp(-d / 60) - Math.exp(-d / 20)), tone: 'paid' }]"
    :x="[[0, '买入'], [30, '30 天'], [60, '60 天'], [90, '90 天'], [120, '120 天']]"
    :y="[[50, '50'], [100, '100']]"
    :say="(d) => { const [n, u] = [60, 20].map((s) => 100 * Math.exp(-d / s)); return `第 ${d} 天，信用流量 ${(n - u).toFixed(2)}（N ${n.toFixed(2)} − U ${u.toFixed(2)}）`; }"
  />
  <figcaption>总高为净流入 N，蓝色部分为信用流量 R，上方露出的灰色部分为未成熟余额 U（单位 TAO，R 在第 33 天附近见顶）。</figcaption>
</figure>

前一个月 U 比 N 降得快，差值变大；对 `R(t) = 100 × (exp(−t/60) − exp(−t/20))` 求导可知，精确峰值落在 `t = 30 × ln(3) ≈ 32.96` 天，此时 `N ≈ 57.74`、`U ≈ 19.25`、峰值 `R ≈ 38.49` TAO。后来 U 已经很小，N 仍在衰减，差值就开始回落。常说的“约 14 天减半”指 U；第 14 天的 R 约为 29.53，尚未达到 50 TAO 信用。

链内实际使用 `Q8.56` 整数定点指数衰减（复用信念锁的 `ConvictionModel::exp_decay`），并把累计经过的时间常数存成带检查点的时钟（`FlowDecayCheckpoint` 与 `FlowMaturityCheckpoint`）。这样即使将来治理修改了衰减速率参数，已有余额也不会在调参区块发生阶跃突变。[^clocks]

## 第 30 天不同操作的记账对比

从第 30 天状态（`N = 60.65`、`U = 22.31`、`R = 38.34`）分别出发，每次仅变更一项操作并忽略当块额外衰减与最小单位取整（主网该区块的销毁、锁定额外奖励均为零）：

| 操作 | N 的变化 | U 的变化 | 新的 R |
|---|---|---|---:|
| 普通卖出收到 30 TAO | 减 30 | 最多冲掉剩下的 22.31 | 30.65 |
| 主动销毁可模拟卖出 30 TAO 的 alpha | 无真实卖出，N 不扣 | 同样冲掉 22.31 | 60.65 |
| 又普通买入 30 TAO | 加 30 | 加 30 | 38.34 |
| 在该子网用 TAO 购买 Gamma，实际买入额 30 TAO | 加 30 | 不增加 | 68.34 |

普通交易按实际成交记录，同一子网合并记账，不逐个追踪买家。主动销毁或回收用模拟卖出估值。拆分向量里直接烧掉奖励、扣下子网主关联 UID 的奖励均走内部结算路径，不套用主动销毁分支。[^transactions]

<details>
<summary>算例：同区块买入 50 TAO 后卖回 25 TAO 的后进先出冲销</summary>

设某子网此前各项流量记录均为 `0`，某账户在同一区块内先以 `50 TAO` 普通买入该子网 alpha，紧接着卖出一半收回 `25 TAO`（忽略滑点与手续费）。买入时 `N` 与 `U` 同增 `50`；同块卖出收回 `25 TAO` 时，`N` 扣减 `25` 变为 `25`，同时按后进先出冲销 `min(50, 25) = 25` 的未成熟余额 `U` 使其同步降至 `25`。交易结束当块 `R = N − U = 25 − 25 = 0`，快进快出无法在当块制造正信用流量，留存池内的 `25 TAO` 仍须按正常时钟成熟。

</details>

注册费中划入注册押金的部分按普通买入处理，其余实际买入额直接计入。借出 TAO 时扣减 `N`，不像普通卖出那样同时冲减 `U`。空头回补能计入 `N` 的金额按开仓所得衰减后的比例封顶（`FlowCoverCapBps`，区块 9,805,628 主网为 10,000 即 100%）：在 v602 中该回补额同时写入 `N` 与待成熟回补项 `H`（`U.covers`），而在 v603 中不再从 `R` 扣减 `H`。以上规则均不倒溯适用于 [2025 年的早期流量分配](../history/taoflow.md)。[^other]

<details>
<summary>协议单元测试验证的三条防刷边界</summary>

v602 的 [`tests/credited_flow.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/credited_flow.rs#L26-L200) 针对常见刷流手法做了逐项断言：

1. `mixed_ages_partial_exit_and_round_trip`：先买入 1,000 rao，隔一个月再买入 1,000 rao，此时 `U` 合并为 `1,000 × (1 + e⁻¹·⁵)`；接着卖出 900 rao 按后进先出冲掉 900 的 `U`。随后在同一区块内连续执行 `flow_buy(1000)` 与 `flow_sell(1000)`，三元组 `(N, U, R)` 与往返交易前逐位相等。
2. `dump_then_rebuy_and_lock_cannot_beat_holding`：对比两条时间线，持续持有组买入 1 TAO 后不再操作，重买加锁组持有满一个月后卖出、立刻买回并加上信念锁（主网 `FlowLockBonusBps = 0`）。从操作当块直到 30 个月后的所有采样点，重买加锁组的信用流量 `R` 始终不高于持续持有组，操作当块更是严格更低，因为重买把已成熟的老仓位重新变成了未成熟的 `U`。
3. `gamma_burn_and_short_proceeds_are_immediate`：用 TAO 铸造并销毁 alpha 购买 Gamma 时，实付 TAO 直接记入 `FlowNet`，未成熟余额 `U` 保持 0；随后做空卖出立即从 `FlowNet` 扣减所得，平仓回补时记入 `FlowNet` 的金额不超过 `min(实付回补额, 开仓卖出所得)`。

</details>

### 空头开仓与回补的流量算例（v602 口径）

单独追踪一次空头交易在 v602 下的账本变化（v603 的简化修正见 [v603 的三项修正](#v603-的三项修正)）。金额单位为 TAO，假设两个时钟保持上述速率，回补上限为衰减后开仓所得的 100%，无其他交易，起点 `N = 500，U = 100，H = 0`。仓位本身的盈亏结算另见[借贷平仓与清算](lending-settlement.md)。[^coverclock]

| 时点 | N | U | H | R = N − U − H |
|---|---:|---:|---:|---:|
| 开仓前 | 500 | 100 | 0 | 400 |
| 开空卖得 200 | 300 | 100 | 0 | 200 |
| 60 天后，回补前 | 110.36 | 4.98 | 0 | 105.39 |
| 同块花 150 回补 | 183.94 | 4.98 | 73.58 | 105.39 |
| 又过 30 天 | 111.57 | 1.11 | 16.42 | 94.04 |

第一步只从 N 扣 200。若换成普通卖出，同样拿走 200，U 还会被冲到零，那时 R 会是 300。区分这两类流出，才能解释池中 TAO 变化相同而 R 不同。

到第 60 天，原开仓所得仅剩 `200 × exp(−1) ≈ 73.58` 的记账额度：回补实付 150 TAO 时只取两者较小值，同时加到 N 和 H（两项在当块相互抵消；若回补仅付 40 TAO，则各加 40），且回补额不进入价格折扣所用的普通 U。

最后一行从回补后重新起算，N 乘 `exp(−0.5)`，U 和 H 都乘 `exp(−1.5)`：单看回补贡献，已从零升至约 `73.58 × (0.60653 − 0.22313) = 28.21`，但因其他存量流入同步衰减，该子网的 R 仍小幅回落（各列先按未舍入原值计算）。

[^coverclock]: 源码：[v602 普通卖出与借贷流出](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L248-L274)、[回补上限与两处写入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L323-L341)、[两种待成熟量的更新](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L93-L102)。

## v603 的三项修正

2026-12-27 发布的 `v603`（PR #3566，修复 Issue #3564）对信用流量与有效价格公式做了三处调整：[^v603]

第一项变更将空头平仓与违约强制结算改为**立即恢复信用流量**。在 v602 中，空头算例第 4 行回补 150 TAO 时虽然给 `N` 加了 73.58，却同时写入 `H`（`U.covers`）并在计算 `R` 时扣掉，导致已完结的空头往返在随后数周内仍被算作净流出。v603 起，平仓或违约回补金额（严格钳制在剩余开仓借记额的 100% 以内，不受高于 10,000 的 `FlowCoverCapBps` 放大）直接贷记回 `FlowNet` 并即刻恢复 `R = N − U`；`U.covers` 仅保留用于核算空头未平仓量上限，不再计入对外查询的未成熟流量 `U`。

第二项变更封堵了**跨子网循环购买 Gamma 刷流量**的路径。设子网 A 与 B 各有 100 TAO 未成熟流入 `U.withheld`，若双方互相把排放花在对方的 Gamma 上，目标网通过 `flow_gamma` 立即增加 `R`；此前来源网卖出 alpha 时未对称扣减 `R`，双方可凭空净增信用流量。v603 将来源网排放资助的 Gamma 卖出统一改走 `flow_borrow_out` 借记 `FlowNet`，直接降低来源网的 `R` 而不冲销 `U.withheld`，使互刷等额排放 Gamma 的净信用流量增量归零（扣除兑换费后略微为负）。

第三项变更新增由根权限控制的池深爬坡超参数 `FlowPriceLiquidityK`（单位 rao，默认 `0` 即休眠关闭）。当 `K > 0` 且成熟度折扣强度 `λ = 1` 时，子网份额第一阶段的有效价格乘上池深因子：

```text
有效价格 p_eff = 慢线价格 × (SubnetTAO − min(U + F, SubnetTAO)) / (SubnetTAO + K)
```

闪电买入会同时等量增加 `SubnetTAO` 与未成熟的 `U`，无法放大分子，因而保留了抗闪电买入操纵的性质。

## 历史区块解码与链上查询

v509 迁移从零建立流量净额；存量子网的建网锁定金则按注册块至迁移块的间隔先衰减一次，再写入存储。使用该存储向前递推时必须从记录自带的检查点时钟起算，若从子网注册日重新衰减会造成重复打折。[^migration]

直接读取原始运行时接口或存储项时须注意定点数缩放：`EmissionGateInfo` 的价格、通过系数和最终份额均需除以 `2⁶⁴`，`flow_rank` 直接取整数（`0` 表示未参排）；信用流量接口中 `N` 为带符号整数 rao，待成熟量需除以 `2⁶⁴`，`R` 保留符号并除以 `2³²`。例如主网区块 9,805,628 的 SN51，`SubnetInitialFunding` 为空，`FlowUnmatured.withheld` 原始位除以 `2⁶⁴` 约为 17,846.87 TAO（推进到当块时钟前），相对池内 193,180.74 TAO 的 `SubnetTAO` 占比不足一成，当块成熟度价格折扣不到 10%。若所用 SDK 版本已完成定点换算，切勿二次相除。[^wire]

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
netuid = 51
tao_in = sub.substrate.query("SubtensorModule", "SubnetTAO", [netuid]).value / 1e9
unmatured = sub.substrate.query("SubtensorModule", "FlowUnmatured", [netuid]).value
withheld = (unmatured["withheld"] / (2**64)) / 1e9 if unmatured else 0.0
print(f"SN{netuid} SubnetTAO={tao_in:.2f} TAO, raw withheld={withheld:.2f} TAO")
```

## 来源

- 官方：[Credited flow 设计文档](https://www.bittensor.com/docs/design/credited-flow)、[V509 发布页](https://www.bittensor.com/releases/v509-upgrade)、[V603 发布页](https://www.bittensor.com/releases/v603-upgrade)
- 源码：[`v602` `credited_flow.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs)、[`v602` `flow_info.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/rpc_info/flow_info.rs)、[`v603` PR #3566](https://github.com/RaoFoundation/subtensor/pull/3566)

[^records]: 源码：[v602 `credited_flow_at`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L186-L230)、[价格折扣分子](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L502-L516)、[回补上限与单独计数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L323-L340)。官方：[信用流量设计](https://www.bittensor.com/docs/design/credited-flow)。
[^clocks]: 链上：`FlowDecayRate`、`FlowMaturityRate`、`FlowLockBonusBps`、`FlowBurnBonusBps`，区块 9,805,628。源码：[衰减](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L11-L58)、[普通买入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L343-L354)、[卖出冲销](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L251-L265)。
[^transactions]: 源码：[v602 实付买入额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L1595-L1603)、[卖出所得](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L1435-L1444)、[v602 主动回收](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/recycle_alpha.rs#L59-L64)、[主动销毁](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/recycle_alpha.rs#L123-L127)、[`flow_burn`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L356-L375)、[向量处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L428-L432)、[矿工扣款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L785-L806)。
[^other]: 源码：[v602 Gamma 实际买入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L222-L233)、[注册抵押分流](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L337-L378)、[借款和直接计入的流量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L266-L297)、[回补上限与单独计数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L323-L340)。
[^migration]: 源码：[初始化和旧锁定金的折算](https://github.com/RaoFoundation/subtensor/blob/v509/pallets/subtensor/src/coinbase/credited_flow.rs#L125-L166)。官方：[v509](https://www.bittensor.com/releases/v509-upgrade)。
[^wire]: 源码：[v602 `EmissionGateInfo` 编码](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/rpc_info/flow_info.rs#L6-L20)、[两张只读表](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/rpc_info/flow_info.rs#L44-L84)、[`credited_flow_at` 类型及合计范围](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L214-L230)。
[^v603]: 官方与源码：[v603 GitHub Release（2026-12-27）](https://github.com/RaoFoundation/subtensor/releases/tag/v603)、[PR #3566（credited-flow fixes, circular gamma, pool-depth ramp）](https://github.com/RaoFoundation/subtensor/pull/3566)、[V603 发布页](https://www.bittensor.com/releases/v603-upgrade)。
