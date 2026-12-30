<script setup lang="ts">
import FlowShareLab from "../.vitepress/theme/FlowShareLab.vue";
</script>

# TaoFlow

> **状态**：已失效（2025-11-04 至 2026-06-23）<br>
> **核对**：v3.2.10、v3.2.11、v411、v419、v421 及归档区块，2026-12-26<br>
> **相关**：[排放规则变迁](emission-rules.md)、[烧毁惩罚](burn-penalty.md)、[兑换池](../mechanisms/alpha-pool.md)、[信用流量](../mechanisms/credited-flow.md)

TaoFlow 是 Finney 主网在 2025 年 11 月 4 日至 2026 年 6 月 23 日期间（历时约七个半月）运行的子网 TAO 排放分配公式：链上将买入子网 alpha 记为正流入、卖出记为负流出，对单块净流入做约 30 天半衰期的指数移动平均，将低于零下限的子网截断为零后按正值比例切分新发 TAO。

## 第一代慢线定价的价格惯性

2025 年 2 月 13 日至 11 月 4 日（`v2.0.0` 至 `v3.2.9`），链直接按各子网慢线 `SubnetMovingPrice` 占全网慢线总和的比例分配每块 TAO，当时没有价格门槛，也不统计近期资金的净流向。

慢线每块的更新幅度由 `SubnetMovingAlpha` 乘以启动年龄系数 `b / (b + EMAPriceHalvingBlocks)` 决定。一个早期涨到高价的老子网，即使连续数周处于资金净撤出状态，只要慢线还没跌到底，每天依旧按高慢线领走大笔新 TAO；真正吸引当期新买盘的年轻子网反而因慢线基数低而爬升迟缓。协议随后将分配主指标从存量慢线改为增量净流入。

## 公式与链上存储

```text
S_i(t) = (1 − a) × S_i(t − 1) + a × F_i(t)     半衰期约 216,000 块（约 30 天）
L      = max(A, min(0, min_j S_j))              主网配置下限 A = 0
份额_i = max(0, S_i − L)^p / Σ_j max(0, S_j − L)^p
```

| 符号与存储项 | 类型与单位 | 取值来源 | 在流程中的作用 |
|---|---|---|---|
| `F_i(t)`（`SubnetTaoFlow`） | `i64`，有符号整数 `rao` | 当块内所有买入累加正值、卖出累加负值 | 记录单块净流入，当块首次结算 `get_ema_flow` 后即刻清空 |
| `a`（`FlowEmaSmoothingFactor`） | 整数除以 `i64::MAX`，转为 `I64F64` | 默认并保持半衰期约 `216,000` 块（`a ≈ 3.21 × 10⁻⁶`，归档块 8,305,598 复核未改） | 控制新交易进入均值的速度，旧记录每过约 30 天衰减一半 |
| `S_i`（`SubnetEmaTaoFlow`） | `(u64, I64F64)`，附带上次更新块号 | 逐块递推结果 | 防止同一区块内多次读取时重复衰减 |
| `A`（`TaoFlowCutoff`） | `I64F64` | 主网运行期间设为 `0` | 人工截断下限；`A = 0` 时所有非正均值都会截成 `0` |
| `p`（`FlowNormExponent`） | `U64F64` | 主网设为 `1` | 份额集中度指数；代码先在 `I32F32` 范围内预缩放防溢出，再求 `ln` 与 `exp` |

已有旧值时，同一个块只更新一次 `S_i`，更新后清掉当块累计的 `SubnetTaoFlow`。[^init]

### v3.2.10 与 v3.2.11 初值量级的十亿倍差异

v3.2.10-334 用现价和慢线中较小的一个作为初值。v3.2.11-338 先清除旧均值，把同一初值再乘 10⁹。若较低价为 0.02，v3.2.10 从 0.02 起算，v3.2.11 从 20,000,000 起算，和以 rao 记录的交易同量级。初值的影响要经过数个半衰期才会变小。

[v3.2.11 发布记录](https://github.com/RaoFoundation/subtensor/releases/tag/v3.2.11-338) 列出了临时退回价格、重置和重新启用流量的改动。两个标签最终的分配入口都调用流量算法。不能只按发布记录里的提交，去推算主网各跑了多久。[^restart]

### 零下限截断与负下限平移对照

下限定义为 `L = max(配置的下限, min(0, 所有均值中的最小值))`，计算时先从各子网均值减去 `L`，将非正数截断为零后再取幂归一化。取主网指数 `1`，设三个样本子网的平滑净流均值分别为 `6`、`−1`、`−3`：[^cutoff]

| 下限配置 | 本轮 L | 扣除下限后 | 份额 |
|---|---:|---|---|
| 0 | 0 | 6、0、0 | 100%、0、0 |
| −2（假设） | −2 | 8、1、0 | 8/9、1/9、0 |

只要使用零下限，均值为正的末名也有份。2026 年 4 月三个 Covenant 子网排放归零时用的是零下限，见[具体区块](../events/2026-04-covenant-exit.md#三次排放归零)。

### v419 协议成本流量的缩放扣除

`v411` 的注册流程已将注册费中实际买入 alpha 的 TAO 计入净流入；至 `v419`，链上另立协议成本账，将协议双边注资与超额买入记正、根网自动卖出记负，两本账各自独立平滑，再由 `NetTaoFlowEnabled` 开关决定是否扣减缩放后的协议成本。[^net]

假设用户均值为 6、3、0，协议均值为 12、6、−2。只对协议账里的**正数**乘缩放系数。这里取用户正数合计除以协议正数合计，得到 `9 / 18 = 0.5`，系数最多取 1；分母为零时取 0。

| 子网 | 用户均值 | 扣除的协议成本 | 用于分配的净额 |
|---|---:|---:|---:|
| 甲 | 6 | 12 × 0.5 | 0 |
| 乙 | 3 | 6 × 0.5 | 0 |
| 丙 | 0 | −2，不乘系数 | 2 |

在零下限与指数 `1` 配置下，开启 `NetTaoFlowEnabled` 后甲、乙净额均被协议成本抵消为零，仅丙因协议净卖出带来负成本（减去负数反而得 `+2`）独占全额；若关闭该开关则直接按用户均值分配，甲、乙分获 `2/3` 与 `1/3`。[^cost]

归档节点在区块 8,283,785、8,305,598 和 8,466,529 读到该开关为真，下限为 0，指数为 1。到 8,466,531，开关仍读作真，运行时却已是 v421，分配入口改走价格。要复原历史，除了查值，还要看当时有没有调用这段计算。

<details>
<summary>算例：甲用户净流升至 12 时协议成本缩放系数的重算（50% 对 50%）</summary>

沿用甲、乙、丙三网（协议均值保持 `12`、`6`、`−2`），若甲的用户均值由 `6` 升至 `12`（用户均值变为 `12`、`3`、`0`）并开启 `NetTaoFlowEnabled`，用户正数合计变为 `12 + 3 + 0 = 15`，协议正数合计仍为 `12 + 6 = 18`，正数缩放系数为 `norm_factor = min(1, 15 / 18) = 5/6`。扣除协议成本后，甲得 `12 − 12 × (5/6) = 2`，乙得 `3 − 6 × (5/6) = −2`；丙的协议均值为负值 `−2`（不乘缩放系数），相减得 `0 − (−2) = 2`。在零下限 `L = 0` 与指数 `1` 下，三网有效值为 `2`、`0`、`2`，甲与丙各占 `50%`，乙因净额为负被截断为 `0`。

</details>

## 销毁矿工奖励与自回购的算例

取主网配置 `A = 0`、`p = 1`、未开启后期协议成本扣除的三子网对照场景：

| 子网类型 | 矿工与大户每日卖盘 | 外部买盘或团队回购 | 每日净流 | 长期稳态份额 |
|---|---|---|---|---:|
| 成熟子网甲（深池，足额发 `41%` 给外部矿工） | 矿工交电费卖 `25 TAO` + 早期大户卖出 `30 TAO` | 外部买盘 `45 TAO` | `−10 TAO` | `0%` |
| 自然增长子网乙 | 矿工卖压 `8 TAO` | 外部买盘 `14 TAO` | `+6 TAO` | `60%` |
| 自循环子网丙（矿工奖励全归子网主 UID 销毁） | 矿工卖压 `0 TAO` | 团队每天花 `4 TAO` 自购 | `+4 TAO` | `40%` |

三种资金状态持续数个半衰期后，初值影响消退，平滑均值 `S` 与每日净流成正比：甲为负，经 `L = 0` 下限截为 0，乙、丙按 `6∶4` 瓜分全网份额。不同每日净流组合下的三网稳态排放占比如下：

<FlowShareLab />

全网每天发 `3,600 TAO` 时，丙每天花 `4 TAO` 回购，可分到 `1,440 TAO`。甲正常向外部矿工发放激励，只要卖出多于买入、均值转负，份额就是 0。

## 停用原因与全网实测分布

运行七个半月后，协议在 v421 退回慢线价格模型。停用前的链上与第三方统计出现了两类明显失真。

第一类失真源于净流量可人为推高，常见组合是截留销毁矿工激励并配以小额自回购。子网团队拿国库资金回购本网 alpha 可直接抬高 `SubnetTaoFlow`；把矿工奖励导向子网主关联 UID 并销毁，则直接抹去矿工日常卖盘。据 FalconX 转引的 Taostats 2026 年 4 月 16 日快照，128 个子网里有 67 个销毁了 99% 以上的矿工奖励，未销毁的子网仅剩 20 个。

第二类失真是零下限导致大面积停发并与存量规模脱节。深池高市值子网一旦平滑净流转负就立刻断供，浅池子网靠每天几枚 TAO 的净买入就能维持正份额。2026 年 5 月 31 日（UTC，区块 8,305,598），全网 128 个子网中有 77 个当块排放为零。[^src]

<figure class="diagram">
  <strong>TaoFlow 时期的一次全网快照 · 子网数</strong>
  <div class="slabs seats">
    <span class="paid"><i v-for="n in 51"></i></span>
    <span class="empty"><i v-for="n in 77"></i></span>
  </div>
  <figcaption>2026-05-31 区块 8,305,598 快照，每格代表一个子网：51 个蓝色子网有正排放，77 个空白子网排放为零，全网 128 个子网中约六成分不到 TAO。</figcaption>
</figure>

## 替代者

2026 年 6 月 23 日上线的 v421 切回平滑价格以解除净流出断供（对应第二类失真），并同步引入烧毁惩罚压低截留销毁子网的份额（对应第一类失真）。半年后，资金净流约束以另一种形式重新引入：12 月启用的 [资金成熟度折扣](../mechanisms/subnet-share.md#第一步资金成熟度折扣) 按流入时长对慢线打折，另有一项资金流排名门槛已部署于运行时但尚未启用。

[^src]: 三方：销毁数字见 [FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)（引 taostats 2026-04-16 数据）。77 个子网排放为零见链上读数（区块 8,305,598）。
[^init]: 源码：[v3.2.10-334 `get_ema_flow`](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L36-L75)、[平滑系数默认值](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/lib.rs#L1300-L1317)。
[^restart]: 源码：[旧初值](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L76-L84)、[新初值](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/coinbase/subnet_emissions.rs#L77-L86)、[`get_shares`](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/coinbase/subnet_emissions.rs#L217-L221)、[清空均值](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/migrations/migrate_init_tao_flow.rs#L14-L30)、[升级调用](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/macros/hooks.rs#L159-L165)。
[^cutoff]: 源码：[v3.2.10-334 `get_lower_limit`](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L87-L99)、[截断后取幂归一化](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L180-L216)、[下限和指数默认值](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/lib.rs#L1283-L1299)。
[^net]: 源码：[注册入账](https://github.com/RaoFoundation/subtensor/blob/v3.4.0-411/pallets/subtensor/src/subnets/registration.rs#L102-L125)、[v3.4.5-419 开关](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/lib.rs#L1640-L1650)、[协议流入](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/run_coinbase.rs#L101-L155)、[根网卖出](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/staking/claim_root.rs#L196-L214)。官方：[v411 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.4.0-411)。
[^cost]: 源码：[v3.4.5-419 `get_shares_flow` 的正负分支](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/subnet_emissions.rs#L244-L305)、[截断与实际入口](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/subnet_emissions.rs#L308-L336)、[v421 的分配入口](https://github.com/RaoFoundation/subtensor/blob/v3.4.6-421/pallets/subtensor/src/coinbase/subnet_emissions.rs#L336-L373)。链上：以上区块读取 `System.LastRuntimeUpgrade`、`NetTaoFlowEnabled`、`TaoFlowCutoff` 和 `FlowNormExponent`。
