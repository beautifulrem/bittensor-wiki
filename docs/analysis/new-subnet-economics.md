<script setup lang="ts">
import BusinessLab from "../.vitepress/theme/BusinessLab.vue";
</script>

# 新子网的账

> **类型**：分析，含估算和作者判断  
> **数据截至**：2026-12-24，TAO 约 164 至 170 美元。12-26 按历史区块复核。<br>
> **相关**：[子网生命周期](../mechanisms/subnet-lifecycle.md)、[子网份额](../mechanisms/subnet-share.md)、[补贴与真实需求](subsidy-vs-demand.md)

在 2026 年 12 月 24 日前抽取的 26 次注册中，锁定金为 86 至 262 TAO。用当周报价估算，约 1.4 万至 4.5 万美元。开网以后还要负担评测、开发和运维，能拿到多少发放则取决于子网表现和分配规则。

## 四方参与者的收入与硬成本

一个子网能否转起来，取决于四个角色的账本能不能同时算平。链上奖励全部以代币计价，而服务器、电费与工程师工资大多按法币支出：

| 角色 | 链上与链下收入来源 | 必须承担的硬成本 | 失衡时会出现什么行为 |
|---|---|---|---|
| 矿工 | 子网 alpha `incentive`（卖成 TAO 时扣滑点）；少数子网另有链下订单分成 | GPU 租约或折旧、电费、带宽、外部 API 费；席位注册费或[注册押金](../mechanisms/collateral.md)占用 | 可变现收益低于硬件电费时停机迁往别的子网，或改跑低成本刷分脚本 |
| 验证者 | 委托分红抽成（`0–18%`）+ 自有质押分红；部分兼营商业网关或积累根网声誉 | 评测机器、合成考题推理成本、高并发带宽、跟进每周升级的值守人力 | 当诚实抽测成本高于单轮抽成时，产生[照抄共识权重](../mechanisms/yuma.md#防不住什么)偷懒的动机 |
| 质押者 | 扣抽成后的 alpha 分红（或根网 `β` 篮子份额） | 无服务器开支，但承担 alpha 对 TAO 汇率涨跌、年化 `18%` [池税](../mechanisms/alpha-pool.md#池税)与进出双程滑点 | 名义分红跑不赢跌价与池深收缩时撤出，压低慢线价格 |
| 子网主 | 默认 `18%`（可调 `0–33%`）alpha 分成；外部商业合同留成 | 一次性建网锁定金（进池不退）；评测代码研发、反作弊迭代、客户拓展与安全运维 | 长期跌出第 48 名价格门槛且无外部客户时，只能靠团队垫资、转向或沉默弃网 |

## 一次性成本

| 项目 | 金额 | 说明 |
|---|---:|---|
| 锁定金 | 主网下限 1 TAO | 上次成交后报价翻倍再回落。样本最高价 262 TAO 不是协议上限，见[注册报价](../mechanisms/subnet-lifecycle.md#锁定金) |
| 注册矿工和验证者 UID | 每个默认 0.0005 TAO 起 | 各子网可改 |
| 验证者质押 | 普通 Yuma 验证者权重至少 1,000 | 还要排进许可范围，可接受[父子委托](../mechanisms/staking.md#父子-hotkey) |

新注册的锁定金进入本子网的兑换池。池税按当时两边的储备扣减，团队账上没有一笔单独按年扣税的可退押金。[^cost]

## 开头几周为什么可能没有收入

三重障碍叠在一起：

1. **慢线从零起步**。启动后的平滑价格要几周才接近现价。
2. **资金打折**。锁定金和普通买入都可能压低计入排名的价格。两者分开记账，见[信用流量](../mechanisms/credited-flow.md)。
3. **价格门槛**。通常每 360 块按折扣后价格占比取第 48 个正值作为门槛，最终发放排名未必相同。在区块 9,786,638，按日额排第 60 名约 3.72 TAO，第 80 名约 1.25 TAO。

区块 9,791,011，注册约 6 天的 SN140 获得每块 43 rao，折合每天 0.0003096 TAO。表格若只保留一位小数会显示 0.0。注册约 15 天的 SN136 则有 14.14 TAO/天。折扣前的估算见[子网份额](../mechanisms/subnet-share.md#第一步资金成熟度折扣)。

免疫期 60 天从建网成功开始算。若建网后等 20 天才启动，按此参数只剩约 40 天保护期。

## 到第 48 名值多少

区块 9,786,638，按[TAO 分配日额](../subnets/overview.md)排第 48 的是 SN17。把该块数值按 7,200 块折算，`745,786 × 7,200 / 10⁹ ≈ 5.37` TAO 用于注资，`897,632 × 7,200 / 10⁹ ≈ 6.46` TAO 用于协议买入。合计约 11.83 TAO。子网主的收入另算。

同块 SN17 参与者侧发放为每块 1 枚 alpha。按该网约 18% 的子网主份额，每天约 1,296 枚。池价约 0.005618 TAO，账面每天约 7.28 TAO。假设 TAO 为 165 美元，连续 30 天价格和份额都不变，约合 3.60 万美元。用第 60 名 SN86 的 0.003912 TAO 和相同拆分估算，约合 2.51 万美元。

这一估算假设 alpha 的卖出价与池子价格一致，实际会更低。第 60 名子网的池子只有约 500 TAO，持续卖出会明显压价。

<figure class="diagram tracks">
  <strong>SN17 同一块的两笔发放，折成日额</strong>
  <div><i data-art="pool" aria-hidden="true"></i><b>11.83 TAO</b><span>5.37 注资</span><span>另有 6.46 买入</span></div>
  <div><i data-art="alpha" aria-hidden="true"></i><b>子网主</b><span>约 1,296 alpha</span><span>账面约 7.28 TAO</span></div>
  <figcaption>区块 9,786,638 的日额估算。上行的两项相加得到协议分配总量。下行按子网主自己的 alpha 分成估值。</figcaption>
</figure>

### 试算：跌破第 48 名或减半后，需要多少外部收入补缺

跟着下面两步在模型里做压力测试：

1. 默认停在第 48 名基准（无外部客户收入），此时协议补贴折现后尚能覆盖团队 `$25,000` 和矿工 `$45,000` 的月开支；点击切换到“第 80 名”，观察在没有外部订单时两边每月出现多大资金缺口。
2. 点“恢复第 48 名基准”，勾选“模拟该子网发生首次 alpha 减半”，再拖动“外部客户月实付总额”，看每月需要多少真实外部美元订单才能让矿工端重新回到盈亏平衡线以上。

<BusinessLab />

## 同一批 alpha 的三种估值

换一个假设的新子网。注册付 100 TAO，另花折合 30 TAO 的机器和人力费用。还没有外部客户，团队手中剩 1,000 枚来自子网主分成的 alpha。

假设此时等权池内有 100 TAO 和 10,000 枚 alpha。持有人拥有 8,000 枚，已含团队的 1,000 枚，协议另有 2,000 枚。没有未结借贷或暂存储备，忽略费用和取整。比较三种互斥情景。[^worth]

| 要回答的问题 | 计算 | 折合 TAO |
|---|---|---:|
| 按这一刻的边际价格值多少 | 1,000 × 100 / 10,000 | 10.00 |
| 若现在允许兑换，整笔卖出能收回多少 | 100 × 1,000 / (10,000 + 1,000) | 9.09 |
| 若按此状态注销，新规则下能分多少 | 100 × 1,000 / (10,000 + 8,000 + 2,000) | 5.00 |

注销时团队净成本为 `100 + 30 − 5 = 125` TAO。把注册金当成会退的押金，就会少算 100。若另有 12 TAO 等值的外部服务净收款，且没算进持仓或成本，净成本才降至 113 TAO。

看真实兑换报价要核对参与成交的 `alpha_amount`、费用 `alpha_fee` 和输出 `tao_amount`。滑点字段表示按现价估值与输出的差额，从输出再扣一次就会少算。注销则要用[清算分母](../mechanisms/subnet-lifecycle.md#先看注册块再算清算款)，借贷仓位和并入的暂存储备都能改变结果。[^quote]

### 只改变池税

沿用上例，只看池税，假设年率始终为 18%，无其他流动，忽略尾差和储备下限。一年后池中两边约剩 82 TAO 和 8,200 枚 alpha。价格仍是 0.01，团队持仓的账面估值仍为 10 TAO。但注销时只能分到 `82 × 1,000 / 18,200 ≈ 4.51` TAO。若再把 18 TAO 算进团队运营费用，就重复记了池税。[^tax]

## 作者的判断

做预算时，先扣掉锁定或需分给其他人的份额，再估算能持续卖出多少。把全部新发 alpha 乘现价，再减去分给子网的 TAO，算不出真实资金缺口。实际卖出的数量、池深和协议买入都会影响成交。

## 持续成本

- 验证者机器：从一台普通云主机到几张 GPU，取决于评测。
- 监控和值守。[SN100](../events/2026-10-sn100-validator.md)的两次承诺相隔五天多。要监控新成果多久才能首次被评分。
- 跟随升级：2026 年 9 月到 12 月平均每周两到三个运行时版本，子网代码要跟着测。
- 安全：硬件钱包、多签、事故演练。

## 免疫期与持续运营

2026-12-24 取样时还有 17 个空位。名额用满以后，过了免疫期的子网按未折扣的平滑价格排注销顺序。某个子网可能暂时没有被替换，却已没有足够的收入覆盖评测成本。

## 开之前算清楚

1. 在零排放的假设下能撑几个月。
2. 第一个外部客户是谁，愿意为什么付钱。
3. 矿工在第 48 名和第 80 名时能不能不亏。SN1 Apex 的一场竞赛四天里，76 份提交花了约 7.6 TAO，收回约 6.8。
4. 测试网和本地链是否已把整个流程跑过。测试网没有资金折扣和池税，那里的收入曲线不能照搬到主网。
5. 如果规则三个月内再变一次，设计还成立吗。

## 自测练习

<details>
<summary>练习：沿用“同一批 alpha 的三种估值”中的子网（等权池 100 TAO、10,000 枚 alpha，池外持有人 8,000 枚、协议持有 2,000 枚）。为什么团队持有的 1,000 枚在注销清算时只能分到 5 TAO，比直接整笔卖进池子（9.09 TAO）还少将近一半？</summary>

因为整笔卖进池子时，团队是**第一个**跑去提款的人，独自按恒定乘积吃走了池中 `1 / 11` 的 TAO（`9.09 TAO`），把更低的残值留给了后面还没卖的人；而新规则下的注销清算把所有权利人拉平按比例分配，分母同时包含池外全体持有人（`8,000` 枚）、协议自持的 `SubnetProtocolAlpha`（`2,000` 枚）以及 2026-06-04 之后注册子网计入分母的池内储备（`10,000` 枚），总分母为 `20,000` 枚，团队的 `1,000` 枚只占 `5%`，因此只能分走 `100 × 5% = 5 TAO`。

</details>

## 来源

- 链上：区块 9,786,638、9,791,011 的 `SubnetTaoInEmission`、`SubnetExcessTao`、`SubnetAlphaOutEmission`、`SubnetTAO`、`SubnetAlphaIn` 以及区块 9,786,638 的 `SubnetEmissionWeights`。
- 价格：taostats，2026-12-24 当周
- Apex 数据：社群成员统计，单一来源
[^cost]: 源码：[v602 注册入池，池外初值为零](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/subnet.rs#L461-L485)、[锁定金退款只看旧注册条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L614-L636)。
[^worth]: 官方：[加权池与现价](https://github.com/RaoFoundation/subtensor/blob/v602/docs/concepts/staking-pools.mdx#L14-L35)。源码：[v602 等权池的输出](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/swap/src/pallet/balancer.rs#L349-L369)、[新旧分母](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L710-L752)、[持有人实际数量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L797-L815)。
[^quote]: 源码：[模拟返回值与失败时的全零结果](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L3865-L3893)、[v602 注销时合并暂存储备](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/dissolution.rs#L167-L175)、[借贷调整](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/dissolution.rs#L846-L875)、[按比例清算与处理尾差](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/remove_stake.rs#L939-L994)。
[^tax]: 源码：[v602 年化与逐块扣减](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/pool_liquidity_tax.rs#L1-L17)、[按两边储备扣减](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/pool_liquidity_tax.rs#L138-L179)。本例借用[参数快照](../mechanisms/parameters.md)的年率。
