# Liquid Alpha：每格记录更新多快

> **状态**：v602 可选。当前要走 Yuma 3 分支才能使用
> **核对**：v1.1.4、v3.0.0、v3.1.0、v446、v602，主网区块 9,805,628（2026-12-26）
> **相关**：[Yuma 2](yuma-2.md)、[Yuma 3](yuma-3.md)、[参数速查](parameters.md#子网实际采用的共识)

这里的 alpha 是更新率，和子网代币 alpha 同名。为免混淆，本页把更新率写成 `a`。若某格旧记录为 0.2，本轮输入为 0.8，取 a = 0.1 就更新到 0.26，取 a = 0.8 就更新到 0.68。两次计算都没有铸造或花费代币。

## 同名机制的两次设计

| 代码时期 | 用什么决定速率 | 谁共用一个速率 |
|---|---|---|
| 固定速率 | `1 − bonds_moving_avg / 1,000,000` | 同一子网的各格 |
| 早期 Liquid Alpha，见 v1.1.4、v3.0.0 | 从各矿工的共识值取分位数，拟合曲线并限制上下界 | 针对同一个矿工的同一列 |
| Liquid Alpha 2.0，v3.1.0 引入 | 比较本轮输入、旧记录与参考共识 | 每个验证者与矿工的组合分别计算 |
| v3.1.6 起 | 指数里的斜率参数先除以 100（v3.1.5 直接代入原值） | 仍然逐对计算 |
| v446 起 | 还能选择参考哪一轮共识 | 仍然逐对计算 |

早在 2024 年 6 月，官方就在 [consensus-based weights](https://blog.bittensor.com/consensus-based-weights-1c5bbb4e029b) 及配套论文中提出用动态 EMA 放大提交揭示对晚跟票者的惩罚。旧代码用共识的第 25 和第 75 百分位确定曲线参数。2025 年 5 月发布的 v3.1.0 把新版动态系数放到 Yuma 3 一侧，经典分支改走固定速率；v3.1.6 又把斜率换算单位缩小 100 倍。Liquid Alpha 的代际与 Yuma 的代际要分别查。[^old]

### 旧版怎样从九个席位算出一列的速率

按 v3.0.0 稀疏路径重算。设两名验证者给其余七人相同的票，排序后的共识向量是 `[0, 0, 0.04, 0.08, 0.12, 0.16, 0.20, 0.20, 0.20]`。两个零也占位置。假设动态开关已开，更新率上下界取 0.7 和 0.9。[^quartiles]

1. 从零编号，分位点在 `q × (9 − 1)`。下四分位数取下标 2 的 0.04，上四分位数取下标 6 的 0.20。位置落在两项之间才按距离插值。
2. 两个端点分别对应 0.7 和 0.9。代码拟合 S 形曲线。换成便于手算的形式，`ln(a / (1 − a))` 随共识线性变化。共识 0.12 恰好在正中间，故 `a / (1 − a) = √[(0.7/0.3) × (0.9/0.1)] = √21`，得到 `a ≈ 0.82087`。直接平均两个更新率会算成 0.8。
3. 设这一列原来甲乙各占一半，本轮支持比例变成 3∶1。甲更新到 `0.5 + 0.82087 × (0.75 − 0.5) ≈ 70.52%`，乙剩 29.48%。两人共用这一列的速率。换到共识 0.04 的列，同样的变化只让甲升到 67.5%。

### 同样是两个分位数相等，结果也会不同

仍看 v3.0.0，设固定更新率为 0.1。以下向量均已排序，动态开关保持开启。[^quartiles]

| 九个席位的共识 | 下、上四分位数 | 实际经过的分支 |
|---|---|---|
| 七个 0，加 0.4、0.6 | 0、0 | 向量有正数，但上四分位数仍为零，回到固定 0.1 |
| 两个 0，六个 0.1，加 0.4 | 0.1、0.1 | 进入动态分支，拟合参数都归零，曲线值 0.5 被下界抬到 0.7 |

可见同一矿工的更新率还会受其他列影响。v602 的动态分支改用下面的逐格差值。拿历史配置复算时，先确认读的是哪一代代码。

[^quartiles]: 源码：[v3.0.0 分位位置与插值](https://github.com/RaoFoundation/subtensor/blob/v3.0.0/pallets/subtensor/src/epoch/math.rs#L1461-L1507)、[入口的分支条件](https://github.com/RaoFoundation/subtensor/blob/v3.0.0/pallets/subtensor/src/epoch/run_epoch.rs#L1137-L1189)、[拟合与上下界](https://github.com/RaoFoundation/subtensor/blob/v3.0.0/pallets/subtensor/src/epoch/run_epoch.rs#L887-L993)、[按列下标取系数](https://github.com/RaoFoundation/subtensor/blob/v3.0.0/pallets/subtensor/src/epoch/math.rs#L1349-L1382)。数值按实数演算。

## 先判断这轮会不会用

1. 先判定结算类型。Null 不走 Yuma 的 bonds 计算。Yuma 2 走固定速率。
2. Yuma 3 还要检查 `LiquidAlphaOn`。关闭时用固定速率。
3. 打开后读取 `LiquidAlphaConsensusMode`，选出一整列矿工共识值组成的参考向量。向量为空或全为零时，退回固定速率。单个矿工的共识值为零，不会让整轮退回。[^mode]

| 模式 | 本轮采用的参考 |
|---|---|
| Current | 这次刚算出的共识 |
| Previous | 从该机制的 `ConsensusByMechanism` 读取上次记录。读出的历史向量长度为 0 才改取当前共识 |
| Auto | 惩罚系数 β 的原始值为 65,535 时选 Previous，否则选 Current |

**没有上一轮记录**和**上一轮记录全为零**的处理不同。第一种还会尝试使用本轮共识；第二种已经选到了一个全零向量，会直接走固定速率。上次记录比当前席位数短时，末尾补零；比当前长则截短。

## 动态系数怎么算

先用 [Yuma 的惩罚系数](yuma-2.md#从评分到记录)算出这一格的本轮输入 P。把旧记录记作 B，参考共识记作 C。下面以本轮输入行与旧记录行均按目标 UID 严格递增、本轮存在的项为例（忽略定点截断及 `[−20, 20]` 的指数输入保护上限；斜率设为 0 时更新率恒取上下界中点）。[^sigmoid]

```text
P ≥ B 时，d = max(0, P − C)     提高评分时，看它比共识高多少
P < B 时，d = B − P             降低评分时，看它比旧值低多少
a = 下界 + (上界 − 下界) / (1 + exp(−k × (d − 0.5)))
新 B = (1 − a) × 旧 B + a × P
```

d 限制在 0 至 1。上下界分别是 `alpha_low` 和 `alpha_high` 除以 65,535。斜率 k 是 `alpha_sigmoid_steepness` 除以 100。以 0.7、0.9、10 近似默认参数，d 越接近 0.5，更新率对差值变化越敏感。

<figure class="diagram trend">
  <strong>更新率 a 随差值 d 的变化</strong>
  <div class="plot">
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 99.33L30 98.90L60 98.20L90 97.07L120 95.26L150 92.41L180 88.08L210 81.76L240 73.11L270 62.25L300 50.00L330 37.75L360 26.89L390 18.24L420 11.92L450 7.59L480 4.74L510 2.93L540 1.80L570 1.10L600 0.67" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <span style="left: 0%; --level: 99.33%"><b>70.1%</b>d = 0</span>
    <span style="left: 50%; --level: 50%"><b>80%</b>d = 0.5</span>
    <span style="left: 100%; --level: 0.67%"><b>89.9%</b>d = 1</span>
  </div>
  <figcaption>纵轴只画 70% 至 90%。固定速率的默认值是 10%，在图外。</figcaption>
</figure>

### 一张票，两种参考

设上一轮某矿工的共识为 0.2，本轮升到 0.8。验证者原来的 B = 0.1，本轮 P = 0.8。

| 参考 | d | 更新率 a | 更新后的 B |
|---|---:|---:|---:|
| 上轮 0.2 | 0.6 | 约 0.8462 | 约 0.6923 |
| 本轮 0.8 | 0 | 约 0.7013 | 约 0.5909 |
| 关闭动态速率，固定 a = 0.1 | 不使用 | 0.1 | 0.17 |

在 β = 1 时，P 已被本轮共识削平。若又拿本轮共识作参考，凡是提高记录的项都有 `P ≤ C`，差值会落到 0。改看上轮共识，就能区分矿工刚得到更多认可的情况。若下一轮 P 降到 0.2，而 B 已经是 0.6923，差值改算 `0.6923 − 0.2`，和参考共识不再有关。

### 只改一个最小单位

沿用上表，补一个条件，原票 W 和削平后的票 H 恰好都是 0.8。这样无论 β 怎样变，写入的 P 都是 0.8。子网把参考模式设为 Auto，两轮共识向量都有效。[^auto]

| `BondsPenalty` 原值 | Auto 选择 | P | 新 B |
|---:|---|---:|---:|
| 65,534 | 本轮 | 0.8 | 约 0.5909 |
| 65,535 | 上轮 | 0.8 | 约 0.6923 |

两个 β 写成两位小数都是 1.00，结果却差约 0.1014。原因是 Auto 检查整数是否正好等于最大值。固定选 Current 或 Previous 可以隔离这一步。复算时应保留原始整数，也要保留上轮的共识向量。

还有一层判断作用于整条向量。假设选了 Previous，上轮向量为 `[0, 0.2]`，第一名矿工仍可用 0 作动态参考，因为另一格非零。若上轮为 `[0, 0]`，即使本轮为 `[0.8, 0.2]`，两格也都退回固定速率。先判断整条向量能否启用动态速率，再逐格计算 d。

[^auto]: 源码：[v602 的 Auto 选择条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1704-L1733)、[稀疏路径对照测试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L3756-L3819)、[选中的向量全零时的测试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L3821-L3920)。65,534 是本页为观察边界另设的数值。

## 缺项和零值

稀疏表只保存部分格子。按近似默认参数（上下界 `0.7 / 0.9`，`k = 10`）、旧 `B = 0.6` 对比三种情况：动态分支若本轮显式保留 `P = 0`，则 `d = 0.6`，新 `B ≈ 0.0923`；若本轮根本无该项，v602 动态分支只遍历本轮输入条目，不会写回这一格（整行为空时直接返回空行）；若整轮退回固定速率 `0.1`，两种情况都得到 `0.9 × 0.6 = 0.54`。不能把“根本没这一格”和“这一格明确给了 0”当成同一件事。[^sparse]

还有一个会改变结果的细节。削平上限为零时，原本的正分可能直接从稀疏表消失。复算时要检查插值后的 P 是否仍有该条目。若输入的目标 UID 顺序不递增，生产代码还有保留旧行为的查找分支，逐格复现应以源码为准。

## 从主网读数看差别

下表取自主网区块 9,805,628，只反映当时配置。SN2 的上下界原值为 `6,554 / 65,534`、原始斜率为 `10`，按 v3.1.6 起的单位代入公式后 `k = 0.1`：当 `d` 从 0 变到 1 时，实际更新率 `a` 只从约 `53.87%` 变到 `56.12%`。只看 `alpha_low` 和 `alpha_high` 容易高估实际会用到的速率范围。

| 子网 | 结算分支 | 动态标志 | 上下界原值 | 斜率原值 |
|---|---|---|---|---:|
| SN2 | Yuma 3 | 开 | 6,554 / 65,534 | 10 |
| SN15 | Yuma 3 | 开 | 3,277 / 45,875 | 1,000 |
| SN96 | Yuma 3 | 开 | 45,875 / 58,982 | 1,000 |
| SN74 | Yuma 2 | 开，但该分支忽略 | 45,875 / 58,982 | 1,000 |

按[归档节点示例](parameters.md#子网实际采用的共识)额外读取 `AlphaValues`、`AlphaSigmoidSteepness`、`BondsPenalty` 和 `LiquidAlphaConsensusMode` 即可核对。这个区块的 144 个非根子网均为 Auto，β 原值均为 65,535；仅 6 个子网同时满足 Yuma 3 和动态标志开启。

[^old]: 源码：[v1.1.4 的分位数计算](https://github.com/RaoFoundation/subtensor/blob/v1.1.4/pallets/subtensor/src/epoch/run_epoch.rs#L1157-L1213)、[v3.0.0 的旧分支](https://github.com/RaoFoundation/subtensor/blob/v3.0.0/pallets/subtensor/src/epoch/run_epoch.rs#L1131-L1189)、[v3.1.0 的两条路径](https://github.com/RaoFoundation/subtensor/blob/v3.1.0/pallets/subtensor/src/epoch/run_epoch.rs#L635-L717)、[v3.1.5 斜率原值](https://github.com/RaoFoundation/subtensor/blob/v3.1.5/pallets/subtensor/src/epoch/run_epoch.rs#L1285-L1301)、[v3.1.6 除以 100](https://github.com/RaoFoundation/subtensor/blob/v3.1.6/pallets/subtensor/src/epoch/run_epoch.rs#L1294-L1308)。官方：[v3.1.0 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.1.0)、[Liquid Alpha 工作论文](https://learnbittensor.org/assets/liquid_alpha_weight_copying_b7fcab533907ba4e.pdf)。
[^mode]: 官方：[v446 发布说明](https://www.bittensor.com/releases/v446-upgrade)。源码：[参考向量及回退顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1704-L1733)、[空向量处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1578-L1599)。
[^sigmoid]: 源码：[两种差值与曲线](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1870-L1909)、[参数换算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L909-L925)。
[^sparse]: 源码：[固定更新的两次累加](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L1407-L1467)、[动态更新遍历的条目](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1644-L1701)、[稀疏削平](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L921-L945)。
