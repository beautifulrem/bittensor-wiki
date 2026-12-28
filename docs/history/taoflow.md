# TaoFlow

> **状态**：已失效（2025-11-04 至 2026-06-23）  
> **核对**：v3.2.10、v3.2.11、v411、v419、v421 及归档区块，2026-12-26
> **相关**：[排放规则变迁](emission-rules.md)、[烧毁惩罚](burn-penalty.md)

TaoFlow 按“净流入 TAO 的长期均值”给子网分排放。买入 alpha 记正，卖出记负。先看平滑后的净额是否高于下限，再算份额。它从 2025 年 11 月 4 日运行到 2026 年 6 月 23 日，历时七个半月。阅读本页前建议先了解 [兑换池](../mechanisms/alpha-pool.md) 的买卖方向；读完可对照现行的 [信用流量](../mechanisms/credited-flow.md)，分辨“直接按流量分 TAO”与“用未成熟资金给价格打折”这两代设计的根本差别。

## 在它之前：第一代 dTAO 纯平滑价格遇到了什么问题

2025 年 2 月 13 日至 11 月 4 日（`v2.0.0` 至 `v3.2.9`），链直接按各子网慢线价格 `SubnetMovingPrice` 占全网慢线总和的比例分配每块 TAO，既没有价格门槛，也不看近期资金是净流入还是净流出。

慢线更新极慢：每块权重由 `SubnetMovingAlpha` 乘以启动年龄系数 `b / (b + EMAPriceHalvingBlocks)` 决定。这套设计暴露出严重的价格惯性：一个早期被炒高价格的老子网，即使连续数周处于资金净撤出状态，只要慢线还没跌到底，每天依旧按高慢线领走大笔新 TAO；反过来，真正吸引当期新买盘的年轻子网因为慢线基数低，份额爬升迟缓。协议设计者因此尝试把分配主指标从“存量价格”切换为“增量净流入”，这就是 TaoFlow 的起点。

## 公式与链上存储

```text
S_i(t) = (1 − a) × S_i(t − 1) + a × F_i(t)     半衰期约 216,000 块（约 30 天）
L      = max(A, min(0, min_j S_j))              主网配置下限 A = 0
份额_i = max(0, S_i − L)^p / Σ_j max(0, S_j − L)^p
```

| 符号与存储项 | 类型与单位 | 取值来源 | 在流程中的作用 |
|---|---|---|---|
| `F_i(t)`（`SubnetTaoFlow`） | `i64`，有符号整数 `rao` | 当块内所有买入累加正值、卖出累加负值 | 记录单块净流入，当块首次结算 `get_ema_flow` 后即刻清空 |
| `a`（`FlowEmaSmoothingFactor`） | 整数除以 `i64::MAX`，转为 `I64F64` | 初版默认半衰期约 `216,000` 块（`a ≈ 3.21 × 10⁻⁶`） | 控制新交易进入均值的速度，旧记录每过约 30 天衰减一半 |
| `S_i`（`SubnetEmaTaoFlow`） | `(u64, I64F64)`，附带上次更新块号 | 逐块递推结果 | 防止同一区块内多次读取时重复衰减 |
| `A`（`TaoFlowCutoff`） | `I64F64` | 主网运行期间设为 `0` | 人工截断下限；`A = 0` 时所有非正均值都会被截成 `0` |
| `p`（`FlowNormExponent`） | `U64F64` | 主网设为 `1` | 份额集中度指数；代码先在 `I32F32` 范围内预缩放防溢出，再求 `ln` 与 `exp` |

已有旧值时，同一个块只更新一次 `S_i`，更新后清掉当块累计的 `SubnetTaoFlow`。[^init]

### 为什么初始化差十亿倍

v3.2.10-334 用现价和平滑价格中较小的一个作为初值。v3.2.11-338 先清除旧均值，把同一初值再乘 10⁹。若较低价为 0.02，前者从 0.02 起算，后者从 20,000,000 起算，和以 rao 记录的交易同量级。初值的影响要经过数个半衰期才会变小。

[v3.2.11 发布记录](https://github.com/RaoFoundation/subtensor/releases/tag/v3.2.11-338)列出了临时退回价格、重置和重新启用流量的改动。两个标签最终的分配入口都调用流量算法。不能按发布记录中的每个提交推算主网分别运行了多久。[^restart]

### 负数一定分不到吗

下限 `L = max(配置的下限, min(0, 所有均值中的最小值))`。先减去 L，再把非正数归零，最后取幂并归一。以下取指数 1，三个子网的均值都是 6、−1、−3。[^cutoff]

| 下限配置 | 本轮 L | 扣除下限后 | 份额 |
|---|---:|---|---|
| 0 | 0 | 6、0、0 | 100%、0、0 |
| −2（假设） | −2 | 8、1、0 | 8/9、1/9、0 |

只要使用零下限，均值为正的末名也有份。2026 年 4 月三个 Covenant 子网排放归零时用的是零下限，见[具体区块](../events/2026-04-covenant-exit.md#三次排放归零)。

### 后期还要扣协议自己的流量

v411 的注册流程已把注册费中实际买入的 TAO 记为流入。到 v419，另一笔账还会把协议注资和买入记正，把根网卖出记负。两笔各自平滑，再看 `NetTaoFlowEnabled` 是否要求扣掉协议成本。[^net]

假设用户均值为 6、3、0，协议均值为 12、6、−2。只对协议账里的**正数**乘缩放系数。这里取用户正数合计除以协议正数合计，得到 `9 / 18 = 0.5`，系数最多取 1；分母为零时取 0。

| 子网 | 用户均值 | 扣除的协议成本 | 用于分配的净额 |
|---|---:|---:|---:|
| 甲 | 6 | 12 × 0.5 | 0 |
| 乙 | 3 | 6 × 0.5 | 0 |
| 丙 | 0 | −2，不乘系数 | 2 |

在零下限、指数 1 下，开关打开时只有丙有份。若关闭，则按用户均值分，甲乙各拿 2/3、1/3。协议卖出使丙的成本为负，扣掉负数反而加分。[^cost]

归档节点在区块 8,283,785、8,305,598 和 8,466,529 读到该开关为真，下限为 0，指数为 1。到 8,466,531，开关仍读作真，运行时却已是 v421，分配入口改走价格。要复原历史，除了查值，还要看当时有没有调用这段计算。

## 动态算例：为什么“烧矿工奖励加自回购”能赢过大市值子网

用一个简化的三子网场景（主网配置 `A = 0`、`p = 1`，暂不开启后期协议成本扣除）看清 TaoFlow 运行数月后的激励扭曲：

- **成熟子网甲**：兑换池储备最深、市值最高，长期把 `41%` 的矿工 alpha 足额发给外部矿工。矿工为支付显卡电费每天卖出价值 `25 TAO` 的 alpha，加上一位早期大户获利了结卖出 `30 TAO`；同期外部新买盘为 `45 TAO`/天。甲的每日净流变成 `45 − 25 − 30 = −10 TAO`。
- **自然增长子网乙**：矿工每天卖压 `8 TAO`，外部买盘 `14 TAO`，每日净流 `+6 TAO`。
- **自循环子网丙**：几乎没有外部买家，但子网主把矿工奖励全部指向自己的免疫 UID 并销毁（矿工卖压降至 `0`），同时每天从团队账户拿 `4 TAO` 买入本网 alpha，每日净流稳定在 `+4 TAO`。

当这三种资金状态持续足够长、历史初值已充分衰减至接近稳态极限时，平滑均值 `S` 收敛到各自的块均净流（折算到每日同比例 `-10`、`+6`、`+4`）：

| 子网 | 池深与市值 | 矿工卖压 | 稳态平滑净流方向 | 过 `L = 0` 截断后 | 分到的新 TAO 份额 |
|---|---|---|---|---:|---:|
| 甲 | 最高 | 正常付给外部矿工 | 负值（与 `-10` 成正比） | `0` | **0%**（断崖停发） |
| 乙 | 中等 | 正常付给外部矿工 | 正值（与 `+6` 成正比） | `6` 份 | **60%** |
| 丙 | 极浅 | 烧毁 100% 矿工份额，零卖压 | 正值（与 `+4` 成正比） | `4` 份 | **40%** |

<figure class="diagram">
  <strong>三个子网的净流量相加为零，为什么还能分 TAO？</strong>
  <div class="bars signed">
    <div style="--end: 60"><span>甲</span><i class="cut" style="--from: 0; --size: 60"></i><b>−10 → 0%</b></div>
    <div style="--end: 96"><span>乙</span><i class="paid" style="--from: 60; --size: 36"></i><b>+6 → 60%</b></div>
    <div style="--end: 84"><span>丙</span><i class="paid" style="--from: 60; --size: 24"></i><b>+4 → 40%</b></div>
    <u style="--at: 60"></u>
  </div>
  <figcaption>虚线左边是净流出，右边是净流入（TAO/天）。旧规则先把左边的负数截为零，分母只剩 6 + 4。箭头后面是分配结果。</figcaption>
</figure>

全网每天发 `3,600 TAO` 时，在这个三网简化盘里丙每天花 `4 TAO` 回购就能撬走大笔协议排放注资；而正常向外部矿工发工资的甲只要遭遇阶段性获利了结或矿工套现大于新买盘，就会触发零下限断崖。这解释了随后在主网出现的两项极端统计。

## 为什么换上它，又为什么在七个半月后换掉

换上 TaoFlow 是为了打破早期高价子网躺在历史价格上吃老本的惯性。实际运行七个半月后，四项副作用迫使协议在 v421 退回价格模型：

- **流量能买**。子网团队拿国库资金回购自己的 alpha，就能直接抬高 `SubnetTaoFlow`，换来更多协议排放。
- **销毁泛滥**。把矿工奖励导向子网主关联 UID 并销毁，砍掉矿工卖盘，净流量立刻转正。2026 年 4 月 16 日，128 个子网里有 67 个销毁了 99% 以上的矿工奖励，只有 20 个一点没烧。
- **零下限造成大面积停发**。2026 年 5 月 31 日（UTC，区块 8,305,598），128 个子网中有 77 个排放为零。
- **与存量规模脱节**。深池高市值子网遇到一波正常获利了结，平滑净流转负就立刻断粮，而浅池子网靠几枚 TAO 的净买入就能维持正份额。

以上统计来自第三方报道和链上读数。[^src]

<figure class="diagram">
  <strong>TaoFlow 时期的一次全网快照 · 子网数</strong>
  <div class="slabs seats">
    <span class="paid"><i v-for="n in 51"></i></span>
    <span class="empty"><i v-for="n in 77"></i></span>
  </div>
  <figcaption>2026-05-31，区块 8,305,598。一格一个子网，蓝色 51 个有排放，空格 77 个为零。128 个子网中，约六成当时分不到 TAO。</figcaption>
</figure>

## 替代者

2026 年 6 月 23 日的 v421 回到平滑价格，同时加入烧毁惩罚，直接针对第二条。半年后，流量的想法以另一种形式回来：12 月启用的 [资金成熟度折扣](../mechanisms/subnet-share.md#第一步资金成熟度折扣) 用流入时间来打折，另有一个资金流门槛写好了但没开。

## 自测练习

<details>
<summary>练习：在“后期还要扣协议自己的流量”一节的甲、乙、丙算例中（用户均值 6、3、0，协议均值 12、6、−2），若甲的用户均值从 6 提高到 12，其他数字不变，开启 NetTaoFlowEnabled 后三网各分到多少份额？</summary>

甲分到 `1/2`（`50%`），乙分到 `0`，丙分到 `1/2`（`50%`）。逐步复算：第一，用户正数合计变为 `12 + 3 + 0 = 15`，协议正数合计仍为 `12 + 6 = 18`，因此正数缩放系数 `norm_factor = min(1, 15 / 18) = 5/6`。第二，甲扣除协议成本后为 `12 − 12 × (5/6) = 2`；乙扣除后为 `3 − 6 × (5/6) = −2`；丙的协议均值为负数 `−2`，不乘缩放系数，相减得 `0 − (−2) = 2`。第三，在零下限 `L = 0`、指数 `1` 下，有效值为 `2、0、2`，归一化后甲和丙各占 `50%`，乙因净额为负被截断为 `0`。

</details>

[^src]: 三方：销毁数字见 [FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)（引 taostats 2026-04-16 数据）。77 个子网排放为零见链上读数（区块 8,305,598）。
[^init]: 源码：[v3.2.10-334 `get_ema_flow`](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L36-L75)、[平滑系数默认值](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/lib.rs#L1300-L1317)。
[^restart]: 源码：[旧初值](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L76-L84)、[新初值](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/coinbase/subnet_emissions.rs#L77-L86)、[`get_shares`](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/coinbase/subnet_emissions.rs#L217-L221)、[清空均值](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/migrations/migrate_init_tao_flow.rs#L14-L30)、[升级调用](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/macros/hooks.rs#L159-L165)。
[^cutoff]: 源码：[v3.2.10-334 `get_lower_limit`](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L87-L99)、[截断后取幂归一化](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L180-L216)、[下限和指数默认值](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/lib.rs#L1283-L1299)。
[^net]: 源码：[注册入账](https://github.com/RaoFoundation/subtensor/blob/v3.4.0-411/pallets/subtensor/src/subnets/registration.rs#L102-L125)、[v3.4.5-419 开关](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/lib.rs#L1640-L1650)、[协议流入](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/run_coinbase.rs#L101-L155)、[根网卖出](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/staking/claim_root.rs#L196-L214)。官方：[v411 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.4.0-411)。
[^cost]: 源码：[v3.4.5-419 `get_shares_flow` 的正负分支](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/subnet_emissions.rs#L244-L305)、[截断与实际入口](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/subnet_emissions.rs#L308-L336)、[v421 的分配入口](https://github.com/RaoFoundation/subtensor/blob/v3.4.6-421/pallets/subtensor/src/coinbase/subnet_emissions.rs#L336-L373)。链上：以上区块读取 `System.LastRuntimeUpgrade`、`NetTaoFlowEnabled`、`TaoFlowCutoff` 和 `FlowNormExponent`。
