# UID 注册与淘汰

> **状态**：现行  
> **核对**：v602 与官方文档，2026-12-24  
> **相关**：[注册押金](collateral.md)、[角色](../start/roles.md)、[刷排放的手法史](../analysis/gaming.md)

矿工和验证者都要先付注册费，把一个 hotkey 登记到子网，换来一个 UID。子网满员后，每来一个新人就挤掉一个收入最低的旧人。

| 参数 | 默认值 | 谁能改 |
|---|---:|---|
| 席位 `max_allowed_uids` | 256（Yuma），Null 子网至多 2,500 | 子网主，不低于 64 |
| 免疫期 `immunity_period` | 5,000 块，约 16.7 小时 | 子网主 |
| 注册费下限 `min_burn` | 0.0005 TAO | 子网主 |
| 注册费上限 `max_burn` | 100 TAO | 子网主 |
| 每次注册涨价 | ×1.26 | 子网主 |
| 价格半衰期 | 360 块 | 子网主 |
| 子网主豁免的 UID 数 | 1，至多 10 | 子网主 |

## 注册费

没有报名窗口，随时能注册，价格由需求决定。价格 1 TAO 时连续来三个人，依次付 1.00、1.26、1.59。之后没人来，360 块后减半，直到 `min_burn`。

注册费不退。TAO 会进子网的池子买 alpha，买到的 alpha 随即回收（recycle：从流通量中扣除，以后可再发行）。设了 [注册押金](collateral.md) 的子网，一部分会变成可赚回的锁定质押。

热门子网抢席位时价格跳得快，v500 起 `btcli` 的注册命令默认带 5% 的价格上限。

个别子网开放工作量证明注册，不花 TAO 但要算力。多数子网关着。

## 淘汰规则

1. 只看排放，不区分矿工和验证者，收入最低的先走。
2. 免疫期内的人不参与，除非过了免疫期的 UID 不超过 10 个（`min_non_immune_uids`，子网主豁免的不算），这时淘汰免疫者中分数最低的。
3. 收入相同，先注册的先走。
4. 子网主的 hotkey 永久豁免。

被淘汰只失去 UID。质押不动，押金留在 hotkey 名下，下次注册可以抵用。

免疫期就是新矿工的跑道。如果子网评一次分要一天，而免疫期不到 17 小时，新人会在拿到第一个分数前被挤走。子网主改评分周期时应当同时改免疫期。

<figure class="diagram bars">
  <strong>新人能否等到第一次评分 · 小时</strong>
  <div><span>默认免疫期</span><i style="--size: 69.583%" aria-hidden="true"></i><b>16.7</b></div>
  <div><span>例中首次评分</span><i style="--size: 100%" aria-hidden="true"></i><b>24</b></div>
  <figcaption>按注册后等满一天才评分举例。中间约 7.3 小时内，新人可能尚无分数却已失去保护。</figcaption>
</figure>

## 一人多号

链不限制同一个 coldkey 占多少席位。注册费低的子网容易被一个人用几十个 UID 占满。常见对策是调高 `min_burn`、开押金、在验证者代码里按成果去重。按 IP 或 coldkey 去重挡不住认真的人。实例见 [刷排放的手法史](../analysis/gaming.md)。

## 注册前查什么

```bash
btcli query burn --netuid 1 --json                      # 现价
btcli query subnet-hyperparameters --netuid 1 --json    # 免疫期、席位、押金
btcli query metagraph --netuid 1 --json                 # 谁在拿钱
btcli tx burned-register --netuid 1 --dry-run -w <wallet>
```

把 hotkey 注册到子网主名下没有意义，发给子网主关联 hotkey 的矿工奖励会被销毁或回收。

## 来源

- 官方：[Mining](https://www.bittensor.com/docs/guides/mining)，[Registration burn](https://www.bittensor.com/docs/guides/mining/burn)
- 源码：[`registration.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs)
