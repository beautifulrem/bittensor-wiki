# 2023-06 评分争议与排放骤降

> **证据**：主网归档记录、转引的社群说明和官方月报。未核实矿工与验证者串通的说法。<br>
> **相关**：[刷排放的手法史](../analysis/gaming.md)、[验证为什么难](../analysis/verification.md)

2023 年 6 月 15 日，Finney 上的每块排放先短暂归零，回到 1 TAO 后再次下调至 0.1 TAO。7 月 4 日起恢复到 1 TAO。链上可以核对金额和时间，无法单凭这些读数判断参与者是否串通。

## 同一天的三次变化

当时 `NetworksAdded` 列出 netuid 1、3、11。把三者的 `EmissionValues` 相加，可以看出每块分配的总额。下表对照每次变化前后两块，时间为后一个块的 UTC 时间，略去毫秒。

| 区块 | 2023 年时间 | 排放合计（TAO/块） |
|---|---|---:|
| 625,173 → 625,174 | 06-15 14:45:12 | 1 → 0 |
| 625,303 → 625,304 | 06-15 15:11:36 | 0 → 1 |
| 625,764 → 625,765 | 06-15 16:43:48 | 1 → 0.1 |
| 764,193 → 764,194 | 07-04 22:11:36 | 0.1 → 1 |

第一次变化与恢复相隔 130 块。若只在下午三点前后各取一个样本，就可能把短暂的零值当成随后约 19 天的排放水平。

<figure class="diagram trend steps">
  <strong>三个网络的排放合计 · TAO/块</strong>
  <div class="plot">
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H120V100H240V0H360V90H480V0H600V100H0Z" fill="currentColor" opacity=".09"/>
      <path d="M0 0H120V100H240V0H360V90H480V0H600" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <span style="left: 10%; --level: 0%"><b>1</b>调整前</span>
    <span style="left: 30%; --level: 100%"><b>0</b>14:45</span>
    <span style="left: 50%; --level: 0%"><b>1</b>15:11</span>
    <span style="left: 70%; --level: 90%"><b>0.1</b>16:43</span>
    <span style="left: 90%; --level: 0%"><b>1</b>07-04</span>
  </div>
  <figcaption>前三个时刻都是 6 月 15 日，最后一次恢复在 7 月 4 日。横向按阶段等距排列，不表示持续时长。</figcaption>
</figure>

## 影响

在第 625,765 块，三个网络的分配分别为 71,555,555、28,444,445、0 rao，合计 0.1 TAO。第 764,194 块虽然恢复到 1 TAO，整笔却都分给了 1 号网络。总额恢复，收款方的比例也可能变。

两个端点相隔 `764,194 − 625,765 = 138,429` 块。若这段时间每块都按 0.1 TAO 计算，预算为 13,842.9 TAO，较每块 1 TAO 少 124,586.1 TAO。这是按固定速率的估算。同期两端的 `TotalIssuance` 相减，实际净增约 13,043.50 TAO。两个数衡量的分别是分配预算和发行计数净变化，差额没有逐笔归因。

## 争议来自哪里

2023 年 11 月的一篇[同期回顾](https://theknower.substack.com/p/a-short-report-on-bittensor-and-ai)保存了[6 月社群说明的截图](https://substack-post-media.s3.amazonaws.com/public/images/faed475b-57f0-4b4e-a5a2-d909c7640e3a_2032x983.png)。截图描述的是 1 号网络的合成题目重复，部分矿工之间共享已有回答，在评测中占优。截图把降低排放和等待修复联系起来，属单一转引，未独立取得原帖。

“矿工和验证者互相打高分”是更强的指控。共享回答与验证者合谋是两件事，截图没有证实后者。[官方 10 月月报](https://blog.bittensor.com/october-network-update-29abbcf13a87)确认 10 月 2 日上线子网，也没有把上线归因于这次争议。

## 教训

- 核查子网时应把题目是否重复、结果是否独立、权重是否相同分开。即使几行权重完全一致，也不能据此判断谁参与了合谋。
- 估算个人所受影响，除每块预算外还要看子网份额和个人得分。两者都不变时，预算下调九成才会直接传到个人发放量。
- 判断一项规则变化的原因，需要同时期的决策记录。即使链上时间吻合，仍可能有多种解释。

## 待核实

未找到能证明验证者参与串通的独立调查，也没有核实具体修复内容。

## 来源

- 链上：2026-12-26 复查主网归档节点的 `EmissionValues`、`NetworksAdded`、`TotalIssuance` 与区块时间，取样块见表。
- 三方：The Knower 2023-11-14 文章及其中引用的截图，链接见上。
