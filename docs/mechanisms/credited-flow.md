# 一笔买入怎样变成信用流量

> **状态**：v602 主网已启用资金成熟度折扣，未启用资金流排名对发放的调整
> **核对**：主网区块 9,805,628（2026-12-26）
> **相关**：[子网份额](subnet-share.md)、[早期 TaoFlow](../history/taoflow.md)、[做空与借贷](lending.md)、[Gamma](gamma.md)

一笔 100 TAO 的买单成交后，兑换池马上多了 100 TAO，新增的信用流量却是零。即使此后没有任何交易，这笔买入的信用也会先升后降。

## 为什么第 33 天左右达到峰值 {#直观理解待解锁信封与会褪色的收据}

早期的 [TaoFlow](../history/taoflow.md) 在买入当块就增加净流入分。有人可以赶在结算前买入，等拿到排放再卖出。v509 把这两个时间点分开了。链从成交时就开始记录流入，但要等资金逐渐成熟，才把它计入信用流量。

- **净流入 `N`** 从 100 TAO 开始衰减。时间常数为 60 天（`FlowDecayRate = 432,000` 块），约 41.6 天后还剩一半。
- **未成熟部分 `U`** 也从 100 TAO 开始。除了上述衰减，资金还在成熟，成熟时间常数是 30 天（`FlowMaturityRate = 216,000` 块）。两者叠加后，`U` 的时间常数为 `1 ÷ (1/60 + 1/30) = 20` 天，半衰期约 13.86 天。

只看这笔普通买入，信用流量是两者之差 `R = N − U`。起初两项相等，`R = 0`。随后 `U` 减得更快，差距逐渐拉大。到第 `30 × ln(3) ≈ 32.96` 天，差距最大，约为 38.49 TAO。再往后，两项都逐渐趋近于零。

**这两项按子网合计。** 链不为每个钱包单独记账（源码注明 `No per-account flow storage`）。如果甲昨天买进 100 TAO，乙今天卖出 30 TAO，乙的卖单会按后进先出规则（`retire_lifo`）冲减同一子网尚未成熟的 `U`。这还会影响[子网份额](subnet-share.md)计算时的价格折扣。

## 四本子账各管什么

| 符号 | 记录什么 | 用在哪里 |
|---|---|---|
| N | 带正负号、随时间衰减的净流入 | 信用流量的起点 |
| U | 普通买入中还在等待成熟的部分 | 价格折扣和信用流量都会用到 |
| F | 开网时投入、尚未成熟的锁定金 | 只用于价格折扣 |
| H | 空头回补中暂不计入的部分 | 计算信用流量时单独扣掉 |

- **给价格打折**时，分子取 `U + F`，再除以池中 TAO，最多取 1。主网折扣强度为 1。
- **计算信用流量**时，`R = N − U − H`。这个数可能是负的。v602 里，即使不开资金流门槛，链也继续记这笔账。[^records]

如果把查询返回的待成熟合计 `U + H` 塞进第一条公式，就会漏掉开网资金，又把空头回补算进去。

## 只买一次，不再交易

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

<figure class="diagram curves">
  <strong>两条线都在降，信用流量为什么先升后降？</strong>
  <svg viewBox="-34 -4 354 145" aria-hidden="true">
    <path d="M0 10H300M0 60H300M0 110H300" stroke="var(--line)" fill="none"/>
    <g fill="currentColor" font-size="13">
      <text x="-31" y="14">100</text><text x="-23" y="64">50</text><text x="-16" y="114">0</text>
      <text y="130">0</text><text x="150" y="130" text-anchor="middle">60</text><text x="300" y="130" text-anchor="end">120</text>
    </g>
    <polygon points="0,10.00 10,16.45 20,22.48 30,28.13 40,33.41 50,38.35 60,42.97 70,47.29 80,51.34 90,55.12 100,58.66 110,61.97 120,65.07 130,67.96 140,70.68 150,73.21 160,75.58 170,77.80 180,79.88 190,81.82 200,83.64 210,85.34 220,86.93 230,88.42 240,89.81 250,91.11 260,92.33 270,93.47 280,94.54 290,95.53 300,96.47 300,109.75 290,109.70 280,109.63 270,109.55 260,109.45 250,109.33 240,109.18 230,108.99 220,108.77 210,108.50 200,108.17 190,107.76 180,107.27 170,106.66 160,105.92 150,105.02 140,103.92 130,102.57 120,100.93 110,98.92 100,96.47 90,93.47 80,89.81 70,85.34 60,79.88 50,73.21 40,65.07 30,55.12 20,42.97 10,28.13 0,10.00" fill="var(--blue)" opacity=".11"/>
    <polyline points="0,10.00 10,16.45 20,22.48 30,28.13 40,33.41 50,38.35 60,42.97 70,47.29 80,51.34 90,55.12 100,58.66 110,61.97 120,65.07 130,67.96 140,70.68 150,73.21 160,75.58 170,77.80 180,79.88 190,81.82 200,83.64 210,85.34 220,86.93 230,88.42 240,89.81 250,91.11 260,92.33 270,93.47 280,94.54 290,95.53 300,96.47" fill="none" stroke="var(--blue)" stroke-width="2.5"/>
    <polyline points="0,10.00 10,28.13 20,42.97 30,55.12 40,65.07 50,73.21 60,79.88 70,85.34 80,89.81 90,93.47 100,96.47 110,98.92 120,100.93 130,102.57 140,103.92 150,105.02 160,105.92 170,106.66 180,107.27 190,107.76 200,108.17 210,108.50 220,108.77 230,108.99 240,109.18 250,109.33 260,109.45 270,109.55 280,109.63 290,109.70 300,109.75" fill="none" stroke="var(--teal)" stroke-dasharray="4 2" stroke-width="2.5"/>
    <path d="M82.4 52.26V90.75" stroke="var(--ink)" stroke-width="2"/>
    <text x="93" y="78" font-size="13" fill="currentColor">差 38.49</text>
  </svg>
  <div class="legend"><span>实线 · 净流入 N</span><span>虚线 · 未成熟 U</span></div>
  <figcaption>横轴是买入后的天数，纵轴以 TAO 计。两线之间的竖直距离就是信用流量。约第 33 天，差距最大，随后又缩小。</figcaption>
</figure>

前一个月 U 比 N 降得快，差值变大；对 `R(t) = 100 × (exp(−t/60) − exp(−t/20))` 求导可知，精确峰值落在 `t = 30 × ln(3) ≈ 32.96` 天，此时 `N ≈ 57.74`、`U ≈ 19.25`、峰值 `R ≈ 38.49` TAO。后来 U 已经很小，N 仍在衰减，差值就开始回落。常说的“约 14 天减半”指 U；第 14 天的 R 约为 29.53，并没有得到 50 TAO 的信用。

链内实际使用 `Q8.56` 整数定点指数衰减（复用信念锁的 `ConvictionModel::exp_decay`），并把累计经过的时间常数存成带检查点的时钟（`FlowDecayCheckpoint` 与 `FlowMaturityCheckpoint`）。这样即使将来治理修改了衰减速率参数，已有余额也不会在改参数那一块发生跳变。[^clocks]

## 第 30 天发生不同操作

从表中第 30 天的状态分别出发，每次只改一个条件，忽略该块的额外衰减和最小单位取整。主网该区块的销毁、锁定额外奖励都为零。

| 操作 | N 的变化 | U 的变化 | 新的 R |
|---|---|---|---:|
| 普通卖出收到 30 TAO | 减 30 | 最多冲掉剩下的 22.31 | 30.65 |
| 主动销毁可模拟卖出 30 TAO 的 alpha | 无真实卖出，N 不扣 | 同样冲掉 22.31 | 60.65 |
| 又普通买入 30 TAO | 加 30 | 加 30 | 38.34 |
| 在该子网用 TAO 购买 Gamma，实际买入额 30 TAO | 加 30 | 不增加 | 68.34 |

普通交易按实际成交记录，同一子网合并记账，不会逐个追踪买家。主动销毁或回收用模拟卖出估值。向量里直接烧掉奖励、扣下子网主关联 UID 的奖励，走的都是内部处理流程，不能套用第二行。[^transactions]

注册费中进入押金的部分按普通买入处理；其余实际买入额可以直接计入。借出 TAO 时扣减 N，不像普通卖出那样同时冲掉 U。空头回补能计入的金额按开仓所得衰减后的比例封顶（`FlowCoverCapBps`，区块 9,805,628 主网为 `10,000` 即 `100%`），同时写入 `N` 和单独的待成熟回补项 `H`（`U.covers`）。以上为 v602 的处理，不能倒用到 [2025 年的流量分配](../history/taoflow.md)。[^other]

<details>
<summary>协议单元测试验证的三条防刷边界</summary>

v602 的 [`tests/credited_flow.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/credited_flow.rs#L26-L200) 针对常见刷流手法做了逐项断言：

1. **同块快进快出完全归零**（`mixed_ages_partial_exit_and_round_trip`）：先买入 `1,000 rao`，隔一个月再买入 `1,000 rao`，此时 `U` 合并为 `1,000 × (1 + e⁻¹·⁵)`；接着卖出 `900 rao` 按后进先出冲掉 `900` 的 `U`。随后在同一区块内连续执行 `flow_buy(1000)` 与 `flow_sell(1000)`，三元组 `(N, U, R)` 与往返交易前逐位相等。
2. **卖掉老仓位再买回加信念锁不如一直持有**（`dump_then_rebuy_and_lock_cannot_beat_holding`）：测试对比两条时间线，一条买入 1 TAO 后一直持有，另一条持有满一个月后卖出、立刻买回并加上信念锁（主网 `FlowLockBonusBps = 0`）。从操作当块直到 30 个月后的所有采样点，折腾重买组的信用流量 `R` 始终不高于老实持有组，操作当块更是严格更低（因为重买把已成熟的老仓位重新变成了未成熟的 `U`）。
3. **铸造 Gamma 即刻生效，空头回补受开仓额封顶**（`gamma_burn_and_short_proceeds_are_immediate`）：用 TAO 铸造并销毁 alpha 购买 Gamma 时，实付 TAO 直接记入 `FlowNet`，未成熟质量 `U` 保持 `0`；随后做空卖出立即从 `FlowNet` 扣减所得，平仓回补时记入 `FlowNet` 的金额不超过 `min(实付回补额, 开仓卖出所得)`，且同步计入待成熟的 `U.covers`。

</details>

### 从开空跟到回补后一个月

单独追踪一次空头交易。金额用 TAO，假设流量账已启用，两个时钟保持上面的速度，回补上限为衰减后开仓所得的 100%，无其他交易。起点 `N = 500，U = 100，H = 0`。下面计算的是信用流量，仓位本身的盈亏另见[平仓](lending-settlement.md)。[^coverclock]

| 时点 | N | U | H | R = N − U − H |
|---|---:|---:|---:|---:|
| 开仓前 | 500 | 100 | 0 | 400 |
| 开空卖得 200 | 300 | 100 | 0 | 200 |
| 60 天后，回补前 | 110.36 | 4.98 | 0 | 105.39 |
| 同块花 150 回补 | 183.94 | 4.98 | 73.58 | 105.39 |
| 又过 30 天 | 111.57 | 1.11 | 16.42 | 94.04 |

第一步只从 N 扣 200。若换成普通卖出，同样拿走 200，U 还会被冲到零，那时 R 会是 300。区分这两类流出，才能解释池中 TAO 变化相同而 R 不同。

第 60 天，原开仓所得只剩 `200 × exp(−1) ≈ 73.58` 的记账额度。实付 150，只取两者较小值，同时加到 N 和 H。两项在当块抵消。若只付 40，就各加 40。回补额不进入价格折扣用的普通 U。

最后一行从回补后重新起算，N 乘 `exp(−0.5)`，U 和 H 都乘 `exp(−1.5)`。单看回补贡献，它已从零升到约 `73.58 × (0.60653 − 0.22313) = 28.21`。整网 R 却下降了，因为其他旧流入也在衰减。表格各列先用未舍入的数计算。

[^coverclock]: 源码：[v602 普通卖出与借贷流出](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L248-L274)、[回补上限与两处写入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L323-L341)、[两种待成熟量的更新](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L93-L102)。

## 读历史区块时

v509 迁移从零建立流量净额。已有子网的开网资金，按从注册到迁移的时间先衰减一次再存入。用这条存储记录向前推时，要从记录附带的时钟起算。再从注册日算一次会重复打折。[^migration]

原始运行时接口中，`EmissionGateInfo` 的价格、通过系数和最终份额是定点数原始位，除以 2⁶⁴；`flow_rank` 直接读整数，0 表示未参排。信用流量接口则把 N 直接记为整数 rao，U 与 H 的合计除以 2⁶⁴，R 保留符号并除以 2³²，才得到以 rao 表示的量。例如主网区块 `9,805,628` 的 SN51，`SubnetInitialFunding` 为空，`FlowUnmatured.withheld` 原始位除以 `2⁶⁴` 约为 `17,846.87` TAO（推进到当块时钟前）；这笔子网级衰减账面值相对池中 `193,180.74` TAO 的 `SubnetTAO` 占比不到一成，说明当块成熟度价格折扣率不到一成。若 SDK 已换算，不要再除一次。[^wire]

## 自测练习

<details>
<summary>练习：某子网此前各项流量记录均为 0。某人在同一区块内先用 50 TAO 普通买入该子网 alpha，紧接着卖出一半收到 25 TAO（忽略滑点与手续费）。交易刚结束时，该子网的 N、U 和信用流量 R 分别是多少？</summary>

`N = 25` TAO，`U = 25` TAO，`R = 0` TAO。逐步复算：买入 50 TAO 时 `N` 加 `50`、`U` 加 `50`；同块卖出收到 25 TAO 时，`N` 减 `25` 变为 `25`，同时后进先出冲掉 `min(50, 25) = 25` 的未成熟余额 `U`，使 `U` 也变为 `25`。两者相减得 `R = 25 − 25 = 0`，当块快进快出既赚不到正信用流量，剩下的 25 TAO 仍需随时间拆封成熟。

</details>

[^records]: 源码：[v602 `credited_flow_at`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L186-L230)、[价格折扣分子](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L502-L516)、[回补上限与单独计数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L323-L340)。官方：[信用流量设计](https://www.bittensor.com/docs/design/credited-flow)。
[^clocks]: 链上：`FlowDecayRate`、`FlowMaturityRate`、`FlowLockBonusBps`、`FlowBurnBonusBps`，区块 9,805,628。源码：[衰减](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L11-L58)、[普通买入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L343-L354)、[卖出冲销](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L251-L265)。
[^transactions]: 源码：[v602 实付买入额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L1595-L1603)、[卖出所得](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L1435-L1444)、[v602 主动回收](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/recycle_alpha.rs#L59-L64)、[主动销毁](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/recycle_alpha.rs#L123-L127)、[`flow_burn`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L356-L375)、[向量处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L428-L432)、[矿工扣款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L785-L806)。
[^other]: 源码：[v602 Gamma 实际买入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L222-L233)、[注册抵押分流](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L337-L378)、[借款和直接计入的流量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L266-L297)、[回补上限与单独计数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L323-L340)。
[^migration]: 源码：[初始化和旧锁定金的折算](https://github.com/RaoFoundation/subtensor/blob/v509/pallets/subtensor/src/coinbase/credited_flow.rs#L125-L166)。官方：[v509](https://www.bittensor.com/releases/v509-upgrade)。
[^wire]: 源码：[v602 `EmissionGateInfo` 编码](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/rpc_info/flow_info.rs#L6-L20)、[两张只读表](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/rpc_info/flow_info.rs#L44-L84)、[`credited_flow_at` 类型及合计范围](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/credited_flow.rs#L214-L230)。
