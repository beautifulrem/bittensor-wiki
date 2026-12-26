# Yuma 1 与早期共识

> **状态**：历史设计，v602 没有 Yuma 1 开关
> **核对**：早期论文、2023 年 3 月的两次代码记录、开发者回顾，2026-12-26
> **相关**：[Yuma 总览](../mechanisms/yuma.md)、[Yuma 2](../mechanisms/yuma-2.md)、[根网投票时代](root-voting.md)

甲把三分之一的票投给 X，乙把一半投给 Y。Y 的票面分数更高，但甲背后的质押更多。早期 Bittensor 尝试把两个问题分开算：一名矿工得了多少分，有多大比例的质押愿意给它正分。

## “第一代”的证据边界

Learn Bittensor 的[版本回顾](https://github.com/latent-to/developer-docs/blob/56d2daafe097d9e266fab9a3b2ee53fa2b0e5027/docs/learn/yc3-blog.md#L25-L54)明确称第一代为 Yuma Consensus V1。它说，验证奖励取决于质押与共识权重，小验证者容易受取整影响，先发现好矿工的人也很难凭早期判断持续获得额外回报。回顾没有给出 V1 唯一的公式、运行时编号或启停区块。

所以本页按证据分三层讲。先用早期论文理解“广泛支持”，再看历史代码如何修正过高评分，最后看明确标为 YUMA1 的模拟器如何分红。三份材料解决的问题不同，不能把它们拼成一套曾经同时在主网上执行的算法。

## 早期论文如何给分

在《Incentivizing Intelligence》第 4 页，作者用非零评分建立信任关系。把评分者的质押份额记作 `S`，给矿工的分数记作 `W`，每行分数合计为 1。只看矿工 X 这一列：[^paper]

1. **排名分 R**。把每个人给 X 的分数乘以他的质押份额后相加。分数高低在这里起作用。
2. **支持度 T**。把所有给 X 正分的人的质押份额相加。同一人投 0.01 和投 1，在这一步贡献相同。
3. **共识系数 C**。用一条 S 形曲线把支持度压到 0 至 1 之间。接近门槛时，增加支持者的作用最明显。
4. **矿工奖励**。论文公式先得到 `I = R × C`；为便于跨代比较，下例再按历史代码的做法除以全体矿工得分之和，换算成相加为 100% 的比例。

### 同分，支持面不同

以下是教学例子。甲占 60% 质押，给 X 三分之一、Z 三分之二。乙占 40%，给 Y、Z 各一半。X 与 Y 都得到 0.2 分，支持度却分别是 0.6 和 0.4。

<figure>

![甲占六成质押，给 X 和 Z 投票。乙占四成，给 Y 和 Z 投票。X 与 Y 的排名分相同，Z 同时得到两人支持。](../assets/yuma-trust.svg)

<figcaption>箭头旁是各自分出去的权重。矿工旁的百分比只数支持者的质押，不再乘票面权重。</figcaption>
</figure>

为方便手算，取门槛 0.5、斜率参数 10，使用历史代码中的函数形式 `C = 1 / (1 + exp(−10 × (T − 0.5)))`。这两个数是本例设定。[^sigmoid]

| 矿工 | R 的计算 | T | C | R × C | 占矿工奖励 |
|---|---|---:|---:|---:|---:|
| X | 0.6 × 1/3 | 0.6 | 0.7311 | 0.1462 | 18.37% |
| Y | 0.4 × 1/2 | 0.4 | 0.2689 | 0.0538 | 6.76% |
| Z | 0.6 × 2/3 + 0.4 × 1/2 | 1 | 0.9933 | 0.5960 | 74.87% |

X 和 Y 同分，X 得到的奖励约为 Y 的 2.72 倍。门槛以下的 Y 仍有奖励，因为这条曲线是连续的。原论文图 4 讨论更极端的情况，两组人只给自己组内投票。此时每组矿工能得到的支持度最多就是本组的质押比例。

这也露出一个问题。如果甲从给 Z 的分数里匀出极小的一点投给 Y，Y 的排名分几乎没变，按论文的非零定义，支持度却会从 0.4 变成 1。怎样区别真支持和象征性地投一票，成为后续设计的重点。

### 一张极小的票能改变多少

把“极小的一点”定为 0.001。甲给 X 的分数不变，给 Y 的分数从 0 变成 0.001，给 Z 的分数相应减少 0.001。沿用上面的论文模型和教学参数，只对 Y 这一列做两次乘法。

| 读数 | 原来 | 调整后 |
|---|---:|---:|
| 排名分 R | 0.2 | 0.2 + 0.6 × 0.001 = 0.2006 |
| 支持度 T | 0.4 | 0.4 + 0.6 = 1 |
| 共识系数 C | 0.2689 | 0.9933 |
| 归一化之前的 R × C | 0.0538 | 0.1993 |

排名分只涨了 0.3%，乘积却变成约 3.70 倍。原因在于同一张票在 R 中只计 0.0006，在 T 中却计入了甲的全部质押。要换算成预算占比，还得把 Z 更新后的乘积也放回分母。

再单独看 3 月 2 日实现的支持度筛选。假设有 5 个席位，最低分数约为 `0.1 ÷ 6 = 0.0167`。0.001 过不了这一关。即使这张票还参与排名分计算，也不能按上表给支持度加 0.6。[^early]

## 2023 年 3 月的两种实现

### 3 月 2 日代码里的迭代削平

在提交 `79cc5e859` 中，正分还要达到 `0.1 / (席位数 + 1)` 才计入支持度。算排名分之前，代码还能先把异常高分往下拉，最多执行三次削平。每次都用刚改完的分数重新计算上限。[^early]

借用[总览的三位验证者](../mechanisms/yuma.md#数字例子)，假设全网正质押都在这三名活跃且有许可的验证者手中，占比为 0.5、0.3、0.2，给 A 的分数为 0.2、0.2、0.9。只看这一列，先不算支持度。

```text
每人对排名分的贡献 = S × W                → 0.10、0.06、0.18
本轮上限 = Σ(S × W × W) / Σ(S × W)      → 0.194 / 0.34 ≈ 0.5706
削平一次后的分数 = min(原分数, 本轮上限)  → 0.2、0.2、0.5706
```

给分越高，在计算上限时自己的发言权也越大。第三位只有两成质押，却占了本列排名分的 0.18/0.34，超过一半。再算一次时，这个人的影响才会减小。《Stake-Based Consensus for Utility Scoring》第 1.4 节和图 6（Iterative weight correction）也研究了这样的重复削平。论文网址里的 `consensus_v2` 不能用来判断今天某个子网跑的是哪条代码路径。[^iteration]

把丙的当前票记作 `x`。另外两人都投 0.2，合计占 80%，所以每次重算只需代入 `(0.032 + 0.2 × x²) ÷ (0.16 + 0.2 × x)`。假设当时参数允许削平三次，按实数连续算，表中只对展示值舍入。

| 已削平次数 | 丙当前的票 | 此时 A 的排名分 | 重算出的上限 | 接下来的动作 |
|---:|---:|---:|---:|---|
| 0 | 0.9000 | 0.3400 | 0.5706 | 第一次削平 |
| 1 | 0.5706 | 0.2741 | 0.3543 | 第二次削平 |
| 2 | 0.3543 | 0.2309 | 0.2474 | 第三次削平 |
| 3 | 0.2474 | 0.2095 | 0.2112 | 只记录上限 |

最后一次循环仍然求上限，但 `i < weight_cuts` 已不成立。用 0.2112 替代丙最后的票，会平白多削一次。这个差别还会传到下一步的排名分。[^early]

### 3 月 10 日代码里的加权中位数

提交 `77d15478b` 改成按质押找中位数，再削平一次。用上面同一组数，只有 20% 质押支持 0.9，够到约一半支持的最高分是 0.2，第三位的高分直接削到 0.2。对矿工的奖励也改为把削平后的加权和直接归一化。[^median]

两份历史代码都已有 bonds 与指数移动平均（EMA）。因此“第二代引入 EMA”只适合概括某些模型的差异，不能当作首次部署 EMA 的日期。上面两个日期是代码提交日。

## 明确叫 YUMA1 的分红模拟

第三方 `yuma-simulation` 把 `YUMA1` 交给 `YumaRust`，把 `YUMA2` 交给 `Yuma`。在这个固定版本中关闭动态系数时，前者给当轮新记录的系数为 1。可以用它隔离出“只看当轮”的效果。[^sim]

假设只有一名矿工，两位验证者都给满分。上一轮两人各有一半记录，这一轮质押变成 75% 和 25%。

| 计算 | 甲 | 乙 |
|---|---:|---:|
| 当轮记录按质押分配 | 75% | 25% |
| 模拟器的 YUMA1，全部采用新记录 | 75% | 25% |
| 改用 10% 新记录，保留 90% 旧记录 | 52.5% | 47.5% |

若甲刚发现好矿工，下一轮所有人都跟上，只看当轮的办法很快就分不出谁先发现。保存历史能保住一部分先前判断，也会让跟不上变化的人继续靠旧记录分红。这就是[经典 Yuma 2](../mechanisms/yuma-2.md)要处理的取舍。

这组数有一个容易误判的巧合。[Yuma 3 的同分算例](../mechanisms/yuma-3.md#同一笔质押移动)也给甲 75%。模拟器在这个设定下直接丢掉旧记录，第 3 版则保留了两人相同的历史评分，最后乘上各自的新质押。仅凭一轮 75% 的付款结果无法判断算法。核对历史材料，还需要能对应同一时期的代码、参数与生效区块。[^review]

[^review]: 官方：[Yuma 三代回顾](https://guides.learnbittensor.org/learn/yc3-blog#the-limitations-of-earlier-versions)只概述早期局限。另见[白皮书的非零连接定义](https://opentensor.ai/whitepaper)。历史版本与部署映射仍列在[未核实清单](../reference/unverified.md)。

[^paper]: 原始论文：[Incentivizing Intelligence: The Bittensor Approach，第 4 页公式 1–3 和图 4](https://www.bittensor.com/pdfs/academia/NeurIPS_DAO_Workshop_2022_3_3.pdf#page=4)。配图和数字为本页另设的例子。
[^sigmoid]: 源码：[2023-03-02 的 sigmoid_safe](https://github.com/RaoFoundation/subtensor/blob/79cc5e859601ea8e22035e12f6f9ec7df0dfbe76/pallets/subtensor/src/math.rs#L77-L86)。
[^early]: 源码：[旧版逐轮削平、支持度、奖励与 EMA](https://github.com/RaoFoundation/subtensor/blob/79cc5e859601ea8e22035e12f6f9ec7df0dfbe76/pallets/subtensor/src/epoch.rs#L386-L476)、[支持度阈值](https://github.com/RaoFoundation/subtensor/blob/79cc5e859601ea8e22035e12f6f9ec7df0dfbe76/pallets/subtensor/src/math.rs#L507-L519)。
[^iteration]: 原始论文：[Stake-Based Consensus for Utility Scoring](https://www.bittensor.com/content/consensus_v2)，第 1.4 节与图 6。
[^median]: 源码：[2023-03-10 的稀疏中位数结算](https://github.com/RaoFoundation/subtensor/blob/77d15478bb6582e989b2915c0f57e4d3cf9f1ea8/pallets/subtensor/src/epoch.rs#L367-L391)、[当时已有的 EMA 分红](https://github.com/RaoFoundation/subtensor/blob/77d15478bb6582e989b2915c0f57e4d3cf9f1ea8/pallets/subtensor/src/epoch.rs#L410-L429)、[v0.0.1 的稀疏实现](https://github.com/RaoFoundation/subtensor/blob/v0.0.1/pallets/subtensor/src/epoch.rs#L414-L476)。
[^sim]: 三方，单一实现：[版本与函数对应](https://github.com/bittensor-church/yuma-simulation/blob/2b976fd5c850ccb4488fb20b3fa6937e80ac9145/src/yuma_simulation/_internal/simulation_utils.py#L289-L355)、[YumaRust 的系数和分红](https://github.com/bittensor-church/yuma-simulation/blob/2b976fd5c850ccb4488fb20b3fa6937e80ac9145/src/yuma_simulation/_internal/yumas.py#L200-L234)。该实现另有权重归一化和浮点近似，不能视为历史主网复刻。
