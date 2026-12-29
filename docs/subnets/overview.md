<script setup lang="ts">
import SubnetBoard from "../.vitepress/theme/SubnetBoard.vue";
</script>

# 头部子网一览

> **状态**：快照  
> **核对**：主网区块 9,786,638（2026-12-23 16:41 UTC）。12 月 26 日复算，网页与仓库读于 12 月 24 日。<br>
> **相关**：[个案笔记](cases.md)、[子网份额](../mechanisms/subnet-share.md)

在区块 9,786,638，分到 TAO 最多的三个子网分别提供显卡出租、模型推理和机密计算。按这个区块的速度折算，排第一的 Lium 每天约分到 458.4 TAO。

这里选取 15 个子网，保留它们在该区块的实际名次。**日额**用这一个区块的池内注资和协议买入之和乘以 7,200，实际每天的分配会变。**市值**用当时池价乘以池内和池外的 alpha 总数，未计卖出冲击。K 表示千。

<SubnetBoard />

<details>
<summary>15 个子网的发放、价格和市值</summary>

| 排名 | 子网 | 做什么 | TAO/天 | 价格 τ | 市值 τ |
|---:|---|---|---:|---:|---:|
| 1 | SN51 Lium | GPU 出租 | 458.4 | 0.1021 | 684K |
| 2 | SN64 Chutes | 模型推理 | 258.9 | 0.0551 | 386K |
| 3 | SN4 Targon | 机密计算 | 221.2 | 0.0456 | 320K |
| 4 | [SN120 Affine](affine.md) | 模型改进 | 195.5 | 0.0417 | 209K |
| 5 | SN8 Vanta | 交易竞赛 | 176.8 | 0.0381 | 261K |
| 7 | SN53 engy | 可验证推理 | 125.5 | 0.0284 | 193K |
| 9 | SN44 Autonomy | 原视频分析，转向智能体 | 109.2 | 0.0246 | 166K |
| 11 | SN107 Minos | 基因分析竞赛 | 92.3 | 0.0200 | 59K |
| 12 | [SN3 Teutonic](teutonic.md) | 模型训练竞赛 | 91.3 | 0.0200 | 137K |
| 14 | SN114 bitts.io | 原上下文压缩，现为应用 | 73.5 | 0.0168 | 52K |
| 15 | SN75 Hippius | 存储 | 70.1 | 0.0160 | 102K |
| 17 | SN56 Gradients | 训练与压缩锦标赛 | 63.1 | 0.0144 | 98K |
| 22 | SN15 ORO | 智能体代码竞赛 | 49.1 | 0.0118 | 35K |
| 46 | SN62 Ridges | 智能体代码竞赛 | 14.1 | 0.0060 | 38K |
| 52 | SN1 Apex | 算法竞赛 | 8.4 | 0.0049 | 33K |

</details>

<details>
<summary>首页前 24 名里另外 11 个子网做什么</summary>

首页用的是另一个区块，名单不完全相同。以下只记业务，资料读于 12 月 29 日。

| 子网 | 做什么 | 资料 |
|---|---|---|
| SN9 iota | 多方合练大模型 | 官方：[IOTA](https://iota.macrocosmos.ai/) |
| SN110 Green Compute | 绿电 GPU 推理 | 三方：[OpenTAO](https://opentao.ai/beginner/subnets/110-green-compute) |
| SN135 Layer 1 | 长约 GPU 算力 | 三方：[社群日报 12-09](http://1t1b.ai/2026-12-09/) |
| SN28 SayGM | 大模型接口网关 | 三方：[Chutes 的接入说明](https://chutes.ai/news/chutes-models-are-now-on-saygm) |
| SN68 NOVA | 药物分子筛选竞赛 | 官方：[Metanova Labs](https://www.metanova-labs.ai/) |
| SN92 REAX | 小型决策模型推理 | 三方：[SubnetRadar](https://subnetradar.com/subnet/92) |
| SN93 Bitcast | 创作者广告投放 | 官方：[Bitcast](https://bitcast.network/) |
| SN35 TTedu | 直播授课 | 三方：[SubnetRadar](https://subnetradar.com/subnet/35) |
| SN5 Hone | 编程题与训练数据 | 官方：[验证者代码](https://github.com/hone-subnet-org/hone-subnet)；三方：[SubnetRadar](https://subnetradar.com/research/subnets/5) |
| SN34 Yugos | 模型路由竞赛 | 官方：[Yugos](https://github.com/BitMind-AI/yugos) |
| SN116 Carbon | 物理仿真竞赛 | 官方：[Carbon](https://github.com/carbonphysicsai/Carbon) |

</details>

## 矿工奖励到了谁手里

上图右列和下表读各机制最近写入的 `Incentive`，只取非零项。排除子网主 hotkey 及同一子网主 coldkey 名下的其他 UID，余下称为**外部**。每行先数外部 UID，再按 coldkey 合并。头名占比等于最大外部 coldkey 的激励除以外部激励之和。这里能看到评分分布，实际到账还受押金等因素影响。[^scope]

<details>
<summary>15 个子网的外部矿工和头名占比</summary>

| 子网 | 外部 UID / coldkey | 头名占比 | 说明 |
|---|---:|---:|---|
| Lium | 66 / 64 | 86.0% | 按单个 UID 看最大为 83.1%。机主的租金另计 |
| Chutes | 15 / 15 | 18.8% | 发放前五名中最分散 |
| Targon | 3 / 3 | 67.4% | 另有一项归子网主，原始值为 2，总和 65,534 |
| Affine | 机制 0 为 1 / 1，机制 1 为 172 / 34 | 100%、12.7% | 矿工预算约按 9∶1 划给两机制。该网另有总发放的 80% 直接销毁 |
| Vanta | 17 / 15 | 95.5% | 头名汇集了大部分激励 |
| engy | 6 / 6 | 49.5% | |
| Autonomy | 机制 0 为 0 / 0，机制 1 为 3 / 1 | 无、100% | 本块只给机制 1 分配矿工预算 |
| Minos | 机制 0 为 20 / 20，机制 1 为 1 / 1 | 80.0%、100% | 两机制合计 21 个不同的外部 coldkey |
| Teutonic | 18 / 12 | 27.4% | [发放向量](../mechanisms/emission-split.md)中另有约 69.6% 直接销毁 |
| bitts.io | 10 / 10 | 53.9% | |
| Hippius | 68 / 15 | 99.8% | 头名为付款池，下游分配另计 |
| Gradients | 9 / 9 | 38.4% | 还有一项归子网主 |
| ORO | 30 / 26 | 99.3% | |
| Ridges | 0 / 0 | 无 | 全部指向子网主名下的 UID，配置为回收 |
| Apex | 3 / 3 | 44.0% | 子网主名下约 54.8%，在矿工预算内截留并销毁 |

</details>

### 三种分母

用 Apex 的实数算一遍。四项原始分数是 5,382、13,056、11,210、35,885。最后一项归子网主。取样时该网的拆分向量里直接销毁为 0，矿工预算约为参与者侧发放的 41%。[^split]

| 问题 | 计算 | 答案 |
|---|---|---:|
| 子网主名下占矿工激励多少 | 35,885 / 65,533 | 54.8% |
| 最大外部收款者占原矿工激励多少 | 13,056 / 65,533 | 19.9% |
| 在剩余的外部激励里占多少 | 13,056 / (5,382 + 13,056 + 11,210) | 44.0% |

所以这里的 54.8% 对应矿工预算这一层。粗略折到整个子网的参与者侧发放约为 `41% × 54.8% ≈ 22.5%`。不能直接拿 54.8% 和 Teutonic 发放向量里的 69.6% 比。精确数量还要看结算事件。

头名也可能是汇总后再付款的账户。以 Lium 为例，机主分别查[租金付款](https://docs.lium.io/providers/portal/payments)和[子网发放](https://docs.lium.io/providers/rewards/payouts)。即使两项都用 alpha，激励表也无法给出总租金。

## 全网情况

只看机制 0，按以下顺序把每个子网归入第一条符合的行。门槛按未四舍五入的数判断。

| 机制 0 的非零激励分布 | 子网数 |
|---|---:|
| 全部指向子网主名下 | 28 |
| 子网主占一半或更多，仍有外部项 | 23，其中恰好一半的有 2 个 |
| 子网主不足一半，只有一个外部 coldkey | 24 |
| 子网主不足一半，多个外部 coldkey | 67 |

另按人数看，142 个子网中，**43 个子网至少有 10 个外部 coldkey**，其中 16 个至少有 50 个。若合并同块有正预算的各机制，并在每个子网内去重，至少 10 个的子网增至 44 个。Affine 的两个机制各有 1 和 34 个外部 coldkey，合并后仍为 34 个。一个主体可以控制多个 coldkey。[^multi]

按同一高度的 `ValidatorPermit` 和 `LastUpdate` 统计，持有许可且最近 7,200 块内更新过权重的 UID 数，中位数为 6。这个数也不代表有 6 家独立机构做过评测。

## 怎么更新这张表

```bash
btcli subnets list
btcli query metagraph --netuid <n> --json
```

重建这一块的日额，用 `(SubnetTaoInEmission + SubnetExcessTao) × 7,200 / 10⁹`。例如 SN51 的两项折算为 98.54 和 359.88 TAO/天。若只读第一项，会把 458.42 算成 98.54。

重建一次真实结算，要固定结算块，按机制读 `IncentiveAlphaEmittedToMiners`，再用当时的 UID 归属汇总。核对 `MinerBurned` 时要再看 `RecycleOrBurn`，前者同时统计回收和销毁。剩余部分还可能补押金或自动质押。不能用今天的 UID 归属替代历史记录。[^events]

或看 [taostats](https://taostats.io/subnets)、[tao.app](https://tao.app)。各站对份额和市值的算法略有不同，对比时用同一家。
[^scope]: 链上：主网区块 9,786,638 的 `Incentive`、`Keys`、`Owner`、`SubnetOwner`、`SubnetOwnerHotkey`，按当时登记的归属合并。源码：[子网主名下的有效 UID](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L700-L731)。
[^split]: 链上：同块 SN1 的 `SubnetEmissionWeights`、`Incentive`、`RecycleOrBurn`。源码：[v602 发放向量先拆预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L403-L433)、[后续截留比例](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L843-L852)。
[^multi]: 链上：同块的 `MechanismCountCurrent`、`MechanismEmissionSplit` 和各机制激励。官方：[v602 多机制共用 UID](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/mechanisms.mdx#L6-L12)。
[^events]: 源码：[v602 Yuma 逐机制事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L119-L142)、[Null 逐机制事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L445-L486)、[回收、销毁及抵押处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L772-L840)。
