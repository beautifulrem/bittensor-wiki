# TaoFlow

> **状态**：已失效（2025-11-04 至 2026-06-23）  
> **核对**：v3.2.10、v3.2.11、v411、v419、v421 及归档区块，2026-12-26
> **相关**：[排放规则变迁](emission-rules.md)、[烧毁惩罚](burn-penalty.md)

TaoFlow 按“净流入 TAO 的长期均值”给子网分排放。买入 alpha 记正，卖出记负。先看平滑后的净额是否高于下限，再算份额。它运行了七个半月。

## 公式

```text
S = (1 − a) × S + a × 本块净流入        半衰期约 30 天
份额 = max(0, S − L)^p / Σ               L 为负流量截断值，上线时 p = 1
```

这里的 S 是历史逐块流量的指数移动平均。已有旧值时，同一个块只更新一次，更新后清掉累计流量。旧值的系数是 `1 − a`，在初版默认设置下，大约 216,000 块后只保留一半。[^init]

### 为什么初始化差十亿倍

v3.2.10-334 用现价和平滑价格中较小的一个作为初值。v3.2.11-338 先清除旧均值，把同一初值再乘 10⁹。若较低价为 0.02，前者从 0.02 起算，后者从 20,000,000 起算，和以 rao 记录的交易同量级。初值的影响要经过数个半衰期才会变小。

[v3.2.11 发布记录](https://github.com/RaoFoundation/subtensor/releases/tag/v3.2.11-338)列出了临时退回价格、重置和重新启用流量的改动。两个标签最终的分配入口都调用流量算法。不能按发布记录中的每个提交推算主网分别运行了多久。[^restart]

### 负数一定分不到吗

下限 `L = max(配置的下限, min(0, 所有均值中的最小值))`。先减去 L，再把非正数归零，最后取幂并归一。以下取指数 1，三个子网的均值都是 6、−1、−3。[^cutoff]

| 下限配置 | 本轮 L | 扣除下限后 | 份额 |
|---|---:|---|---|
| 0 | 0 | 6、0、0 | 100%、0、0 |
| −2（假设） | −2 | 8、1、0 | 8/9、1/9、0 |

只要使用零下限，均值为正的末名也有份。2026 年 4 月三个 Covenant 子网排放归零时用的是零下限，见[具体区块](../events/2026-04-covenant-exit.md#三次排放归零)。

### 后期还要扣协议自己的流量

v411 的注册流程已把注册费中实际买入的 TAO 记为流入。到 v419，另一笔账还会把协议注资和买入记正，把根网卖出记负。两笔各自平滑，再看 `NetTaoFlowEnabled` 是否要求扣掉协议成本。[^net]

假设用户均值为 6、3、0，协议均值为 12、6、−2。只对协议账里的**正数**乘缩放系数。这里取用户正数合计除以协议正数合计，得到 `9 / 18 = 0.5`，系数最多取 1；分母为零时取 0。

| 子网 | 用户均值 | 扣除的协议成本 | 用于分配的净额 |
|---|---:|---:|---:|
| 甲 | 6 | 12 × 0.5 | 0 |
| 乙 | 3 | 6 × 0.5 | 0 |
| 丙 | 0 | −2，不乘系数 | 2 |

在零下限、指数 1 下，开关打开时只有丙有份。若关闭，则按用户均值分，甲乙各拿 2/3、1/3。协议卖出使丙的成本为负，扣掉负数反而加分。[^cost]

归档节点在区块 8,283,785、8,305,598 和 8,466,529 读到该开关为真，下限为 0，指数为 1。到 8,466,531，开关仍读作真，运行时却已是 v421，分配入口改走价格。要复原历史，除了查值，还要看当时有没有调用这段计算。

## 为什么换上它

dTAO 用平滑价格分配，早期高价的子网即使资金持续流出，也能靠惯性多吃几个月。团队想让分配跟着当期的真实买卖走。

## 为什么又换掉

- **流量能买**。子网团队拿矿工奖励或国库回购自己的 alpha，就能抬高流量，换来更多排放。
- **销毁泛滥**。把矿工奖励导向自己的 UID 并销毁，减少卖出，流量就好看。2026 年 4 月 16 日，128 个子网里有 67 个销毁了 99% 以上的矿工奖励，只有 20 个一点没烧。
- **两极分化**。2026 年 5 月 31 日（UTC），128 个子网中有 77 个排放为零。
- **与价格脱节**。市值不低的子网遇到一波获利了结，排放就断。

以上统计来自第三方报道和链上读数。[^src]

<figure class="diagram proportion">
  <strong>TaoFlow 时期的一次全网快照 · 子网数</strong>
  <div class="segments" aria-hidden="true"><i style="flex: 77"></i><i style="flex: 51"></i></div>
  <div class="legend">
    <span>排放为零 <b>77</b></span>
    <span>有排放 <b>51</b></span>
  </div>
  <figcaption>2026-05-31，区块 8,305,598。128 个子网中，约六成当时分不到 TAO。</figcaption>
</figure>

## 替代者

2026 年 6 月 23 日的 v421 回到平滑价格，同时加入烧毁惩罚，直接针对第二条。半年后，流量的想法以另一种形式回来：12 月启用的 [资金成熟度折扣](../mechanisms/subnet-share.md#第一步资金成熟度折扣) 用流入时间来打折，另有一个资金流门槛写好了但没开。

[^src]: 三方：销毁数字见 [FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)（引 taostats 2026-04-16 数据）。77 个子网排放为零见链上读数（区块 8,305,598）。
[^init]: 源码：[v3.2.10-334 `get_ema_flow`](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L36-L75)、[平滑系数默认值](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/lib.rs#L1300-L1317)。
[^restart]: 源码：[旧初值](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L76-L84)、[新初值](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/coinbase/subnet_emissions.rs#L77-L86)、[`get_shares`](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/coinbase/subnet_emissions.rs#L217-L221)、[清空均值](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/migrations/migrate_init_tao_flow.rs#L14-L30)、[升级调用](https://github.com/RaoFoundation/subtensor/blob/v3.2.11-338/pallets/subtensor/src/macros/hooks.rs#L159-L165)。
[^cutoff]: 源码：[v3.2.10-334 `get_lower_limit`](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L87-L99)、[截断后取幂归一化](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/subnet_emissions.rs#L180-L216)、[下限和指数默认值](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/lib.rs#L1283-L1299)。
[^net]: 源码：[注册入账](https://github.com/RaoFoundation/subtensor/blob/v3.4.0-411/pallets/subtensor/src/subnets/registration.rs#L102-L125)、[v3.4.5-419 开关](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/lib.rs#L1640-L1650)、[协议流入](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/run_coinbase.rs#L101-L155)、[根网卖出](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/staking/claim_root.rs#L196-L214)。官方：[v411 发布说明](https://github.com/RaoFoundation/subtensor/releases/tag/v3.4.0-411)。
[^cost]: 源码：[v3.4.5-419 `get_shares_flow` 的正负分支](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/subnet_emissions.rs#L244-L305)、[截断与实际入口](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/subnet_emissions.rs#L308-L336)、[v421 的分配入口](https://github.com/RaoFoundation/subtensor/blob/v3.4.6-421/pallets/subtensor/src/coinbase/subnet_emissions.rs#L336-L373)。链上：以上区块读取 `System.LastRuntimeUpgrade`、`NetTaoFlowEnabled`、`TaoFlowCutoff` 和 `FlowNormExponent`。
