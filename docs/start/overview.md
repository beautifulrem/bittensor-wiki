# 概览

> **状态**：现行  
> **核对**：v602，主网区块 9,805,628（2026-12-26）
> **相关**：[角色](roles.md)、[一个 tempo 里发生了什么](one-tempo.md)、[术语表](../reference/glossary.md)

Bittensor 用链上奖励组织链下的工作。以提供算力的子网为例，矿工交付服务，验证者在链下评测，链根据评分分配奖励。普通子网的矿工得到的是本子网的 alpha，若想换成 TAO，要经过[兑换池](../mechanisms/alpha-pool.md)。全网新发的 TAO 另走[子网分配](../mechanisms/subnet-share.md)流程。[^network]

第一次接触这些词，可以先拿纸笔跟着[小林的 1 TAO](one-tao.md)算一轮。下表用来查参数，不必先记住。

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

## 三层结构

最底层是 subtensor 链，管账户、质押、兑换池、发币和评分汇总。它由约 20 个授权节点出块，普通人可以跑同步节点，不能参与出块，见 [出块与终局](../mechanisms/chain-consensus.md)。

中间层是子网。每个子网是一个独立的激励市场，有自己的任务和评分办法。GPU 出租、模型推理、交易竞赛、存储、基因分析都各有子网在做。评分办法写在子网自己的验证者代码里，链不审查。

持币人把 TAO 换成某个子网的 alpha，会影响兑换池现价。链分配下一块 TAO 时看的是平滑价格，还要考虑资金成熟度和其他子网的相对位置。即使一笔买入让现价翻倍，下一块分到的 TAO 也未必翻倍。

## 一个例子

假设全网每块发 0.5 TAO，某 GPU 子网占 2%，这一块就分到 0.01 TAO。再假设它每块给参与者铸出 1 枚 alpha，其中 41% 给矿工。360 块后，全体矿工的预算是 `360 × 1 × 41% = 147.6` 枚 alpha。前面的 2% 和这里的 41% 分母不同。接着看[算力和在线率怎样分别计奖](one-tempo.md#数字走一遍)。

本例假设买家把租金直接付给子网团队。团队愿意的话，可以拿租金回购 alpha。租金和发币之间没有协议层面的联系，这一点是争论最多的地方，见 [补贴与真实需求](../analysis/subsidy-vs-demand.md)。

<figure class="diagram tracks">
  <strong>出租 GPU 时，租金和奖励分开走</strong>
  <div><i data-art="card" aria-hidden="true"></i><b>买家</b><span>支付租金</span><span>子网团队收款</span></div>
  <div><i data-art="check" aria-hidden="true"></i><b>验证者</b><span>提交评分</span><span>链向矿工发奖</span></div>
  <figcaption>买家付给团队的租金不会自动流入链上奖励。</figcaption>
</figure>

## 名字容易混的几组词

- **验证者**有两种。给矿工评分的是取得许可的子网验证者；出块的是链上授权节点，名单由管理密钥决定。
- **共识**有两种。子网评分可以选 [Yuma](../mechanisms/yuma.md) 或 [Null](../mechanisms/null.md)，Aura 和 GRANDPA 管出块和终局。
- **减半**有两种。TAO 按全网发行量减半，每个子网的 alpha 按自己的发行量减半。
- **矿工**不算哈希。只有少数子网开了工作量证明注册，那是进场的门槛，与挖矿收入无关。

## 发展概要

2021 年 1 月第一条网络 Kusanagi 上线，5 月停摆，11 月以 Nakamoto 重启。2023 年 3 月迁到 Finney，10 月开放子网。2025 年 2 月的 dTAO 升级给每个子网发了代币，把分配权从 64 个根网验证者手里交给了市场。2025 年 12 月第一次减半。2026 年是改动最密的一年，仅 1 到 11 月就发了 71 个运行时版本，2025 年全年是 46 个。[^khala]

## 参见

- [事件总表](../events/index.md)
- [排放规则变迁](../history/emission-rules.md)
- [已失效的说法](../reference/outdated-claims.md)

[^network]: 官方：[The network](https://www.bittensor.com/docs/concepts/network)。发行量与子网数为链上读取。
[^khala]: 三方：Khala Research，[State of the Network 2026](https://www.khala.io/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy)，2026-12-10。
