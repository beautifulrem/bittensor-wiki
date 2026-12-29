# Yuma 2 的分红

> **状态**：v602 的经典分支。子网选择 Yuma 且 `Yuma3On` 为关时使用
> **核对**：v602 稀疏结算代码（2026-12-26）
> **相关**：[Yuma 总览](yuma.md)、[Yuma 1 与早期共识](../history/yuma-1.md)、[Yuma 3](yuma-3.md)

**Yuma 2** 是 subtensor 的经典验证者分红结算分支（子网采用 Yuma 共识且 `Yuma3On` 关闭时生效）：运行时在每个结算轮次先将验证者经超额惩罚调整后的评分乘以当轮有效质押占比，按矿工列归一化并通过指数移动平均更新历史债券（`bonds`）矩阵，最后按各矿工当轮激励份额加权汇总出各验证者的分红比例。相较仅读取当轮评分的静态结算，早期识别高产出矿工并持续给分的验证者可在对应列内累积更高的历史分成权重。

此处所称的历史债券（**bond**）仅是链上状态矩阵中的记分权重，既不可在账户间转让，也无法按面值赎回代币：矩阵每列对应一名矿工、每行对应一席验证者，将单列数值除以该列总和，即可得出该矿工所贡献的验证者分红在各席验证者之间的分配比例。

## 从评分到记录

沿用[三位验证者给 A、B 评分的例子](yuma.md#数字例子)。用 `W` 表示归一化后的原始票，`H` 表示削平后的票。两种票分别有用途。

- 算矿工奖励始终用 `H`。
- 更新 bonds 用 `P = (1 − β) × W + β × H`。β 越大，超出共识的部分越难记入历史。[^penalty]

丙给 A 打 0.9，削平后为 0.2。β 取 0、0.5、1 时，写入计算的 P 分别是 0.9、0.55、0.2。甲乙给 A 的票都没被削平，三种情况下 P 都是 0.2。后续推导均取默认值 β = 1。

## 第一步：给每位矿工分出本轮支持份额

按验证者的有效质押占比 `S` 给每行加权。再逐列除以列和，得到本轮记录 `Δ`。甲、乙、丙的质押占比是 50%、30%、20%。

| 验证者 | 给 A 的 S × P | 给 B 的 S × P | A 列的 Δ | B 列的 Δ |
|---|---:|---:|---:|---:|
| 甲 | 0.10 | 0.40 | 1/2 | 20/33 |
| 乙 | 0.06 | 0.24 | 3/10 | 12/33 |
| 丙 | 0.04 | 0.02 | 1/5 | 1/33 |
| 合计 | 0.20 | 0.66 | 1 | 1 |

<figure class="diagram">
  <strong>验证者甲在矿工 A、B 两列质押加权支持量中的占比</strong>
  <b>给 A 的加权票合计 0.20</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 10" data-k="1"><i>甲<b>10/20</b></i></span>
    <span class="rest" style="flex-grow: 6" data-k="2"><i>乙<b>6/20</b></i></span>
    <span class="rest" style="flex-grow: 4" data-k="3"><i>丙<b>4/20</b></i></span>
  </div>
  <b>给 B 的加权票合计 0.66</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 40" data-k="1"><i>甲<b>40/66</b></i></span>
    <span class="rest" style="flex-grow: 24" data-k="2"><i>乙<b>24/66</b></i></span>
    <span class="rest thin" style="flex-grow: 2" data-k="3"><i></i>丙 2/66</span>
  </div>
  <figcaption>每列独立按本列加权票总和归一化，A 列分母为 0.20，B 列分母为 0.66。</figcaption>
</figure>

例如甲对 B 的 0.40 占全体 0.66 的 20/33。每列分别除以本列总支持量，即使是同一组三席验证者打分，A 列分母为 0.20、B 列为 0.66，甲在两列的份额加起来也能大于 1。

## 第二步：历史债券的指数移动平均 {#第二步历史怎样进入本轮}

读回旧记录，剔除已发生席位更替的矿工列，再将旧记录按列归一化。设新记录的更新率为 `a`，不计定点误差，计算顺序如下：[^classic]

```text
a = 1 − bonds_moving_avg / 1,000,000
混合值 = (1 − a) × 旧份额 + a × Δ
本轮有效记录 = 混合值 / 该列混合值之和
```

默认 `bonds_moving_avg = 900,000`，即旧值占 90%，新值占 10%。若上轮某列甲乙各一半，本轮支持份额变为 75% 和 25%，甲的新值是 `0.9 × 0.5 + 0.1 × 0.75 = 52.5%`。下一轮输入不变，甲升到 54.75%。这就是指数移动平均（EMA）。

### 连续二十二轮指数移动平均的收敛进度

让这两位验证者一直给同一个矿工打满分。甲离新目标还差 25 个百分点。每次更新只填平剩余差距的十分之一，所以第 `t` 轮后，甲的份额为 `75% − 25% × 0.9ᵗ`。这里要求新旧两列都已归一、持续有票、许可与矿工身份不变。[^tempo]

| 已更新轮数 | 剩余初始差距占比 | 甲的份额 | 按单轮 72 分钟折算耗时 |
|---:|---:|---:|---:|
| 0 | 100% | 50.00% | 起点 |
| 1 | 90% | 52.50% | 1 小时 12 分 |
| 7 | 47.83% | 63.04% | 8 小时 24 分 |
| 22 | 9.85% | 72.54% | 26 小时 24 分 |

至第 7 轮结算已追平逾半数初始差距，至第 22 轮追平约九成；表中轮数严格按实际执行了该子网结算的 `epoch` 次数计，普通出块或中途重复提交权重均不会额外触发 `0.9` 衰减，一旦子网结算顺延则现实耗时会相应拉长。

### 空列与停票

有两个容易算错的边界：当整列各格同乘一个常数后再除以整列总和时，该常数会在分子分母中相互约消：

| 旧列 | 本轮 Δ | 以 a = 0.1 混合 | 按列归一后的结果 |
|---|---|---|---|
| 全空 | 75% / 25% | 0.075 / 0.025 | 75% / 25%，首次建立就占满一列 |
| 80% / 20% | 全空 | 0.72 / 0.18 | 80% / 20%，旧比例不动 |
| 全空 | 全空 | 0 / 0 | 保持空列，不做除法 |

第二行解释了旧份额为什么能保留（以 `a < 1` 即 `bonds_moving_avg > 0`、原有验证许可和目标 UID 均未变化为前提；若 `bonds_moving_avg = 0` 则 `a = 1`，无新支持时整列归零）。假如矿工当轮的奖励份额也是零，这一列当轮不产生分红。但矿工以后恢复得分时，只要上述前提仍在，旧份额会再次起作用。所谓“冻结”指旧比例没有变化，不能据此推断矿工零产出时验证者仍能获配分红。

## 第三步：按矿工激励汇总验证者分红 {#第三步算到每个人}

回到第一步的矿工 A、B 算例：设初始无历史债券记录，首轮列归一化结果即等于表中的本轮贡献 `Δ`；将各席验证者在 A、B 两列的份额分别乘以两名矿工的激励占比（`10/43` 与 `33/43`）再逐行相加，即得各席的验证者分红占比：

| 验证者 | 从 A 列得到 | 从 B 列得到 | 占验证者分红 |
|---|---:|---:|---:|
| 甲 | 5/43 | 20/43 | 25/43 ≈ 58.14% |
| 乙 | 3/43 | 12/43 | 15/43 ≈ 34.88% |
| 丙 | 2/43 | 1/43 | 3/43 ≈ 6.98% |

三行合计正好是 1。沿用[总览的本地质押假设](yuma.md#数字例子)，若可分给本地验证者的预算也是 43 枚 alpha，三方对应约 25、15、3 枚。**这 43 枚来自另一笔预算**，矿工 A 和 B 的 10 枚、33 枚都不会被扣走。质押者最后的到账额还要扣验证者抽成，并看自己在该验证者名下占多少。

### 首轮无历史时的行和捷径与适用前提 {#为什么第一轮能用行和验算}

在旧列全空、固定更新率大于零、β = 1 的第一轮，有条捷径。记矿工 j 削平后的加权和为 `Rⱼ`，全体矿工合计为 `R`。对有分的列，验证者 i 在这一列的分红贡献是

```text
记录中的占比 × 矿工份额
= (Sᵢ × Hᵢⱼ / Rⱼ) × (Rⱼ / R)
= Sᵢ × Hᵢⱼ / R
```

每列分母恰好约掉，对整行求和后验证者分红即正比于 `有效质押 × validator_trust`（零分列无贡献）：本例三席验证者按实数近似依次为 0.50、0.30、0.06，除以总和 0.86 即还原出三席的 `25/43`、`15/43`、`3/43` 分红比例。[^classic]

该捷径依赖三项前提：若 `β < 1`，写入债券的票与计算矿工奖励的削平票不再相等；若已有非空历史，列内记录已混入往轮支持；若更新率为零且无历史，首轮根本无法建立正列。上述任一前提不成立时均须退回逐列算法。

### 丙质押升至 50% 当轮的分红核算 {#质押移到一半丙这一轮得多少}

在[交互试算](yuma.md#分红要过几轮才跟上)带入原来的稳定历史，β 取 100%，把丙调到 50%，只前进一轮。此时甲、乙、丙占 20%、30%、50%。两列都不再削平，A、B 的矿工份额变为 0.55、0.45。[^classic]

| 丙的记录 | A 列 | B 列 |
|---|---:|---:|
| 过去稳定份额 | 1/5 | 1/33 |
| 本轮新支持占比 | 0.45 ÷ 0.55 = 9/11 | 0.05 ÷ 0.45 = 1/9 |
| 旧九成加新一成 | 0.261818 | 0.038384 |
| 乘本轮矿工份额 | 0.144000 | 0.017273 |

丙的分红是 **16.13%**。若误用首轮捷径，三席验证者都没被削票，就会算成 50%；若保留旧记录却忘了更新矿工表，同样会算错。新一轮先改变各矿工的激励占比，再更新每列由各验证者分摊的比例。与 [第 3 版同一轮](yuma-3.md#质押移到一半丙这一轮得多少) 相比，差别出在质押何时乘入记录。

## 同一个链上读数的两种解释

Yuma 2 算完分红后，把每一列除以该列最大值，再存成 16 位整数。例如第一步的 A 列为 0.50、0.30、0.20，放大后为 1、0.6、0.4，对应约 65,535、39,321、26,214。读回时三个整数除以它们的合计，才还原出那一列的占比。把第一个数除以 65,535 得到 1，不能解释为“甲独占全部分红”。子网主切换 `Yuma3On` 时链上不会就地改写旧存储，同一列切到第 3 版后会按固定分母 65,535 读成 `(1, 0.6, 0.4)`，混入新票时旧列总量与第 2 版不同，跨版本复算须同时查前一轮写入版本和本轮读取版本。[^scale]

第 3 版保存的是各格自己的平滑值。原来计算中“先乘质押”和“按列放大存储”这两处都变了。同一笔质押移动在两版中的对比见 [Yuma 3 的分红](yuma-3.md#同一笔质押移动)。

### 用上游测试还原一列

v602 的 `test_bonds` 用 4 名验证者给同样的 4 名矿工打同一组分数。质押比是 1∶2∶3∶4。只抽出 UID 4 这名矿工，四个非零输入相同，第一次计算 Δ 时分数互相约掉，剩下 10%、20%、30%、40%。[^fixture]

| 验证者 UID | 首次存储整数 | 改票后存储整数 | 改票后整数除以列和 |
|---|---:|---:|---:|
| 0 | 16,383 | 14,582 | 约 9% |
| 1 | 32,767 | 32,767 | 约 20.22% |
| 2 | 49,151 | 49,151 | 约 30.33% |
| 3 | 65,535 | 65,535 | 约 40.44% |

第二轮只有 UID 0 改为只投自己，过滤后它对该矿工的新支持是零。其余三席分掉当轮支持，比例为 2/9、3/9、4/9。旧记录占九成，UID 0 的新份额约为 `0.9 × 10% = 9%`，UID 3 则约为 `0.9 × 40% + 0.1 × 4/9 = 40.44%`。

UID 3 两次都存 65,535，实际占比却上升了。因为它两次都是列最大值，存储时都放大到满刻度。核对一名验证者的变化，必须一起读同一机制、同一目标 UID 的整列。

## 版本范围与链上读取

本页描述的经典分支以 v602 为准。早期标签里的 Yuma 2 曾经能启用按矿工列调节的平滑系数；v3.1.0 引入第 3 版时，经典分支统一改走固定更新率，不能拿今天的 `LiquidAlphaOn` 反推历史分红，详见 [Liquid Alpha](liquid-alpha.md)。

在采用 Yuma 2 的子网上读取 `SubtensorModule.Bonds` 并还原针对某一目标矿工 UID 的列占比，必须收集同一机制下的全部验证者行再按列和归一：

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
netuid, target_uid = 1, 4
col = {}
for val_uid, row in sub.substrate.query_map("SubtensorModule", "Bonds", [netuid]):
    for uid, b_int in row.value:
        if uid == target_uid and b_int > 0:
            col[val_uid.value] = b_int
total = sum(col.values())
shares = {k: round(v / total, 6) for k, v in sorted(col.items())} if total else {}
print(f"SN{netuid} miner UID {target_uid} Yuma2 bond shares:", shares)
```

## 来源

- 官方：[Yuma Consensus 概念文档](https://www.bittensor.com/docs/concepts/consensus-based-weights)、[`bonds_moving_avg`](https://www.bittensor.com/docs/hyperparameters/bonds-moving-avg)、[`bonds_penalty`](https://www.bittensor.com/docs/hyperparameters/bonds-penalty)、[`yuma3_enabled`](https://www.bittensor.com/docs/hyperparameters/yuma3-enabled)
- 源码：[`v602` `pallets/subtensor/src/epoch/run_epoch.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs)、[`math.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs)、[`tests/epoch.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs)

[^tempo]: 官方：[bonds_moving_avg](https://www.bittensor.com/docs/hyperparameters/bonds-moving-avg)。源码：[v602 经典分支的调用位置](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1098-L1126)。时间按[默认结算周期](../start/one-tempo.md)换算，未计定点取整。
[^fixture]: 源码：[v602 test_bonds 的初始票和第一组断言](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L1004-L1087)、[改投自己后的第二组断言](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/tests/epoch.rs#L1089-L1135)。整数取自断言，百分比为本页换算。
[^penalty]: 源码：[权重插值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L1247-L1301)、[计算顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1002-L1031)。官方：[bonds_penalty](https://www.bittensor.com/docs/hyperparameters/bonds-penalty)。
[^classic]: 源码：[经典分支](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1080-L1126)、[更新率](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1469-L1488)、[稀疏 EMA](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L1407-L1467)。官方：[版本对照](https://www.bittensor.com/docs/hyperparameters/yuma3-enabled)。
[^scale]: 源码：[逐列放大](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L419-L444)、[转成整数并写回](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1289-L1302)。
