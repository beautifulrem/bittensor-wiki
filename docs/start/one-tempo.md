# 一个 tempo 里发生了什么

> **状态**：现行  
> **核对**：v602，2026-12-24  
> **相关**：[子网份额](../mechanisms/subnet-share.md)、[子网内部拆分](../mechanisms/emission-split.md)、[Yuma 共识](../mechanisms/yuma.md)

tempo 是子网结算一次的周期，默认 360 块，约 72 分钟。本页用一个虚构子网走完一轮，标出每一步由谁触发、在哪一页有细节。

<figure class="diagram cycle">
  <strong>一个默认结算周期</strong>
  <div class="ticks" aria-hidden="true"></div>
  <div class="moments">
    <span><b>0 分钟</b>起点</span>
    <span><b>36 分钟</b>180 块</span>
    <span><b>72 分钟</b>360 块</span>
  </div>
  <figcaption>每格代表 10 块，按每块 12 秒计算。先累计待发奖励，周期结束时结算，排队可能让结算稍晚。</figcaption>
</figure>

## 每个块都做的事

1. 链按发行量算出本块新发多少 TAO，现在是 0.5。见 [发行与减半](../mechanisms/issuance.md)。
2. 这 0.5 TAO 按份额分给各个可发放的子网。份额由平滑价格、资金折扣和价格门槛共同决定。见 [子网份额](../mechanisms/subnet-share.md)。
3. 子网分到的 TAO 进入自己的兑换池。配不上 alpha 的部分由链直接买入 alpha。见 [alpha 与兑换池](../mechanisms/alpha-pool.md)。
4. 链为该子网铸出新的 alpha（发行量过半前每块 1 个），按子网的拆分向量记到各个待发账户。
5. 更新平滑价格，扣池税，处理到期的做空仓位。

## 每个 tempo 做一次的事

第 0 块前后，验证者在链下评测矿工。以“每人出租一台 GPU”的子网为例，验证者可能花几十分钟抽查在线率和算力。

评测完，验证者提交权重。多数子网开着提交揭示，权重先加密上链，等一个 Drand 随机数轮次到了才解开，别人没法照抄。见 [提交揭示](../mechanisms/commit-reveal.md)。

到了第 360 块，链跑一次 epoch：

- 重新计算谁有验证者许可；
- 对每个矿工，按质押加权取中位数，高出中位数的权重削平；
- 算出矿工份额和验证者的 bonds；
- 把攒了 360 块的 alpha 发给矿工、验证者、质押者、子网主和根网篮子；
- 按矿工本轮所得释放一部分 [注册押金](../mechanisms/collateral.md)；
- 检查是否有人的信念值够接管子网。

## 数字走一遍

假设某子网本 tempo 攒下 360 alpha，用默认拆分，根网基线为 5.4%：

| 去向 | 比例 | alpha |
|---|---:|---:|
| 子网主 | 18% | 64.8 |
| 矿工 | 41% | 147.6 |
| 根网篮子 | 5.4% | 19.4 |
| 验证者与 alpha 质押者 | 35.6% | 128.2 |

某矿工的共识权重占 10%，得 14.76 alpha。某验证者质押占一半且打分与共识一致，约得 64 alpha，默认抽成 18% 后其余归质押给它的人。

如果子网把矿工份额全部导向子网主的 UID，147.6 个 alpha 默认销毁，其余部分照发。这在 2026 年 12 月以后不会减少子网从全网分到的 TAO，2026-06-23 至 12-15 之间会，见 [烧毁惩罚](../history/burn-penalty.md)。

## 结算不会同时发生

各子网的 tempo 错开，链每块最多跑 2 个 epoch（`MaxEpochsPerBlock`，链上值）。排队时结算会晚几块。写监控时不要假设所有子网在同一时刻更新。

## 自己看一次

```bash
btcli query epoch-status --netuid 1      # 离下次结算还有几块
btcli query metagraph --netuid 1         # 上次结算后的份额
btcli subnets emission show --netuid 1   # 拆分向量和根网基线
```
