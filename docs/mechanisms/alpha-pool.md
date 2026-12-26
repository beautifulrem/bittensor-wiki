# alpha 与兑换池

> **状态**：现行  
> **核对**：v602 源码，2026-12-24  
> **相关**：[质押与兑换池](staking.md)、[子网份额](subnet-share.md)、[dTAO 之前](../history/root-voting.md)

每个子网有一种自己的代币，统称 **alpha**，和一个 TAO/alpha 兑换池。质押到子网就是用 TAO 向池子买 alpha，撤出就是卖回去。池子只有链在注资，个人不能提供流动性。这套结构由 2025 年 2 月 13 日的 dTAO 升级引入，起始区块 4,920,351。

<figure markdown="1">
<div class="wiki-pool" markdown="span">
![质押时用 TAO 换取子网 alpha，撤出时用 alpha 换回 TAO](../assets/pool.webp){width="1942" height="809"}<span>质押</span><strong>兑换池</strong><span>撤出</span>
</div>
<figcaption>质押时用 TAO 换 alpha，撤出时换回 TAO。两次兑换的价格可能不同。</figcaption>
</figure>

## 池子里有什么

| 存储项 | 含义 |
|---|---|
| `SubnetTAO` | 池中的 TAO |
| `SubnetAlphaIn` | 池中的 alpha |
| `SubnetAlphaOut` | 池外的 alpha，也就是所有人手里的 |
| `SubnetProtocolAlpha` | 链自己买下并持有的 alpha |
| `AlphaBurned` | 已销毁的 alpha |

池子是带权重的恒定乘积池。两边权重默认各 0.5，这时价格等于 `SubnetTAO / SubnetAlphaIn`。链注资时两边比例常与价格不符，差额由权重吸收，价格保持不动。权重有上下界，平时都贴近 0.5。[^pools]

## 每块的注资

子网本块分到 `e` 个 TAO 后，链这样处理：[^inject]

1. 按现价算出要配多少 alpha：`e / 价格`。
2. 给这个数设上限：`根比例 × 本块 alpha 发行量`。根比例等于 `x / (x + A)`，`x` 是根网 TAO × 0.18，`A` 是该子网 alpha 总量。
3. 没超上限就把 TAO 和 alpha 一起注入，价格不变。
4. 超出部分对应的 TAO 拿去市价买 alpha，叫**链上买入**（chain buy），买到的 alpha 归协议持有。

子网刚开时根比例接近 1，几乎全是注资。alpha 越发越多，根比例下降，更多 TAO 变成买盘。一家研究机构统计，2026 年 6 月 1 日到 11 月 9 日链上买入合计 383,802 TAO，约占新发 TAO 的三分之二。[^oym] 现在多数子网 alpha 的买方里有协议自己。

<figure class="diagram tracks">
  <strong>子网分到的 TAO 去哪里</strong>
  <div><i data-art="pool" aria-hidden="true"></i><b>配得上 alpha</b><span>按现价配对</span><span>一起注入池子</span></div>
  <div><i data-art="alpha" aria-hidden="true"></i><b>超出配额</b><span>市价买 alpha</span><span>协议持有</span></div>
  <figcaption>两条路径可以在同一块内同时发生。根比例越低，可用于配对的 alpha 上限越低。</figcaption>
</figure>

## 池税

从 v508 起，每块从所有池子里按相同比例销毁 TAO 和 alpha。价格不变，池子变薄。代码上限是每年 50%，主网设为每年 18%，测试网为 0。[^tax]

池税对持有人的影响体现在滑点和注销清算上：同样卖 100 个 alpha，一年后吃到的滑点更大。

## 平滑价格

链记录两条平滑价格：

- **慢线** `SubnetMovingPrice`。每块向现价靠拢 `α × b/(b+h)`，`b` 是启动后经过的块数，`h` 默认 201,600 块（28 天），`α` 在主网是 0.0003。价格从 0 起步。子网越年轻靠得越慢。现价超过 1 TAO 的部分按 1 计。子网在调用 `start` 之前，慢线不走。它决定排放份额、注销排序和押金估值。
- **快线** `SubnetFastMovingPrice`。半衰期两小时，用在根网篮子的交易保护上。

慢线走得慢，是为了让一次大额买入很难立刻换来排放。代价是新子网的真实需求要几周才反映出来。

## 流通量的几种口径

查市值时要看清用了哪一种：

- 池外 alpha × 价格：最常见；
- 总 alpha（池内加池外）× 价格：偏大；
- 合格 alpha：池外减去协议持有和已销毁，用于 [易主门槛](conviction.md)。

任何一种都按现价估算，没有计入卖出的冲击。要知道真能换回多少，用 `btcli query quote-unstake`。

[^pools]: 官方：[Staking and pools](https://www.bittensor.com/docs/concepts/staking-pools)。源码：[`balancer.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs)。
[^inject]: 源码：[`run_coinbase.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs) 的 `get_subnet_terms`。
[^oym]: 三方：[Own Your Mind](https://ownyourmind.ai/projects/bittensor) 更新记录，2026-12-11。
[^tax]: 官方：[V508 发布页](https://www.bittensor.com/releases/v508-upgrade)。链上：`PoolLiquidityTaxBps` = 1800。
