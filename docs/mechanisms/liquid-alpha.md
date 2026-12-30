<script setup lang="ts">
import LiquidLab from "../.vitepress/theme/LiquidLab.vue"
</script>

# Liquid Alpha

> **状态**：v602 可选（须启用 Yuma 3 分支）
> **核对**：v1.1.4、v3.0.0、v3.1.0、v446、v602，主网区块 9,805,628（2026-12-26）
> **相关**：[Yuma 2](yuma-2.md)、[Yuma 3](yuma-3.md)、[参数速查](parameters.md#子网实际采用的共识)

这里的 alpha 指历史份额的**动态更新率**（Liquid Alpha），与子网代币 alpha 同名。为免混淆，本页把更新率记作 `a`。若某格旧记录为 0.2，本轮输入为 0.8，取 `a = 0.1` 更新到 0.26，取 `a = 0.8` 更新到 0.68；两步计算均只改写共识评分矩阵，不涉及代币铸造或转移。

## 同名机制的两次设计

| 代码时期 | 更新率决定方式 | 共用粒度 |
|---|---|---|
| 固定更新率 | `1 − bonds_moving_avg / 1,000,000` | 同一子网的全部单元格 |
| 早期 Liquid Alpha（v1.1.4、v3.0.0） | 取各矿工共识值的四分位数拟合 S 形曲线并限制上下界 | 指向同一矿工的整列共用 |
| Liquid Alpha 2.0（v3.1.0 引入） | 逐格比较本轮输入、旧记录与参考共识 | 每对（验证者，矿工）独立计算 |
| v3.1.6 起 | 指数中的斜率参数先除以 100（v3.1.5 直接代入原值） | 逐对独立计算 |
| v446 起 | 支持选择参考本轮或上一轮共识向量 | 逐对独立计算 |

早在 2024 年 6 月，官方就在 [consensus-based weights](https://blog.bittensor.com/consensus-based-weights-1c5bbb4e029b) 及配套论文中提出动态更新率方案，用来放大提交揭示对晚跟票者的惩罚。旧代码用共识的第 25 和第 75 百分位确定曲线参数。2025 年 5 月发布的 v3.1.0 把新版动态更新率放到 Yuma 3 一侧，经典分支改走固定更新率；v3.1.6 又把斜率换算单位缩小 100 倍。Liquid Alpha 的代际与 Yuma 的代际须分别核查。[^old]

### 旧版按列四分位数拟合算例

按 v3.0.0 稀疏路径复算，设两名验证者提交同一组七席非均匀矿工权重，补齐两席零分并排序后的 9 席共识向量为 `[0, 0, 0.04, 0.08, 0.12, 0.16, 0.20, 0.20, 0.20]`（动态开关开启，更新率上下界取 `0.7` 与 `0.9`）：[^quartiles]

1. 从零编号，分位点在 `q × (9 − 1)`。下四分位数取下标 2 的 0.04，上四分位数取下标 6 的 0.20。位置落在两项之间才按距离插值。
2. 两个端点分别对应更新率 0.7 与 0.9，源码在对数几率空间拟合 S 形曲线，令 `ln(a / (1 − a))` 随共识分线性变化。共识 0.12 恰好位于中点，故 `a / (1 − a) = √[(0.7/0.3) × (0.9/0.1)] = √21`，解得 `a ≈ 0.82087`（若直接对两个端点取算术平均则会误算为 0.8）。
3. 设这一列原来甲乙各占一半，本轮支持比例变成 3∶1。甲更新到 `0.5 + 0.82087 × (0.75 − 0.5) ≈ 70.52%`，乙剩 29.48%，两席共用这一列的更新率。换到共识 0.04 的列，同样的变化只让甲升到 67.5%。

### 旧版分位数相等时的两条分支

仍看 v3.0.0，设固定更新率为 0.1，两组已排序共识向量在动态开关开启时的分支走向对比如下：[^quartiles]

| 九个席位的共识 | 下、上四分位数 | 实际经过的分支 |
|---|---|---|
| 七个 0，加 0.4、0.6 | 0、0 | 向量有正数，但上四分位数仍为零，回到固定 0.1 |
| 两个 0，六个 0.1，加 0.4 | 0.1、0.1 | 进入动态分支，拟合参数都归零，曲线值 0.5 被下界抬到 0.7 |

旧版中同一矿工的更新率还会受其他列的共识分布影响；v602 的动态分支改为逐格计算差值，拿历史配置复算时须先确认运行时版本。

[^quartiles]: 源码：[v3.0.0 分位位置与插值](https://github.com/RaoFoundation/subtensor/blob/v3.0.0/pallets/subtensor/src/epoch/math.rs#L1461-L1507)、[入口的分支条件](https://github.com/RaoFoundation/subtensor/blob/v3.0.0/pallets/subtensor/src/epoch/run_epoch.rs#L1137-L1189)、[拟合与上下界](https://github.com/RaoFoundation/subtensor/blob/v3.0.0/pallets/subtensor/src/epoch/run_epoch.rs#L887-L993)、[按列下标取系数](https://github.com/RaoFoundation/subtensor/blob/v3.0.0/pallets/subtensor/src/epoch/math.rs#L1349-L1382)。数值按实数演算。

## 启用条件与参考共识模式

1. 先判定结算类型：Null 子网不执行 Yuma 历史份额计算；Yuma 2 固定走 `bonds_moving_avg` 更新率。
2. Yuma 3 分支检查 `LiquidAlphaOn`：关闭时同样走固定更新率。
3. 开启后读取 `LiquidAlphaConsensusMode`，选出一整列矿工共识值组成的参考向量。参考向量为空或全为零时，整轮退回固定更新率；仅单个矿工的共识值为零不会触发整轮回退。[^mode]

| 模式 | 本轮采用的参考 |
|---|---|
| Current | 这次刚算出的共识 |
| Previous | 从该机制的 `ConsensusByMechanism` 读取上次记录。读出的历史向量长度为 0 才改取当前共识 |
| Auto | 惩罚系数 β 的原始值为 65,535 时选 Previous，否则选 Current |

**没有上一轮记录**和**上一轮记录全为零**的处理不同。第一种还会尝试使用本轮共识；第二种已经选到了一个全零向量，会直接走固定更新率。上次记录比当前席位数短时，末尾补零；比当前长则截短。

## 动态更新率公式

先用 [Yuma 的惩罚系数](yuma-2.md#从评分到记录)算出这一格的本轮输入 P，把旧记录记作 B，参考共识记作 C。设本轮输入行与旧记录行均按目标 UID 严格递增，且各目标席位在本轮均有效，忽略定点截断与 `[−20, 20]` 的指数输入保护上限（斜率设为 0 时更新率恒取上下界中点）：[^sigmoid]

```text
P ≥ B 时，d = max(0, P − C)     提高评分时，看它比共识高多少
P < B 时，d = B − P             降低评分时，看它比旧值低多少
a = 下界 + (上界 − 下界) / (1 + exp(−k × (d − 0.5)))
新 B = (1 − a) × 旧 B + a × P
```

`d` 钳制在 `[0, 1]` 区间；上下界分别由 `alpha_low / 65,535` 与 `alpha_high / 65,535` 给出，斜率 `k = alpha_sigmoid_steepness / 100`。代入近似默认参数 `0.7`、`0.9`、`10` 时，`d` 越接近中点 `0.5`，更新率对差值变动越敏感：

<LiquidLab />

### 上轮共识与本轮共识的参考向量对比

设上一轮某矿工的共识为 0.2，本轮升到 0.8。验证者原来的 B = 0.1，本轮 P = 0.8。

| 参考 | d | 更新率 a | 更新后的 B |
|---|---:|---:|---:|
| 上轮 0.2 | 0.6 | 约 0.8462 | 约 0.6923 |
| 本轮 0.8 | 0 | 约 0.7013 | 约 0.5909 |
| 关闭动态速率，固定 a = 0.1 | 不使用 | 0.1 | 0.17 |

在 β = 1 时，P 已被本轮共识削平。若又拿本轮共识作参考，凡是提高记录的项都有 `P ≤ C`，差值会落到 0。改看上轮共识，就能区分矿工刚得到更多认可的情况。若下一轮 P 降到 0.2，而 B 已经是 0.6923，差值改算 `0.6923 − 0.2`，和参考共识不再有关。

### `Auto` 模式下 `BondsPenalty` 差 1 单位的分支切换

沿用上述参数，补充设定原始权重 W 与削平后权重 H 恰好同为 0.8，使无论 β 取何值写入的 P 均为 0.8。子网将参考模式设为 Auto，且两轮共识向量均有效：[^auto]

| `BondsPenalty` 原值 | Auto 选择 | P | 新 B |
|---:|---|---:|---:|
| 65,534 | 本轮 | 0.8 | 约 0.5909 |
| 65,535 | 上轮 | 0.8 | 约 0.6923 |

两项 `β` 保留两位小数虽均显示 `1.00`，算出的更新率却相差约 `0.1014`，原因在于 `Auto` 分支严格检查底层 `u16` 整数是否恰好等于 `65,535`（显式指定 `Current` 或 `Previous` 则不受该相等判断影响），因此离线复算须保留原始整数及上一轮共识向量。

整条参考向量的非零校验先于逐格求差：例如选定 `Previous` 且上轮共识向量为 `[0, 0.2]` 时，整条向量非全零，首席矿工仍可以 `0` 作为动态基准；若上轮向量为全零 `[0, 0]`，即便本轮为 `[0.8, 0.2]`，整行也会整体回退至固定更新率。

[^auto]: 源码：[v602 的 Auto 选择条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1704-L1733)、[稀疏路径对照测试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L3756-L3819)、[选中的向量全零时的测试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L3821-L3920)。65,534 是本页为观察边界另设的数值。

## 缺项和零值

稀疏表只保存部分格子。按近似默认参数（上下界 `0.7 / 0.9`，`k = 10`）、旧 `B = 0.6` 对比三种情况：动态分支若本轮显式保留 `P = 0`，则 `d = 0.6`，新 `B ≈ 0.0923`；若本轮根本无该项，v602 动态分支只遍历本轮输入条目，不会写回这一格（整行为空时直接返回空行）；若整轮退回固定速率 `0.1`，两种情况都得到 `0.9 × 0.6 = 0.54`。不能把“根本没这一格”和“这一格明确给了 0”当成同一件事。[^sparse]

当某席位的削平上限 `C = 0` 时，插值后的 `P` 也可能直接从稀疏向量中剔除；若输入目标 UID 未按严格递增排列，生产代码仍保留兼容旧行为的查找分支，逐格复算应先核对 `P` 中是否仍保留该条目并以源码分支为准。

## 主网启用子网的参数分布

主网区块 9,805,628 上部分代表性子网的实测配置中，SN2 的上下界原值为 `6,554 / 65,534`、原始斜率为 `10`，按 v3.1.6 起的单位代入公式后 `k = 0.1`：当 `d` 从 0 变到 1 时，实际更新率 `a` 只从约 `53.87%` 变到 `56.12%`。只看 `alpha_low` 和 `alpha_high` 容易高估实际会用到的速率范围。

| 子网 | 结算分支 | 动态标志 | 上下界原值 | 斜率原值 |
|---|---|---|---|---:|
| SN2 | Yuma 3 | 开 | 6,554 / 65,534 | 10 |
| SN15 | Yuma 3 | 开 | 3,277 / 45,875 | 1,000 |
| SN96 | Yuma 3 | 开 | 45,875 / 58,982 | 1,000 |
| SN74 | Yuma 2 | 开，但该分支忽略 | 45,875 / 58,982 | 1,000 |

按[归档节点示例](parameters.md#子网实际采用的共识)额外读取 `AlphaValues`、`AlphaSigmoidSteepness`、`BondsPenalty` 和 `LiquidAlphaConsensusMode` 即可核对。这个区块的 144 个非根子网均为 Auto，β 原值均为 65,535；仅 6 个子网同时满足 Yuma 3 和动态标志开启。单查某个子网的配置可直接运行：

```bash
btcli query subnet-hyperparameters --netuid 2 --json
```

## 来源

- 官方：[Consensus-based weights 博客](https://blog.bittensor.com/consensus-based-weights-1c5bbb4e029b)、[Liquid Alpha 工作论文](https://learnbittensor.org/assets/liquid_alpha_weight_copying_b7fcab533907ba4e.pdf)、[v3.1.0 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.1.0)、[V446 发布页](https://www.bittensor.com/releases/v446-upgrade)
- 源码：[`v602` `pallets/subtensor/src/epoch/run_epoch.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs)、[`math.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs)

[^old]: 源码：[v1.1.4 的分位数计算](https://github.com/RaoFoundation/subtensor/blob/v1.1.4/pallets/subtensor/src/epoch/run_epoch.rs#L1157-L1213)、[v3.0.0 的旧分支](https://github.com/RaoFoundation/subtensor/blob/v3.0.0/pallets/subtensor/src/epoch/run_epoch.rs#L1131-L1189)、[v3.1.0 的两条路径](https://github.com/RaoFoundation/subtensor/blob/v3.1.0/pallets/subtensor/src/epoch/run_epoch.rs#L635-L717)、[v3.1.5 斜率原值](https://github.com/RaoFoundation/subtensor/blob/v3.1.5/pallets/subtensor/src/epoch/run_epoch.rs#L1285-L1301)、[v3.1.6 除以 100](https://github.com/RaoFoundation/subtensor/blob/v3.1.6/pallets/subtensor/src/epoch/run_epoch.rs#L1294-L1308)。官方：[v3.1.0 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.1.0)、[Liquid Alpha 工作论文](https://learnbittensor.org/assets/liquid_alpha_weight_copying_b7fcab533907ba4e.pdf)。
[^mode]: 官方：[v446 发布说明](https://www.bittensor.com/releases/v446-upgrade)。源码：[参考向量及回退顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1704-L1733)、[空向量处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1578-L1599)。
[^sigmoid]: 源码：[两种差值与曲线](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1870-L1909)、[参数换算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/utils/misc.rs#L909-L925)。
[^sparse]: 源码：[固定更新的两次累加](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L1407-L1467)、[动态更新遍历的条目](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1644-L1701)、[稀疏削平](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L921-L945)。
