# Yuma 3：先记评分，分红时再乘质押

> **状态**：现行，v3.1.0 于 2025-05-28 发布。v602 新建子网默认开启
> **核对**：v3.1.0、v602 的稀疏结算分支及主网区块 9,805,628
> **相关**：[Yuma 总览](yuma.md)、[Yuma 2](yuma-2.md)、[Liquid Alpha](liquid-alpha.md)

假设两个人一直给同一个矿工打满分。昨天两人的质押一样多，今天大部分质押转到了甲名下。甲要等几轮才能按新的质押比例分红？

第 2 版把当时的质押写进历史份额，新质押要逐轮反映进去。第 3 版先记录两人各自给了多少分，算分红时才乘现在的有效质押。在这个特例里，甲这一轮就会按新比例拿到分红。[^release]

## 同一笔质押移动

只考虑一名有得分的矿工。两位验证者均有许可且活跃，过去和现在都投满分。质押从对半变成甲占 75%、乙占 25%，固定更新率取 10%。

<figure class="diagram bars">
  <strong>移动后第一轮，甲占验证者分红的比例</strong>
  <div><span>移动前</span><i style="--size: 50%" aria-hidden="true"></i><b>50%</b></div>
  <div><span>Yuma 2</span><i style="--size: 52.5%" aria-hidden="true"></i><b>52.5%</b></div>
  <div><span>Yuma 3</span><i style="--size: 75%" aria-hidden="true"></i><b>75%</b></div>
  <figcaption>教学算例。两位验证者给分相同，只有质押变了。若历史评分也不同，不能直接按质押比例分红。</figcaption>
</figure>

第 2 版的计算是 `90% × 50% + 10% × 75% = 52.5%`。第 3 版里，甲乙保存的分数原本相等，新票又一样，平滑后仍然相等。两人各得半列，再分别乘 0.75、0.25，得到 0.375、0.125。两数之和为 0.5，归一化后正好是 75% 和 25%。

## 第 3 版保存什么

对于每一对验证者和矿工，链保留一格 0 至 1 之间的值 `B`。它记录经过惩罚系数调整的评分随时间怎样变化。下式先假设固定更新率、没有换人。[^code]

```text
本轮输入 P = (1 − β) × 原始权重 + β × 削平后权重
量化前的新 B = (1 − a) × 旧 B + a × P
临时份额 N = 新 B / 这一列所有新 B 的合计      （仅列和 > 0 时做除法）
个人得分 = 本轮有效质押占比 × Σ(该行 N × 对应矿工的奖励份额)
个人分红比例 = 个人得分 / 全部个人得分之和  （仅总分 > 0 时做除法）
```

两版都会在求分红时按列归一化。第 3 版特地复制一份 B 来算 N，存回去的是 B 本身。这样一来，两个矿工即使眼下各只有一个支持者，其历史记录也能分别是 0.01 和 0.8。下一位验证者给它们同样的票，在前一列里会占更大的比例。

## 三个人的分红逐格复算

继续用[总览的三位验证者和两名矿工](yuma.md#数字例子)。旧 B 为零，β = 1，a = 0.1，Liquid Alpha 关闭。A、B 占矿工预算的比例仍是 10/43 和 33/43。

| 验证者 | P（A，B） | 第一次写入的 B | 按列归一后的 N |
|---|---|---|---|
| 甲 | 0.2，0.8 | 0.02，0.08 | 1/3，8/17 |
| 乙 | 0.2，0.8 | 0.02，0.08 | 1/3，8/17 |
| 丙 | 0.2，0.1 | 0.02，0.01 | 1/3，1/17 |

例如 A 列合计 0.06，三个人各占三分之一。B 列合计 0.17，甲的 0.08 占其中的 8/17。现在把两列加起来算甲对两名矿工的贡献，再乘甲的质押占比。

```text
甲的贡献 = (1/3) × (10/43) + (8/17) × (33/43) ≈ 0.438668
甲的得分 = 0.438668 × 0.50 ≈ 0.219334
```

| 验证者 | 贡献 | 有效质押占比 | 得分 | Yuma 3 分红 | 同一输入下 Yuma 2 分红 |
|---|---:|---:|---:|---:|---:|
| 甲 | 0.438668 | 50% | 0.219334 | 58.42% | 58.14% |
| 乙 | 0.438668 | 30% | 0.131601 | 35.05% | 34.88% |
| 丙 | 0.122663 | 20% | 0.024533 | 6.53% | 6.98% |

甲乙的贡献相同，但甲有更多质押，因此得分之比是 5 比 3。最后一列的详细过程见 [Yuma 2](yuma-2.md#第三步算到每个人)。本例两版分红很接近，前面质押突变的例子差距却很大。差异要结合历史看。

## 一轮改票，六轮分红

v602 的 `test_yuma_3_liquid_alpha_disabled` 设了三名验证者，质押占比为 33%、33%、34%。前两轮都把整票给 A。第三轮只有丙把整票改给 B，第四轮起又投回 A。这个测试关闭动态速率，`bonds_moving_avg = 975,000`，新票只占 2.5%。另一个关键设置是 β = 0，允许把超过共识的分数写入记录。[^six]

甲乙始终有 66% 的质押给 A 满分，B 最多只有 34% 支持。每轮矿工奖励全给 A。丙投给 B 的那一票可以留下记录，但 B 没分到矿工预算，这一列也就没有分红贡献。

| 轮次 | 丙投给 | 甲或乙对 A 的记录 | 丙对 A 的记录 | 丙对 B 的记录 | 丙的分红占比 |
|---:|---|---:|---:|---:|---:|
| 1 | A | 0.0250 | 0.0250 | 0 | 34.00% |
| 2 | A | 0.0494 | 0.0494 | 0 | 34.00% |
| 3 | B | 0.0731 | 0.0481 | 0.0250 | 25.32% |
| 4 | A | 0.0963 | 0.0719 | 0.0244 | 27.79% |
| 5 | A | 0.1189 | 0.0951 | 0.0238 | 29.19% |
| 6 | A | 0.1409 | 0.1178 | 0.0232 | 30.09% |

第三轮开始时，三人对 A 的记录都是 0.049375。甲乙更新后各有 `0.975 × 0.049375 + 0.025 = 0.073140625`。丙没有新支持，剩 `0.975 × 0.049375 = 0.048140625`。因为只有 A 贡献分红，A 的列和在最后归一化时可以约掉。于是

```text
丙的得分占比 = 0.34 × 0.048140625
             ÷ (0.66 × 0.073140625 + 0.34 × 0.048140625)
             ≈ 25.32%
```

新票只占 2.5%，分红却一下少了约 8.68 个百分点。此时旧记录只积累了两轮，0.025 相对旧值很大。若三人此前已经长期满分支持 A，旧值接近 1，同样改投一次，丙的占比约为 `0.34 × 0.975 ÷ (0.66 + 0.34 × 0.975) ≈ 33.43%`。比较两个子网时，只看更新率解释不了改票代价。

**怎样核对这张表。** 上表记录按实数递推，分红与上游测试的目标值对照。测试辅助函数会核对分红，容差为 0.001。它读取 bonds 时对每行目标值执行 `skip(3)`，而这组样例每行恰好只有三项，跳过后没有剩余项可以比较。因此不能声称测试已经逐格验证了这三列记录。[^assert]

## 少数人先发现好矿工

把 A 换成一名刚入网的矿工。丙占 20% 质押，率先给它 0.9，另外两人给 0。A 的共识上限为 0，当轮拿不到矿工奖励。丙能否先累积记录，取决于 β。

| 设定 | 丙对 A 的 P | 固定 a = 0.1、旧 B = 0 时写回 |
|---|---:|---:|
| β = 1 | 0 | 0 |
| β = 0.5 | 0.45 | 0.045 |
| β = 0 | 0.9 | 0.09 |

第二、三行是对照实验。区块 9,805,628 上，144 个非根子网的 `BondsPenalty` 都是 65,535，即 β = 1。若旧 B 为零且本轮输入也为零，即使开启 Liquid Alpha 把更新率调得再高，也不能建立正记录（已有非零 B 遇到显式零输入仍可保留衰减后的残值）。若 A 已有非零共识上限，较早给分的人仍可能比后来才投票的人先积累记录。

## 没有新票时

假设某个矿工的两格旧记录分别为 0.8 和 0.2，固定更新率 0.1。两人都不再支持它，一轮后原值变为 0.72 和 0.18，比例仍为 80% 和 20%。连续十轮后，合计缩到原来的 `0.9¹⁰ ≈ 34.87%`。新支持者此时加入，会面对较小的历史总量。这和[第 2 版归一后保持旧份额](yuma-2.md#第二步历史怎样进入本轮)不同。

这个推导要求旧列有效且走固定速率。动态速率的稀疏分支只处理本轮仍存在的项，见 [Liquid Alpha](liquid-alpha.md#缺项和零值)。新矿工换入、失去许可和触发重置也会使历史中断。

## 矿工换模型与验证者失去许可

两种清理动作方向相反。把表想成验证者排成行、矿工排成列。

- **带重置标志时清一列。** 链不会自动检测矿工有没有换模型。在已开启 `BondsResetOn` 的 Yuma 子网，只有普通元数据承诺显式带上 `ResetBondsFlag`，才会清除各验证者对该目标 UID 在各套机制下的 bonds 列（不顺带清空已有权重评分，且频道型承诺拒绝此标志）。这个开关对两版 Yuma 都适用。[^reset]
- **失去许可时清一行。** 算完新许可，不再具有许可的验证者不保留自己的历史行。它作为矿工被别人评分的那一列另算。[^write]

还有一种自然的清理。某个 UID 换了矿工，链优先取上一次成功的 Yuma 结算块 `L`，当目标注册块严格更晚（`registered ≥ L + 1`）时排除针对旧人的 bonds 列；缺少 `L` 时依次回退上次机制结算块加 1 或当前块减 tempo。仅比较两张表上的 UID 数字，可能把两个人当成同一个人。

## 版本与开关

### 切换后的第一笔旧账

从[第 2 版的存储示例](yuma-2.md#同一个链上读数的两种解释)取出 A 列的整数 `[65535, 39321, 26214]`。假设中间没有重置、换人或失去许可，本轮三人写入的 P 都是 0.2，有效质押为 50%、30%、20%，固定更新率 10%。[^code]

| 步骤 | 继续用第 2 版 | 这一轮切到第 3 版 |
|---|---|---|
| 读回旧列 | 除以列和，得 0.5、0.3、0.2 | 除以 65,535，得 1、0.6、0.4 |
| 本轮输入 | 乘质押后按列归一，得 0.5、0.3、0.2 | 直接用 0.2、0.2、0.2 |
| 混合后 | 0.5、0.3、0.2 | 0.92、0.56、0.38 |
| 求贡献时的临时份额 | 50%、30%、20% | 除以 1.86，约 49.46%、30.11%、20.43% |

最后一行只说明 A 这一列由谁分享。还要乘 A 在矿工表的份额，合并其余列。第 3 版还要再乘有效质押并归一化。拿临时份额去比最终的 `Dividends` 会漏掉这些步骤。

### 版本如何确认

2025-05-28 的 v3.1.0 发布说明给子网提供了切换选项。当前注册流程会把 `Yuma3On` 写成真，空存储项的回退值却为假。两个值说的是不同情况。查询一个已经存在的子网时，看它在目标区块的[实际配置](parameters.md#子网实际采用的共识)。

[^six]: 源码：[v602 测试场景的 β 与更新率](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L2752-L2810)、[六轮输入和预期分红](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L3259-L3345)。测试取值与主网快照不同。
[^assert]: 源码：[比较函数的两段循环](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L2825-L2851)、[目标矩阵每行的长度](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L3274-L3305)。容差按比例计，0.001 相当于 0.1 个百分点。
[^release]: 官方：[v3.1.0 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.1.0)、[最初的 PR #1593](https://github.com/RaoFoundation/subtensor/pull/1593)、[迁移指南](https://docs.learnbittensor.org/learn/yuma3-migration-guide)。源码：[首次发布的两个分支](https://github.com/RaoFoundation/subtensor/blob/v3.1.0/pallets/subtensor/src/epoch/run_epoch.rs#L635-L717)。
[^code]: 源码：[读取固定比例的 bonds](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1448-L1458)、[分红前才乘有效质押](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1025-L1078)、[固定系数 EMA](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L1407-L1467)。例子按实数计算，存储时会量化。
[^reset]: 源码：[元数据承诺钩子](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1410-L1433)、[普通承诺标志与频道拒绝](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/lib.rs#L581-L592)及[`#L1059-L1086`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/lib.rs#L1059-L1086)、[按目标列清理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1948-L1989)。
[^write]: 源码：[清除失去许可的行](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1284-L1302)、[写回](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L144-L154)、[旧记录截止块](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L644-L654)、[存储回退默认值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L1625-L1628)及[`#L3417-L3420`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L3417-L3420)、[注册赋值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L569-L582)。
