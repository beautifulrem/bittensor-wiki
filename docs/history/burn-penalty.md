<script setup lang="ts">
import BurnLab from "../.vitepress/theme/BurnLab.vue";
</script>

# 烧毁惩罚

> **状态**：已失效（2026-06-23 至 2026-12-15）<br>
> **核对**：v421、v430、v440、v501、v505、v602 源码，2026-12-26<br>
> **相关**：[子网份额](../mechanisms/subnet-share.md)、[子网内部拆分](../mechanisms/emission-split.md)、[TaoFlow](taoflow.md)

在 2026 年下半年的烧毁惩罚下，销毁一半矿工奖励通常会让子网分到的 TAO 减少不止一半：链先按未销毁比例给子网权重打折并重新归一化，叠加三次方价格门槛后还会遭受二次压缩。

规则从 2026-06-23 的 v421 开始，主网到 v502 仍在用。取消惩罚的代码见 v505 标签，2026-12-15 随运行时 506 生效。

## 扣的是哪一笔

`MinerBurned` 的分母是当轮分配给矿工的激励总额。分子是发往子网主关联 hotkey 后实际被扣下的部分，销毁和回收都算。没有矿工激励时记 0。后期拆分向量里的 `burn`、`recycle` 在每块就处理掉了，不能再算进这个分子。[^ratio]

<BurnLab />

## 同一笔扣款在四种版本下的结果

假设只有甲乙两个子网，平滑价格相同。甲的根比例为 1/4，乙为 1/2。上轮两网各分配了 40 枚矿工激励，甲扣下 20 枚，乙没有扣款。两网都能正常领 TAO。[^paths]

| 代码 | 甲与乙的相对权重 | 甲最后的份额 |
|---|---|---:|
| v421 | 甲为 1/4 × 1/2，乙为 1/2 | 1/5 |
| v432 | 不再乘根比例，甲为 1/2，乙为 1 | 1/3 |
| v440 至 v502 | 从 1/3 和 2/3 出发，再过价格门槛 | 按下例约 21.95% |
| v505 的新规则 | 不再乘烧毁折扣。两网等价，过同一道门槛 | 1/2 |

第三行假设门槛为 1/3，指数为 3。甲、乙通过比例为 1/2 和 8/9。乘回原来份额，得到 1/6、16/27。甲最终占 `(1/6) ÷ (1/6 + 16/27) = 9/41`。若两网都扣光，权重总和为零，代码会回到原价格占比，然后再过门槛。[^gate]

## 来由

[TaoFlow](taoflow.md) 时期，截留并销毁矿工奖励以消除矿工卖盘成了普遍做法：据 FalconX 引述的 Taostats 2026 年 4 月 16 日快照，全网 128 个子网中有 67 个销毁了 99% 以上的矿工奖励。[^taoflow-burn] v421 退回价格模型时同步引入烧毁惩罚，试图把排放导向真实发放矿工报酬的子网。

## 效果与绕法

`get_owner_hotkeys` 只检查归属于子网主同一个 `coldkey` 名下的关联 `hotkey`（以及 `SubnetOwnerHotkey`）。惩罚上线后，子网团队只要把高分投给另一把独立外部 `coldkey` 控制的席位，链上 `MinerBurned` 就读作 `0`，不再触发份额折扣，团队随后可以在链下处置或锁仓这笔 alpha。

2026-12-23 主网区块 9,786,638 的 [全网取样](../subnets/overview.md#全网情况) 中，142 个子网只看机制 0，有 28 个的非零激励全部指向子网主名下，另有 23 个至少一半指向子网主名下。是否有预算分给这一机制、截留后是回收还是销毁，要分别查。链下转付或用独立 `coldkey` 接奖励都不会出现在 `MinerBurned` 里。

新子网刚启动的头几周往往还没有合格矿工，把矿工预算留在子网主名下销毁，可以避免发给刷分脚本。但在 `v440` 至 `v502` 叠加三次方价格门槛后，销毁一半矿工奖励会先把未归一权重砍半（使上例甲进入门槛前的占比从 `1/2` 降为 `1/3`），再在三次方门槛上遭到二次压缩（最终从 `50%` 掉到 `21.95%`），反而促使团队改走独立钱包绕开统计。

## 取消

Etao（v481，2026 年 10 月 19 日）允许子网主自定拆分向量，起初要求矿工槽位至少 33%，且 `burn`、`recycle` 两栏必须为 0。到 v505（12 月 15 日随运行时 506 生效），协议一并去掉了烧毁折扣、取消了矿工 33% 下限，并放开拆分向量中的直接 `burn` 与 `recycle` 槽位。v602 源码仍保留 `MinerBurned` 存储，注释写明仅供观测。

假设某子网在 v602 下把总额的 40% 划给矿工，其中一半因流向关联子网主的 UID 被截留，外部矿工实得总额的 20%。此时 `MinerBurned` 显示 50%，拆分向量的矿工槽位仍是 40%。这三个百分数各有自己的分母。[^today]

## 一处容易查错的地方

GitHub 仓库里 2026 年 8 月有过一对提交，先删掉烧毁折扣再加回来。两者都在 v445 标签之前，主网没有跑过没有惩罚的版本。只看提交记录会得出“8 月曾经取消”的错误结论。

## 取消后的影响

销毁矿工奖励不再直接扣减子网的 TAO 份额。间接影响仍在：销毁的 alpha 不会进入兑换池卖出，能减少池内卖压，但外部矿工拿不到报酬，子网难以维持真实算力与任务供给。

## 自测练习

<details>
<summary>练习：在 v440 至 v502 规则下（甲乙慢线相同、门槛 θ = 1/3、指数 3），若甲把上轮矿工激励烧掉了 75%（留给矿工 25%），乙一点没烧，甲最终还能拿到多少 TAO 份额？</summary>

只能拿到约 `4.55%`（`1,853 / 40,765`）。逐步复算：第一，乘烧毁折扣后甲、乙未归一权重变为 `0.25` 与 `1.00`，先归一得价格占比 `s_甲 = 1/5`、`s_乙 = 4/5`。第二，过门槛 `θ = 1/3`：甲的 `(θ / s_甲)³ = (5/3)³ = 125/27`，通过比例 `1 / (1 + 125/27) = 27/152`；乙的 `(θ / s_乙)³ = (5/12)³ = 125/1728`，通过比例 `1728/1853`。第三，乘回各自占比得 `w_甲 = (1/5) × (27/152) = 27/760`，`w_乙 = (4/5) × (1728/1853) = 6912/9265`，最终甲占 `w_甲 / (w_甲 + w_乙) = 1,853 / 40,765 ≈ 4.55%`。销毁 `75%` 矿工奖励后，经门槛放大，甲的 TAO 份额从 `50%` 跌到 `4.55%`。

</details>

## 来源

- 源码：[v440 `subnet_emissions.rs`](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/coinbase/subnet_emissions.rs)、[v602 同文件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs)
- 源码：[v505 同文件](https://github.com/RaoFoundation/subtensor/blob/v505/pallets/subtensor/src/coinbase/subnet_emissions.rs)（发布页没有提到这项改动）
- 官方：[V505 发布页](https://www.bittensor.com/releases/v505-upgrade)，[PR #2781](https://github.com/RaoFoundation/subtensor/pull/2781)

[^taoflow-burn]: 三方：[FalconX 报告](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure) 引述 Taostats 2026-04-16 统计。
[^ratio]: 源码：[v421 按去向扣款](https://github.com/RaoFoundation/subtensor/blob/v3.4.6-421/pallets/subtensor/src/coinbase/run_coinbase.rs#L618-L645)、[`MinerBurned` 的分母](https://github.com/RaoFoundation/subtensor/blob/v3.4.6-421/pallets/subtensor/src/coinbase/run_coinbase.rs#L673-L678)、[v502 每块直接拆分](https://github.com/RaoFoundation/subtensor/blob/v502/pallets/subtensor/src/coinbase/run_coinbase.rs#L343-L350)、[矿工结算](https://github.com/RaoFoundation/subtensor/blob/v502/pallets/subtensor/src/coinbase/run_coinbase.rs#L679-L699)、[统计](https://github.com/RaoFoundation/subtensor/blob/v502/pallets/subtensor/src/coinbase/run_coinbase.rs#L738-L743)。
[^paths]: 源码：[v421](https://github.com/RaoFoundation/subtensor/blob/v3.4.6-421/pallets/subtensor/src/coinbase/subnet_emissions.rs#L336-L373)、[v430](https://github.com/RaoFoundation/subtensor/blob/v430/pallets/subtensor/src/coinbase/subnet_emissions.rs#L354-L373)、[v432](https://github.com/RaoFoundation/subtensor/blob/v432/pallets/subtensor/src/coinbase/subnet_emissions.rs#L354-L388)、[v505](https://github.com/RaoFoundation/subtensor/blob/v505/pallets/subtensor/src/coinbase/subnet_emissions.rs#L350-L362)。v430 中的变更随 v432 进入主网。
[^gate]: 源码：[v440 先扣再过门槛](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/coinbase/subnet_emissions.rs#L355-L393)、[`apply_emission_gate`](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/coinbase/subnet_emissions.rs#L440-L485)、[v502 的零权重回退](https://github.com/RaoFoundation/subtensor/blob/v502/pallets/subtensor/src/coinbase/subnet_emissions.rs#L354-L394)。
[^today]: 源码：[v602 矿工奖励处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L771-L807)、[`MinerBurned` 只记录结果](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L843-L852)。
