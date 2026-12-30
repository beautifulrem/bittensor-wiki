<script setup lang="ts">
import MoveLab from "../.vitepress/theme/MoveLab.vue"
</script>

# Yuma 3 的分红

> **状态**：现行，v3.1.0 于 2025-05-28 发布。v602 新建子网默认开启
> **核对**：v3.1.0、v602 的稀疏结算分支及主网区块 9,805,628
> **相关**：[Yuma 总览](yuma.md)、[Yuma 2](yuma-2.md)、[Liquid Alpha](liquid-alpha.md)

**Yuma 3**（`v3.1.0` 起引入，`v602` 新建子网默认启用）将历史评分平滑与当期质押加权拆分为前后两步：链上为每对（验证者，矿工）独立维护未乘质押的评分指数移动平均值 `B`，仅在结算分红的末步才乘以当轮有效质押占比。与把历史质押一并写入债券份额的 [Yuma 2](yuma-2.md) 不同，验证者之间的质押迁移无需等待多轮平滑，当轮分红即足额反映新质押占比。[^release]

## 同一笔质押移动

只考虑一名有得分的矿工。两位验证者均有许可且活跃，过去和现在都投满分。质押从对半变成甲占 75%、乙占 25%，固定更新率取 10%。

<MoveLab />

第 2 版的计算是 `90% × 50% + 10% × 75% = 52.5%`。第 3 版里，甲乙保存的分数原本相等，新票又一样，平滑后仍然相等：两席各占半列，再分别乘 0.75、0.25，得到 0.375、0.125；两数之和为 0.5，归一化后正好是 75% 和 25%。

## 逐对评分平滑值 B 的存储与归一化

链为每一对验证者和矿工保留一格 0 至 1 的值 `B`，记录经惩罚系数调整后的评分平滑值。固定更新率且目标矿工席位未更替时，递推关系为：[^code]

```text
本轮输入 P = (1 − β) × 原始权重 + β × 削平后权重
量化前的新 B = (1 − a) × 旧 B + a × P
临时份额 N = 新 B / 这一列所有新 B 的合计      （仅列和 > 0 时做除法）
个人得分 = 本轮有效质押占比 × Σ(该行 N × 对应矿工的奖励份额)
个人分红比例 = 个人得分 / 全部个人得分之和  （仅总分 > 0 时做除法）
```

两版都会在求分红时按列归一化，区别在于第 3 版仅在临时副本上求归一化份额 `N`，写回链上存储的仍是未归一化的平滑评分 `B`。因此两名眼下各自仅有一名支持者的矿工，其历史记录可以分别保持在 `0.01` 与 `0.8`；新验证者下一轮向二者投出相同权重时，在低基数列中将立即取得更高占比。

## 三席验证者的分红逐格复算

继续用[总览的三位验证者和两名矿工](yuma.md#三验证者单轮截断算例)。旧 B 为零，β = 1，a = 0.1，Liquid Alpha 关闭。A、B 占矿工预算的比例仍是 10/43 和 33/43。

| 验证者 | P（A，B） | 第一次写入的 B | 按列归一后的 N |
|---|---|---|---|
| 甲 | 0.2，0.8 | 0.02，0.08 | 1/3，8/17 |
| 乙 | 0.2，0.8 | 0.02，0.08 | 1/3，8/17 |
| 丙 | 0.2，0.1 | 0.02，0.01 | 1/3，1/17 |

例如 A 列合计 0.06，三席各占三分之一。B 列合计 0.17，甲的 0.08 占其中的 8/17。现在把两列加起来算甲对两名矿工的贡献，再乘甲的质押占比。

```text
甲的贡献 = (1/3) × (10/43) + (8/17) × (33/43) ≈ 0.438668
甲的得分 = 0.438668 × 0.50 ≈ 0.219334
```

| 验证者 | 贡献 | 有效质押占比 | 得分 | Yuma 3 分红 | 同一输入下 Yuma 2 分红 |
|---|---:|---:|---:|---:|---:|
| 甲 | 0.438668 | 50% | 0.219334 | 58.42% | 58.14% |
| 乙 | 0.438668 | 30% | 0.131601 | 35.05% | 34.88% |
| 丙 | 0.122663 | 20% | 0.024533 | 6.53% | 6.98% |

甲、乙单位评分贡献相同，乘以各自质押占比后分红比恰为 `5∶3`（末列对照推导见 [Yuma 2](yuma-2.md#第三步按矿工激励汇总验证者分红)）。在无历史首轮静态权重下两版分红十分接近，但在带有稳态历史的质押突变轮次中会出现显著分叉。

### 丙质押升至 50% 当轮的分红核算

沿用与[第 2 版](yuma-2.md#丙质押升至-50-当轮的分红核算)完全相同的历史与当轮新票（固定更新率 `a = 0.1`、`β = 1` 且旧记录已达稳态）：此前丙仅占 20% 质押，投给 A 的 0.9 长期被削至 0.2；当轮丙质押升至 50% 后，A 的共识上限随之升至 0.9、B 维持 0.8，两名矿工的激励份额变为 55% 与 45%。[^code]

| 记录 | 甲 | 乙 | 丙 | 新的列和 |
|---|---:|---:|---:|---:|
| A 的旧 B | 0.2 | 0.2 | 0.2 | |
| A 的新 B | 0.2 | 0.2 | 0.9 × 0.2 + 0.1 × 0.9 = 0.27 | 0.67 |
| B 的新旧 B | 0.8 | 0.8 | 0.1 | 1.7 |

丙先从两列取得 `0.55 × 0.27/0.67 + 0.45 × 0.1/1.7 ≈ 0.248112` 的贡献，甲和乙各得 `0.55 × 0.2/0.67 + 0.45 × 0.8/1.7 ≈ 0.375944`（三席贡献之和为 1，此时尚未乘入新质押）：

| 验证者 | 贡献乘本轮质押 | 再除以三席得分之和 0.312028 |
|---|---:|---:|
| 甲 | 0.375944 × 0.20 ≈ 0.075189 | 24.10% |
| 乙 | 0.375944 × 0.30 ≈ 0.112783 | 36.15% |
| 丙 | 0.248112 × 0.50 ≈ 0.124056 | **39.76%** |

丙的平滑贡献最小，乘上新迁入的 `50%` 质押后反而拿到全组最高分红（`39.76%`，远高于第 2 版的 `16.13%`），原因在于第 3 版让当轮新质押即时乘入两列历史平滑值；该比例仍低于 `50%`，是因为丙在 B 列历史均值仅 `0.1`，且 A 列单轮仅弥合了新旧评分差的一成（表中各行独立四舍五入）。

## 单轮改投无激励矿工后的六轮分红追踪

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

第三轮开始时，三席对 A 的历史记录同为 `0.049375`：甲、乙本轮继续给分，更新后各得 `0.975 × 0.049375 + 0.025 = 0.073140625`，未给分的丙则衰减为 `0.975 × 0.049375 = 0.048140625`。由于全组只有 A 产生矿工激励，A 列的列和在最终归一化时可直接约去，由此得：

```text
丙的得分占比 = 0.34 × 0.048140625
             ÷ (0.66 × 0.073140625 + 0.34 × 0.048140625)
             ≈ 25.32%
```

新票权重仅占 `2.5%`，当轮分红却骤降约 `8.68` 个百分点，原因在于前两轮累积的旧记录基数尚浅（`0.025` 相对有限历史占比偏高）。若三席此前已长期满分支持 A、历史平滑值接近 `1`，同样单轮改投一次后丙的分红占比仍有 `0.34 × 0.975 ÷ (0.66 + 0.34 × 0.975) ≈ 33.43%`；跨子网评估改票损耗须同时核对更新率与历史累积厚度。

记录按实数递推，分红与上游测试的目标值对照。测试辅助函数核对分红的容差为 0.001；它读取 bonds 时对每行目标值执行 `skip(3)`，而这组样例每行恰好只有三项，跳过后没有剩余项可比较，因此不能声称测试已逐格断言了这三列记录。[^assert]

## 超额惩罚系数 β 对早期独立高分记录的门控

设将矿工 A 换成刚注册入网的新节点：占 20% 质押的验证者丙率先给出 `0.9` 高分，其余两席均给 `0`，此时 A 列的共识上限为 `0`、当轮矿工激励为零；丙能否提前在历史矩阵中攒下早期评分记录，完全由惩罚系数 `β` 决定：

| 设定 | 丙对 A 的 P | 固定 a = 0.1、旧 B = 0 时写回 |
|---|---:|---:|
| β = 1 | 0 | 0 |
| β = 0.5 | 0.45 | 0.045 |
| β = 0 | 0.9 | 0.09 |

第二、三行是对照实验。区块 9,805,628 上，144 个非根子网的 `BondsPenalty` 都是 65,535，即 β = 1。若旧 B 为零且本轮输入也为零，即使开启 Liquid Alpha 把更新率调得再高，也不能建立正记录（已有非零 B 遇到显式零输入仍可保留衰减后的残值）。若 A 已有非零共识上限，较早给分的验证者仍可能比后续跟票者先行积累记录。

## 连续停投时的评分衰减

假设某个矿工的两格旧记录分别为 0.8 和 0.2，固定更新率 0.1。两席验证者都不再支持它，一轮后原值变为 0.72 和 0.18，比例仍为 80% 和 20%。连续十轮后，合计缩到原来的 `0.9¹⁰ ≈ 34.87%`。新支持者此时加入，会面对较小的历史总量。这和[第 2 版归一后保持旧份额](yuma-2.md#第二步历史债券的指数移动平均)不同。

这个推导要求旧列有效且走固定速率。动态速率的稀疏分支只处理本轮仍存在的项，见 [Liquid Alpha](liquid-alpha.md#缺项和零值)。新矿工换入、失去许可和触发重置也会使历史中断。

## 矿工换模型与验证者失去许可

把历史份额矩阵视作“验证者排成行、矿工排成列”，三类清理事件分别按列或按行清除旧记录：

| 触发条件 | 清理对象 | 不受影响的部分与参数默认 |
|---|---|---|
| 矿工提交带 `ResetBondsFlag` 的普通元数据承诺 | 清除该子网各机制下指向该目标 UID 的整列 `Bonds` | 仅在开启 `BondsResetOn`（新建子网默认关闭）的 Yuma 子网生效，两版 Yuma 通用；不清空已有权重，频道承诺禁用此标志[^reset] |
| 验证者在结算后失去下一轮 `ValidatorPermit` | 清除该验证者名下的整行历史 `Bonds` | 其他验证者给该 UID 打分所累积的那一列不受影响[^write] |
| 某席位 UID 被淘汰并换入新矿工 | 结算时过滤掉注册块晚于上次 Yuma 结算块 `L`（`registered ≥ L + 1`）的旧列 | 缺少 `L` 时依次回退上次机制结算块加 1 或当前块减 `tempo`；核对跨轮矩阵不能只对比 UID 数字 |

## 版本与开关

### 由 Yuma 2 切换至 Yuma 3 首轮的旧存储读取差异

从[第 2 版的存储示例](yuma-2.md#同一个链上读数的两种解释)取出 A 列的整数 `[65535, 39321, 26214]`。假设中间没有重置、席位易手或失去许可，本轮三席写入的 P 都是 0.2，有效质押为 50%、30%、20%，固定更新率 10%。[^code]

| 步骤 | 继续用第 2 版 | 这一轮切到第 3 版 |
|---|---|---|
| 读回旧列 | 除以列和，得 0.5、0.3、0.2 | 除以 65,535，得 1、0.6、0.4 |
| 本轮输入 | 乘质押后按列归一，得 0.5、0.3、0.2 | 直接用 0.2、0.2、0.2 |
| 混合后 | 0.5、0.3、0.2 | 0.92、0.56、0.38 |
| 求贡献时的临时份额 | 50%、30%、20% | 除以 1.86，约 49.46%、30.11%、20.43% |

末行比例仅反映三席验证者在矿工 A 单列上的相对份额；换算最终写回的 `Dividends` 时，还须先乘上 A 在矿工奖励表中的占比、合并其余矿工列，并在第 3 版末尾再乘各席当轮有效质押后重新归一化。

### 存储默认值与注册写入值

`v3.1.0`（2025-05-28）引入了按子网切换的开关：现行新子网注册流程会将 `Yuma3On` 显式初始化为 `true`，而链上存储项缺失时的默认回退值仍为 `false`。核查存量子网时应直接读取目标区块上的[实际共识配置](parameters.md#子网实际采用的共识)。

## 来源

- 官方：[v3.1.0 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.1.0)、[Yuma 3 迁移指南](https://docs.learnbittensor.org/learn/yuma3-migration-guide)、[`yuma3_enabled` 参数文档](https://www.bittensor.com/docs/hyperparameters/yuma3-enabled)
- 源码：[PR #1593](https://github.com/RaoFoundation/subtensor/pull/1593)、[`v602` `pallets/subtensor/src/epoch/run_epoch.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs)、[`tests/epoch.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs)

[^six]: 源码：[v602 测试场景的 β 与更新率](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L2752-L2810)、[六轮输入和预期分红](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L3259-L3345)。测试取值与主网快照不同。
[^assert]: 源码：[比较函数的两段循环](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L2825-L2851)、[目标矩阵每行的长度](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L3274-L3305)。容差按比例计，0.001 相当于 0.1 个百分点。
[^release]: 官方：[v3.1.0 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.1.0)、[最初的 PR #1593](https://github.com/RaoFoundation/subtensor/pull/1593)、[迁移指南](https://docs.learnbittensor.org/learn/yuma3-migration-guide)。源码：[首次发布的两个分支](https://github.com/RaoFoundation/subtensor/blob/v3.1.0/pallets/subtensor/src/epoch/run_epoch.rs#L635-L717)。
[^code]: 源码：[读取固定比例的 bonds](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1448-L1458)、[分红前才乘有效质押](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1025-L1078)、[固定系数 EMA](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L1407-L1467)。例子按实数计算，存储时会量化。
[^reset]: 源码：[元数据承诺钩子](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1410-L1433)、[普通承诺标志与频道拒绝](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/lib.rs#L581-L592)及[`#L1059-L1086`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/commitments/src/lib.rs#L1059-L1086)、[按目标列清理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1948-L1989)。
[^write]: 源码：[清除失去许可的行](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1284-L1302)、[写回](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L144-L154)、[旧记录截止块](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L644-L654)、[存储回退默认值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L1625-L1628)及[`#L3417-L3420`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L3417-L3420)、[注册赋值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L569-L582)。
