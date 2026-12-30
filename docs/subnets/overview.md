<script setup lang="ts">
import SubnetBoard from "../.vitepress/theme/SubnetBoard.vue";
</script>

# 头部子网一览

> **状态**：快照<br>
> **核对**：主表取自主网区块 9,786,638（2026-12-23 16:41 UTC），12 月 26 日复算；补充对照区块 9,820,830 / 9,820,880（2026-12-28）与首页快照区块 9,829,424（2026-12-29）。<br>
> **相关**：[个案笔记](cases.md)、[子网份额](../mechanisms/subnet-share.md)

Finney 主网区块 9,786,638（2026 年 12 月 23 日）快照中，全网 TAO 排放份额居前的三个子网依次主营 GPU 算力租赁（SN51 Lium，折算日额约 458.4 TAO）、无服务器模型推理（SN64 Chutes）与机密虚拟机计算（SN4 Targon）。

主表选取 15 个代表性子网，保留它们在区块 9,786,638 的实际名次。**日额**取单块的池内注资与协议买入之和乘以 7,200，随后续流量与价格变化而波动。**市值**按当时池价乘以池内外 alpha 总量估算，未扣除大额卖出滑点。K 表示千。

<SubnetBoard />

<details>
<summary>15 个子网的发放、价格和市值</summary>

| 排名 | 子网 | 业务范围 | TAO/天 | 价格 τ | 市值 τ |
|---:|---|---|---:|---:|---:|
| 1 | [SN51 Lium](lium.md) | GPU 出租 | 458.4 | 0.1021 | 684K |
| 2 | [SN64 Chutes](chutes.md) | 模型推理 | 258.9 | 0.0551 | 386K |
| 3 | [SN4 Targon](targon.md) | 机密计算 | 221.2 | 0.0456 | 320K |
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
<summary>首页前 24 名其余 11 个子网的业务范围</summary>

首页快照读自区块 9,829,424（全网 145 个非根子网），前 24 名与区块 9,786,638 略有出入，其余 11 个入围子网的业务范围核对于 2026 年 12 月 29 日：

| 子网 | 业务范围 | 资料 |
|---|---|---|
| [SN9 iota](iota.md) | 流水线并行大模型训练 | 官方：[IOTA](https://iota.macrocosmos.ai/)；论文：[arXiv:2507.17766](https://arxiv.org/abs/2507.17766) |
| SN110 Green Compute | 绿电 GPU 推理 | 三方：[OpenTAO](https://opentao.ai/beginner/subnets/110-green-compute) |
| SN135 Layer 1 | 长约 GPU 算力 | 三方：[社群日报 12-09](http://1t1b.ai/2026-12-09/) |
| SN28 SayGM | 大模型接口网关 | 三方：[Chutes 的接入说明](https://chutes.ai/news/chutes-models-are-now-on-saygm) |
| SN68 NOVA | 药物分子与纳米抗体筛选竞赛 | 官方：[Metanova Labs](https://www.metanova-labs.ai/)；源码：[nova](https://github.com/metanova-labs/nova) |
| SN92 REAX | 小型决策模型推理 | 三方：[SubnetRadar](https://subnetradar.com/subnet/92) |
| SN93 Bitcast | 创作者广告投放 | 官方：[Bitcast](https://bitcast.network/) |
| SN35 TTedu | 直播授课 | 三方：[SubnetRadar](https://subnetradar.com/subnet/35) |
| SN5 Hone | 编程题与训练数据 | 官方：[验证者代码](https://github.com/hone-subnet-org/hone-subnet)；三方：[SubnetRadar](https://subnetradar.com/research/subnets/5) |
| SN34 Yugos | 模型路由竞赛 | 官方：[Yugos](https://github.com/BitMind-AI/yugos) |
| SN116 Carbon | 物理仿真竞赛 | 官方：[Carbon](https://github.com/carbonphysicsai/Carbon) |

</details>

## 外部矿工激励集中度

外部矿工集中度统计读取各机制最近写入的 `Incentive` 向量，仅统计非零项：排除子网主 hotkey 及同一子网主 coldkey 名下的其他 UID 后，余下席位统称**外部**。每行先数外部 UID，再按 coldkey 去重合并；头名占比等于最大外部 coldkey 的激励除以外部激励之和。该指标反映链上评分分布，实际到账额还受注册押金抵扣或链下矿池二次分账影响。[^scope]

<details>
<summary>15 个子网的外部矿工和头名占比</summary>

| 子网 | 外部 UID / coldkey | 头名占比 | 说明 |
|---|---:|---:|---|
| Lium | 66 / 64 | 86.0% | 单个 UID 最大占 83.1%（指定销毁位 UID 47 用独立 coldkey 登记，按链上归属计入外部）；机主租金另计 |
| Chutes | 15 / 15 | 18.8% | 发放前五名中最分散 |
| Targon | 3 / 3 | 67.4% | 另有一项归子网主，原始值为 2，总和 65,534 |
| Affine | 机制 0 为 1 / 1，机制 1 为 172 / 34 | 100%、12.7% | 矿工预算约按 9∶1 划给两机制。该网另有总发放的 80% 直接销毁 |
| Vanta | 17 / 15 | 95.5% | 头名汇集了大部分激励 |
| engy | 6 / 6 | 49.5% | |
| Autonomy | 机制 0 为 0 / 0，机制 1 为 3 / 1 | 无、100% | 本块只给机制 1 分配矿工预算 |
| Minos | 机制 0 为 20 / 20，机制 1 为 1 / 1 | 80.0%、100% | 两机制合计 21 个不同的外部 coldkey |
| Teutonic | 18 / 12 | 27.4% | [拆分向量](../mechanisms/emission-split.md)中另有约 69.6% 直接销毁；12-28 区块 9,820,880 头名外部占比升至 62.0% |
| bitts.io | 10 / 10 | 53.9% | |
| Hippius | 68 / 15 | 99.8% | 头名 UID 238 为跨链汇总账户，下游存储节点分配在 Hippius L1 另计 |
| Gradients | 9 / 9 | 38.4% | 还有一项归子网主 |
| ORO | 30 / 26 | 99.3% | |
| Ridges | 0 / 0 | 无 | 全部指向子网主名下的 UID，配置为回收 |
| Apex | 3 / 3 | 44.0% | 子网主名下约 54.8%，在矿工预算内截留并销毁 |

</details>

### 三种分母

用 SN1 Apex 的原始读数核对分母差异。四项非零激励原始分数为 5,382、13,056、11,210、35,885，最后一项归子网主名下。取样时该网拆分向量里的直接销毁槽位为 0，矿工预算约占参与者侧总发放的 41%。[^split]

| 计量口径 | 计算式 | 占比 |
|---|---|---:|
| 子网主名下占矿工激励比例 | 35,885 / 65,533 | 54.8% |
| 最大外部收款方占原矿工激励比例 | 13,056 / 65,533 | 19.9% |
| 最大外部收款方占剩余外部激励比例 | 13,056 / (5,382 + 13,056 + 11,210) | 44.0% |

这里的 54.8% 仅以矿工预算为分母；折算到整个子网参与者侧发放约为 `41% × 54.8% ≈ 22.5%`，不能直接与 Teutonic 拆分向量里的 69.6% 直接销毁槽位横向相减。精确到账数量仍须核对结算事件。

链上头名地址也可能是项目方的归集或销毁专户。以 [SN51 Lium](lium.md) 为例，验证者源码硬编码的闲置销毁位 UID 47 使用独立于子网主的 coldkey，链上扫描会将其归入外部头名；真实机主则分别通过[租金结算](https://docs.lium.io/providers/portal/payments)和[子网排放](https://docs.lium.io/providers/rewards/payouts)两条路径收款，仅读链上 `Incentive` 向量无法还原总租金。

## 全网情况

在区块 9,786,638（全网 142 个非根子网），仅看机制 0，按互斥优先级将每个子网归入首条匹配类别（门槛按未四舍五入原值判定）：

| 机制 0 的非零激励分布 | 子网数 |
|---|---:|
| 全部指向子网主名下 | 28 |
| 子网主占一半或更多，仍有外部项 | 23，其中恰好一半的有 2 个 |
| 子网主不足一半，只有一个外部 coldkey | 24 |
| 子网主不足一半，多个外部 coldkey | 67 |

按参与钱包数统计，142 个子网中有 **43 个子网至少有 10 个外部 coldkey**，其中 16 个至少有 50 个。合并同块有正预算的各机制并在子网内去重后，至少 10 个外部 coldkey 的子网增至 44 个（例如 Affine 的机制 0 与机制 1 各有 1 个和 34 个外部 coldkey，合并去重后仍为 34 个）。单一主体可以控制多个 coldkey。[^multi]

五天后的主网区块 9,820,830 / 9,820,880（2026-12-28）复测显示：全网已注册非根子网增至 **145 个**（160 个上限中余 15 个空位），其中 120 个子网席位满员，130 个子网的席位上限设为 256。全网 35,949 个已注册席位中，仅有 5,162 个拿到非零矿工激励（占 `14.4%`），**单个子网获奖外部 coldkey 的全网中位数仅为 2 个**。同期头部份额也有明显位移：SN51 升至 `15.36%`（约 `553 TAO/天`），SN120 升至 `5.03%`，SN9 为 `3.03%`，SN3 升至 `2.90%`；SN3 头名外部钱包占外部矿工激励的比例，则从 12 月 23 日的 `27.4%` 升至 `62.0%`（18 个获奖外部席位归属 12 个钱包）。

按区块 9,786,638 的 `ValidatorPermit` 与 `LastUpdate` 统计，持有许可且最近 7,200 块内更新过权重的 UID 数，全网中位数为 6。该数字统计链上活跃写权席位，不代表有 6 家独立机构各自运行了评测任务。

## 快照复算命令与事件核对

```bash
btcli subnets list
btcli query metagraph --netuid <n> --json
```

重建单块折算日额，使用 `(SubnetTaoInEmission + SubnetExcessTao) × 7,200 / 10⁹`。在区块 9,786,638，SN51 的两项分别折算为 98.54 和 359.88 TAO/天；若漏算协议买入池外的 `SubnetExcessTao`，会把 458.42 TAO/天少算成 98.54 TAO/天。

重建单次 tempo 的真实结算，需要固定结算块高度，按机制读取 `IncentiveAlphaEmittedToMiners` 事件，再结合该块当时的 UID 归属汇总。核对 `MinerBurned` 时须同时查 `RecycleOrBurn`，因为 `MinerBurned` 字段同时计入回收与销毁；其余部分还可能先补齐注册押金或自动转入质押仓位，不能拿今天的 UID 归属回推历史区块。[^events]

第三方聚合面板可参考 [taostats](https://taostats.io/subnets) 与 [tao.app](https://tao.app)。各站点对流通市值和份额的口径不同，纵向对比时应固定同一数据源。

[^scope]: 链上：主网区块 9,786,638 的 `Incentive`、`Keys`、`Owner`、`SubnetOwner`、`SubnetOwnerHotkey`，按该块登记的归属合并；补充对照主网区块 9,820,830 与 9,820,880（2026-12-28）。源码：[子网主名下的有效 UID](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L700-L731)。
[^split]: 链上：区块 9,786,638 SN1 的 `SubnetEmissionWeights`、`Incentive`、`RecycleOrBurn`。源码：[v602 拆分向量先拆预算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L403-L433)、[后续截留比例](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L843-L852)。
[^multi]: 链上：同块的 `MechanismCountCurrent`、`MechanismEmissionSplit` 和各机制激励。官方：[v602 多机制共用 UID](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/mechanisms.mdx#L6-L12)。
[^events]: 源码：[v602 Yuma 逐机制事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L119-L142)、[Null 逐机制事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/null_epoch.rs#L445-L486)、[回收、销毁及押金处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L772-L840)。
