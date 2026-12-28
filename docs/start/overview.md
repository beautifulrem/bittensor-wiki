# 概览

> **状态**：现行  
> **核对**：v602，主网区块 9,805,628（2026-12-26）
> **相关**：[角色](roles.md)、[小林的 1 TAO](one-tao.md)、[一个 tempo](one-tempo.md)、[术语表](../reference/glossary.md)

在 Bittensor 上，矿工可以靠出租显卡获得奖励。验证者检查显卡的速度和在线时间，把评分交给区块链。链根据这些评分，算出每个矿工应得的份额。

出租算力、训练模型、提供存储，各有各的评分办法。在 Bittensor 上，围绕同一类任务、按同一套规则协作的参与者组成一个**子网**。

先分清两笔钱。全网每个区块新发的 **TAO**，按[子网份额](../mechanisms/subnet-share.md)分配。普通子网的矿工领到的是本子网的代币 **alpha**。要把它换回 TAO，得看[兑换池](../mechanisms/alpha-pool.md)当时的报价。[^network]

| 项目 | 数值 |
|---|---|
| 链 | subtensor，基于 Substrate |
| 主网名 | Finney，2023-03-20 启用 |
| 出块间隔 | 12 秒，每天 7,200 块 |
| 原生代币 | TAO，上限 2,100 万 |
| 当前发行 | 每块 0.5 TAO，每天约 3,600 |
| 发行计数 | 11,871,744 TAO（链上，区块 9,805,628） |
| 子网数 | 144 个，另有根网（netuid 0） |
| 子网代币 | 每个子网一种 alpha，各自上限 2,100 万 |
| 出块方式 | 授权节点出块（PoA） |
| 代码仓库 | [RaoFoundation/subtensor](https://github.com/RaoFoundation/subtensor) |

## 为什么链只记账，不直接跑任务

subtensor 大约每 12 秒出一个块。更新一笔余额可以在这段时间内完成，训练一个百亿参数的模型、逐台测完一千张显卡的吞吐率却做不到。

矿工在链下完成任务。取得许可的验证者抽查结果，把每个矿工应占的评分比例写成**权重**（`weights`）提交给链。同一张评分表能起多大作用，还取决于验证者名下的有效质押。

链收到评分后，按公开规则结算。默认间隔是 360 个区块，约 72 分钟。这个间隔叫 [tempo](one-tempo.md)。链能复算评分怎样变成奖励，却无法凭评分表还原当时那台显卡跑得有多快。

## 为什么除了 TAO，每个子网还有 alpha

2025 年 2 月之前，全网只有 TAO 一种链上代币，哪个子网分到多少新 TAO 由根网（`netuid 0`）的 64 位大验证者投票决定。子网数量从十几个扩到上百个后，少数根网验证者既难以评测上百种跨行业任务，也容易与特定子网形成利益绑定，见 [根网投票分配](../history/root-voting.md)。

dTAO 升级为每个非根子网引入了各自独立的代币 alpha 和配套兑换池：

- **TAO 是跨子网结算资产**：用来支付子网注册锁定金、进入任何子网兑换池、质押在根网，或支付链上交易网络费。
- **alpha 是单个子网的内部记账与风险份额**：矿工奖励、本地验证者分红和子网主分成全都以本子网的 alpha 发放。看好某个子网的人拿 TAO 换入它的 alpha，独自承担这个子网的涨跌与滑点；不看好的人卖出离场，压低该子网价格，连带减少它后续分到的新 TAO。

独立的子网经济体把“押注哪个赛道”的损失收束在该子网的 alpha 持有人内部，避免全网持币人为单一低效子网的固定拨款买单。

## 三层结构

最底层是 subtensor 链，管账户、质押、兑换池、发币和评分汇总。它由约 20 个授权节点出块，普通人可以跑同步节点，不能参与出块，见 [出块与终局](../mechanisms/chain-consensus.md)。

中间层是子网。每个子网是一个独立的激励市场，有自己的任务和评分办法。GPU 出租、模型推理、交易竞赛、存储、基因分析都各有子网在做。评分办法写在子网自己的验证者代码里，链不审查。

持币人把 TAO 换成某个子网的 alpha，会影响兑换池现价。链分配下一块 TAO 时看的是平滑价格，还要考虑资金成熟度和其他子网的相对位置。即使一笔买入让现价翻倍，下一块分到的 TAO 也未必翻倍。

## 一个例子

假设全网每块新发 0.5 TAO，某个出租显卡的子网分到 2%。这个子网每块得到 `0.5 × 2% = 0.01 TAO`。

再看矿工的账。假设这个子网每块给参与者铸出 1 枚 alpha，其中 41% 给矿工。360 块后，矿工合计可以分到 `360 × 1 × 41% = 147.6` 枚 alpha。

<figure class="diagram measures">
  <strong>同一轮的 2% 和 41%，各自从哪里分？</strong>
  <div><b>全网新发 180 TAO</b>
    <div class="segments" aria-hidden="true"><i style="flex:2"></i><i style="flex:98"></i></div>
    <div class="legend"><span>这个子网 3.6</span><span>其他子网 176.4</span></div>
  </div>
  <div><b>这个子网给参与者发 360 枚 alpha</b>
    <div class="segments" aria-hidden="true"><i style="flex:41"></i><i style="flex:59"></i></div>
    <div class="legend"><span>矿工 147.6</span><span>其余参与者 212.4</span></div>
  </div>
  <figcaption>每条各占一整笔预算。上面按 TAO 分给子网，下面按 alpha 分给人。不能拿上面的 3.6 再乘 41%。</figcaption>
</figure>

**2% 决定子网分到多少 TAO，41% 决定矿工分到多少 alpha。** 至于每台显卡能拿多少，还要看[算力和在线率怎样分别计奖](one-tempo.md#数字走一遍)。

本例假设买家把租金直接付给子网团队。团队愿意的话，可以拿租金回购 alpha。租金和发币之间没有协议层面的联系，这一点是争论最多的地方，见 [补贴与真实需求](../analysis/subsidy-vs-demand.md)。

## 名字容易混的几组词

- **验证者**有两种。给矿工评分的是取得许可的子网验证者；出块的是链上授权节点，名单由管理密钥决定。
- **共识**有两种。子网评分可以选 [Yuma](../mechanisms/yuma.md) 或 [Null](../mechanisms/null.md)，Aura 和 GRANDPA 管出块和终局。
- **减半**有两种。TAO 按全网发行量减半，每个子网的 alpha 按自己的发行量减半。
- **矿工**不算哈希。只有少数子网开了工作量证明注册，那是进场的门槛，与挖矿收入无关。

## 发展概要

第一条网络 Kusanagi 于 2021 年 1 月上线，5 月停摆，11 月以 Nakamoto 重启。2023 年 3 月，网络迁到 Finney，同年 10 月开放子网。

2025 年 2 月，dTAO 升级给每个非根子网引入了独立代币。新 TAO 的分配从根网投票转向市场定价。同年 12 月，TAO 首次减半。

阅读旧教程时，最好对一下[运行时版本表](../history/runtime-releases.md)。2025 年全年发布了 46 个运行时版本，2026 年前 11 个月就发布了 71 个。[^khala]

## 自测练习

<details>
<summary>练习 1：某人一次花大额 TAO 买入某子网的 alpha，把兑换池现价推高了一倍。下一块该子网分到的新 TAO 会立刻翻倍吗？</summary>

**未必，下一块的份额还可能下降。** 等权池的现价翻倍时，有两个变化同时发生。

1. 链用来分配 TAO 的平滑价格（`SubnetMovingPrice`）只上升了一点。
2. 新买入的资金还没成熟，却已经占了池内 TAO 的近三成。算上成熟度折扣，有效价格大约只剩平滑价格的七成。

链再把价格门槛应用到各个合格子网，按权重比例分配。等资金逐渐成熟、平滑价格跟上，份额才有可能回升。完整算例见[子网份额](../mechanisms/subnet-share.md)。

</details>

<details>
<summary>练习 2：一家外部公司付给某 GPU 子网开发团队 5 万美元租用显卡，链上矿工当轮收到的 147.6 枚 alpha 里包含这 5 万美元吗？</summary>

不包含。147.6 枚 alpha 来自协议按区块铸造的子网代币预算，按验证者提交的权重结算。外部客户直接付给团队的美元走链下账目；除非团队另行拿这笔收入到链上买入 alpha、铸造 [Gamma](../mechanisms/gamma.md) 或线下向矿工补发报酬，否则链下租金不会自动进入链上奖励池。

</details>

## 参见

- [事件总表](../events/index.md)
- [排放规则变迁](../history/emission-rules.md)
- [已失效的说法](../reference/outdated-claims.md)

[^network]: 官方：[The network](https://www.bittensor.com/docs/concepts/network)。发行量与子网数为链上读取。
[^khala]: 三方：Khala Research，[State of the Network 2026](https://www.khala.io/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy)，2026-12-10。
