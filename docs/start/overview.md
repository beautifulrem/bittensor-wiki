# 概览

> **状态**：现行  
> **核对**：v602，主网区块 9,805,628（2026-12-26）
> **相关**：[角色](roles.md)、[一个 tempo 里发生了什么](one-tempo.md)、[术语表](../reference/glossary.md)

Bittensor 把“谁做的工作有用”这件事交给一群带质押的评分者去投票，再按投票结果发币。链本身不运行模型，也不检查成果，只记录谁在参与、谁给谁打了几分、该发多少币。官方文档的说法是：工作发生在链下的子网里，链负责登记参与者、衡量评分的一致程度并发放 TAO。[^network]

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

最上层是持币人。他们把 TAO 换成某个子网的 alpha，等于用钱投票：alpha 价格越高，该子网分到的新 TAO 越多。

## 一个例子

假设某子网出租 GPU。矿工接入机器，验证者定时检测机器型号和在线率，把结果变成一组权重提交到链上。每 360 个块（约 72 分钟）结算一次：链把各验证者的权重按质押加权取中位数，算出每个矿工的份额，发 alpha。矿工可以留着 alpha，也可以在兑换池里换成 TAO。

买家付的租金不经过这套流程，直接进子网团队的账。团队愿意的话，可以拿租金回购 alpha。租金和发币之间没有协议层面的联系，这一点是争论最多的地方，见 [补贴与真实需求](../analysis/subsidy-vs-demand.md)。

<figure class="diagram tracks">
  <strong>出租 GPU 时，租金和奖励分开走</strong>
  <div><i data-art="card" aria-hidden="true"></i><b>买家</b><span>支付租金</span><span>子网团队收款</span></div>
  <div><i data-art="check" aria-hidden="true"></i><b>验证者</b><span>提交评分</span><span>链向矿工发奖</span></div>
  <figcaption>买家付给团队的租金不会自动流入链上奖励。</figcaption>
</figure>

## 名字容易混的几组词

- **验证者**有两种。给矿工打分的是子网验证者，任何人质押够了都能做；出块的是链上授权节点，名单由管理密钥决定。
- **共识**有两种。Yuma 是评分共识，Aura 加 GRANDPA 是区块共识。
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
