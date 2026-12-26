# Yuma 2：先把质押记进 bonds

> **状态**：v602 的经典分支。子网选择 Yuma 且 `Yuma3On` 为关时使用
> **核对**：生产用的稀疏结算代码，2026-12-26
> **相关**：[Yuma 总览](yuma.md)、[第一代与早期设计](../history/yuma-1.md)、[Yuma 3](yuma-3.md)

一个矿工做出了好模型。甲第一轮就给它高分，乙等到结果公布才跟上。如果只看最后一轮的评分，两人看起来一样。Yuma 2 给每名矿工保留一列历史记录，记下不同验证者过去贡献了多少支持。矿工后来表现好，持有这列记录的人就能分到相应的验证者分红。

这里的 **bond 是记分记录**。验证者不能把它转给别人，也不能按面值赎回。每列对应一名矿工，每行对应一名验证者。把同一列的数除以列和，就知道这名矿工对验证者分红的贡献怎样分给各人。

## 从评分到记录

<figure class="diagram objects sequence">
  <strong>每个矿工单独算一列</strong>
  <div>
    <span><i data-art="check" aria-hidden="true"></i><b>处理评分</b>按 β 扣除超额部分</span>
    <span><i data-art="layers" aria-hidden="true"></i><b>乘质押</b>算出本轮各人占比</span>
    <span><i data-art="clock" aria-hidden="true"></i><b>并入历史</b>新旧份额加权平均</span>
    <span><i data-art="alpha" aria-hidden="true"></i><b>计算分红</b>用矿工份额加权</span>
  </div>
  <figcaption>质押已经在第二步计入。最后算分红时不再乘一次质押。</figcaption>
</figure>

沿用[三位验证者给 A、B 评分的例子](yuma.md#数字例子)。用 `W` 表示归一化后的原始票，`H` 表示削平后的票。两种票分别有用途。

- 算矿工奖励始终用 `H`。
- 更新 bonds 用 `P = (1 − β) × W + β × H`。β 越大，超出共识的部分越难记入历史。[^penalty]

丙给 A 打 0.9，削平后为 0.2。β 取 0、0.5、1 时，写入计算的 P 分别是 0.9、0.55、0.2。甲乙给 A 的票都没被削平，三种情况下 P 都是 0.2。后文先取默认的 β = 1。

## 第一步：给每位矿工分出本轮支持份额

按验证者的有效质押占比 `S` 给每行加权。再逐列除以列和，得到本轮记录 `Δ`。甲、乙、丙的质押占比是 50%、30%、20%。

| 验证者 | 给 A 的 S × P | 给 B 的 S × P | A 列的 Δ | B 列的 Δ |
|---|---:|---:|---:|---:|
| 甲 | 0.10 | 0.40 | 1/2 | 20/33 |
| 乙 | 0.06 | 0.24 | 3/10 | 12/33 |
| 丙 | 0.04 | 0.02 | 1/5 | 1/33 |
| 合计 | 0.20 | 0.66 | 1 | 1 |

例如甲对 B 的 0.40 占全体 0.66 的 20/33。每列分别除以本列总支持量，即使是同三个人支持，A 列分母为 0.20、B 列为 0.66，甲在两列的份额加起来也能大于 1。

## 第二步：历史怎样进入本轮

读回旧记录，去掉已经换人的矿工列，再把旧记录按列归一化。设新记录的更新率为 `a`。不计定点误差，计算顺序如下。[^classic]

```text
a = 1 − bonds_moving_avg / 1,000,000
混合值 = (1 − a) × 旧份额 + a × Δ
本轮有效记录 = 混合值 / 该列混合值之和
```

默认 `bonds_moving_avg = 900,000`，即旧值占 90%，新值占 10%。若上轮某列甲乙各一半，本轮支持份额变为 75% 和 25%，甲的新值是 `0.9 × 0.5 + 0.1 × 0.75 = 52.5%`。下一轮输入不变，甲升到 54.75%。这就是指数移动平均（EMA）。

有两个容易算错的边界。在下面两种情形里，把每格乘一个相同系数后再除以整列总和，这个系数就抵消了。

| 旧列 | 本轮 Δ | 以 a = 0.1 混合 | 按列归一后的结果 |
|---|---|---|---|
| 全空 | 75% / 25% | 0.075 / 0.025 | 75% / 25%，首次建立就占满一列 |
| 80% / 20% | 全空 | 0.72 / 0.18 | 80% / 20%，旧比例不动 |
| 全空 | 全空 | 0 / 0 | 保持空列，不做除法 |

第二行解释了旧份额为什么能保留（以 `a < 1` 即 `bonds_moving_avg > 0`、原有验证许可和目标 UID 均未变化为前提；若 `bonds_moving_avg = 0` 则 `a = 1`，无新支持时整列归零）。假如矿工当轮的奖励份额也是零，这一列当轮不产生分红。但矿工以后恢复得分时，只要上述前提仍在，旧份额会再次起作用。所谓“冻结”指旧比例没有变化，不能据此推断无人工作时仍能照常领钱。

## 第三步：算到每个人

回到第一步的 A、B 例子。假设起初没有旧记录，第一轮归一化后就得到表中的 Δ。A、B 在矿工表中分别占 `10/43`、`33/43`。把每位验证者在两列的记录分别乘上这两个数后相加。

| 验证者 | 从 A 列得到 | 从 B 列得到 | 占验证者分红 |
|---|---:|---:|---:|
| 甲 | 5/43 | 20/43 | 25/43 ≈ 58.14% |
| 乙 | 3/43 | 12/43 | 15/43 ≈ 34.88% |
| 丙 | 2/43 | 1/43 | 3/43 ≈ 6.98% |

三行合计正好是 1。沿用[总览的本地质押假设](yuma.md#数字例子)，若可分给本地验证者的预算也是 43 枚 alpha，三方对应约 25、15、3 枚。**这 43 枚来自另一笔预算**，矿工 A 和 B 的 10 枚、33 枚都不会被扣走。质押者最后的到账额还要扣验证者抽成，并看自己在该验证者名下占多少。

## 同一个链上读数的两种解释

Yuma 2 算完分红后，把每一列除以该列最大值，再存成 16 位整数。例如第一步的 A 列为 0.50、0.30、0.20，放大后为 1、0.6、0.4，对应约 65,535、39,321、26,214。读回时三个整数除以它们的合计，才还原出那一列的占比。把第一个数除以 65,535 得到 1，不能解释为“甲独占全部分红”。子网主切换 `Yuma3On` 时链上不会就地改写旧存储，同一列切到第 3 版后会按固定分母 65,535 读成 `(1, 0.6, 0.4)`，混入新票时旧列总量与第 2 版不同，跨版本复算须同时查前一轮写入版本和本轮读取版本。[^scale]

第 3 版保存的是各格自己的平滑值。原来计算中“先乘质押”和“按列放大存储”这两处都变了。接着看[同一笔质押移动，两版如何分账](yuma-3.md#同一笔质押移动)。

## 版本范围

本页说的经典分支以 v602 为准。早期标签里的 Yuma 2 曾经能用按矿工调节的平滑系数。v3.1.0 引入第 3 版时，经典分支改走固定速率。不能拿今天的 `LiquidAlphaOn` 反推历史分红。见[两代 Liquid Alpha](liquid-alpha.md)。

[^penalty]: 源码：[权重插值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L1247-L1301)、[计算顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1002-L1031)。官方：[bonds_penalty](https://www.bittensor.com/docs/hyperparameters/bonds-penalty)。
[^classic]: 源码：[经典分支](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1080-L1126)、[更新率](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1469-L1488)、[稀疏 EMA](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L1407-L1467)。官方：[版本对照](https://www.bittensor.com/docs/hyperparameters/yuma3-enabled)。
[^scale]: 源码：[逐列放大](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/math.rs#L419-L444)、[转成整数并写回](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1289-L1302)。
