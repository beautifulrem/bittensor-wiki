# 子网生命周期

> **状态**：现行  
> **核对**：v602 源码；[参数速查](parameters.md)取自主网区块 9,805,628，测试网区块 8,743,980（2026-12-26）
> **相关**：[新子网的账](../analysis/new-subnet-economics.md)、[信念锁与易主](conviction.md)、[官方文档与代码不一致处](../reference/docs-vs-code.md)

任何人付一笔锁定金就能开子网。子网从注册那一刻起有 60 天免疫期，之后若名额已满，平滑价格最低的那个会被注销。

| 参数 | 主网 | 测试网 |
|---|---:|---:|
| 名额上限（不含根网） | 160 | 1,024 |
| 免疫期 | 432,000 块，60 天 | 864,000 块 |
| 最低锁定金 | 1 TAO | 1 TAO |
| 最近一次锁定金 | 144.91 TAO | 1 TAO |
| 两次注册的最短间隔 | 10,800 块，1.5 天 | 720 块 |
| 启动等待 | 0 | 0 |
| 现有子网 | 144 | 790 |

官方子网指南里的 128 个名额、180 天免疫期、1,000 TAO 最低锁定金都是旧值。

## 锁定金

每次注册后价格翻倍，再线性回落：

```text
价格 = 2 × 上次价格 − 上次价格 × 经过块数 / 14,400      （不低于 1 TAO）
```

过 14,400 块（2 天）回到上次的价格，约 4 天落到下限。2026 年下半年最近 26 次注册付了 86 到 262 TAO。

整笔锁定金会进入新子网的兑换池，成为初始 TAO。它不退给子网主。唯一的例外是 2025-10-02（区块 6,573,966）之前注册的子网，注销时退还锁定金减去已得子网主收入后的余额。网上“锁定金可退”的说法来自更早的规则。

<figure class="diagram trend">
  <strong>注册后锁定金的回落 · TAO</strong>
  <div class="plot">
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0L300 50L597 99.5L600 99.5V100H0Z" fill="currentColor" opacity=".09"/>
      <path d="M0 0L300 50L597 99.5L600 99.5" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <span style="left: 0%; --level: 0%"><b>200</b>刚注册</span>
    <span style="left: 50%; --level: 50%"><b>100</b>第 2 天</span>
    <span style="left: 100%; --level: 99.5%"><b>1</b>第 4 天</span>
  </div>
  <figcaption>假设上次支付 100 TAO，之后无人注册。报价翻倍后线性回落，最低 1 TAO。主网还要间隔 1.5 天才能再注册。</figcaption>
</figure>

## 注册时链上会建立什么

- 一个 netuid，和归注册者所有的子网主 hotkey；
- 一个兑换池，TAO 侧等于锁定金，alpha 侧按全网子网价格的中位数配出，流通量为 0；
- 一套默认参数，见 [参数速查](parameters.md)；
- 根网验证者自动成为子网主 hotkey 的父节点。

名额已满时注册会触发一次注销。需要排队的，锁定金先由链托管。如果满员且所有子网都在免疫期，注册失败，报 `SubnetLimitReached`。

## 启动

`btcli tx start-call --netuid <n>` 打开 alpha 交易和排放。主网没有等待时间，也没有截止日期。免疫期从注册算起，拖着不启动等于浪费免疫期，慢线价格也要到启动后才开始走。

启动后头几周 TAO 收入可能接近零，取决于能否过价格门槛。原因在 [子网份额](subnet-share.md#第一步资金成熟度折扣)：锁定金也算未成熟资金，折扣要几周才消退。

## 注销

触发条件有二：有人注册而名额已满；根权限主动移除。调低上限本身不会立即注销子网。候选是过了免疫期、平滑价格最低的子网，这里用的是没有打过资金折扣的价格。价格相同时，先注册的先走。

清算过程：

1. 池中的 TAO 按持有量分给持有人和链买下的 alpha；2026-06-04（区块 8,334,450）之后注册的子网，池内 alpha 也参与分母。属于链的那份回到链上。
2. 持有人应得的 TAO 直接进 coldkey 余额。
3. 注册押金、信念锁记录、Gamma、参数全部删除。
4. netuid 可以被后来者使用，新主人与旧子网没有关系。

持有人拿回的可能比注销前按市价算的多，也可能少，取决于池内外 alpha 的比例。清算分的是注销那一刻池里剩下的 TAO：在那之前别人卖出会取走一部分，剩下的人分到的数额随之改变（2026-06-04 之后注册的子网只会减少）。先卖还是等清算，要比较市价和“池中 TAO ÷ 参与分配的 alpha”，两条路都不保本。

## 子网主能做什么、不能做什么

能改的参数、每次修改的间隔见 [参数速查](parameters.md)。做不到的有：增发 alpha，暂停别人卖出，退回锁定金，阻止别人开同类子网。

可以转让：换 coldkey，整个账户一起搬。换子网主 hotkey 不改变所有权。[ORO 事件](../events/2026-07-oro-theft.md) 之后常见的建议是把所有权放进硬件多签。

也可以众筹租约：一群人凑锁定金，指定受益人经营，参与者按出资分成。租约型子网的 owner 份额至少 18%。

## 开子网前要准备的东西

这份清单是本 wiki 的建议，部分内容来自官方指南：

1. 在测试网跑通注册、评分、发奖整个流程。
2. 公开验证者代码，写清评分公式、数据来源、更新频率。
3. 找到至少一个外部验证者愿意运行。
4. 设定 `min_burn`，免得注册费低到能被一人占满席位。
5. 设好链上身份：名称、仓库、网站、联系方式。
6. 子网主 coldkey 放硬件或多签，日常操作用代理。
7. 想好没有合格矿工时奖励去哪：销毁、回收还是继续发。

## 沿革

| 日期 | 变化 |
|---|---|
| 2023-10-02 | 主网开放子网，名额 12 个（发布前由 9 改为 12），同月提到 32，由根网投票分配排放 |
| 2025-02-13 | dTAO：每个子网有代币；同时取消按排放注销 |
| 2025-09-25 | v3.2.8：恢复注销，按价格排序；名额 128，免疫 4 个月 |
| 2026-10-13 | 免疫期由 120 天缩为 60 天，管理密钥直接修改 |
| 2026-11-09 至 16 | 锁定金回落加快，注册间隔缩为 1.5 天 |
| 2026-11-23 | 名额 128 改为 160，见 [事件页](../events/2026-11-limit-160.md) |

## 来源

- 源码：[`subnets/subnet.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs)，[`coinbase/root.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/root.rs)，[`staking/remove_stake.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs)
- 官方：[Subnets](https://www.bittensor.com/docs/guides/subnets)
- 链上：`SubnetLimit`、`NetworkImmunityPeriod`、`NetworkLastLockCost`，2026-12-24
