<script setup lang="ts">
import RuleReplay from "../.vitepress/theme/RuleReplay.vue";
</script>

# 排放规则变迁

> **状态**：已失效（各代历史公式汇总；现行规则见 [子网份额](../mechanisms/subnet-share.md)）<br>
> **核对**：版本标签、发布页与主网归档区块，2026-12-28<br>
> **相关**：[根网投票时代](root-voting.md)、[TaoFlow](taoflow.md)、[烧毁惩罚](burn-penalty.md)

Bittensor 每块新铸的 TAO 先按链级公式在各非根子网间切分配额，各子网内部再将参与者侧预算分发给矿工、验证者与子网主。自 2021 年单一网络均分以来，子网间 TAO 分配公式先后经历了人工定额、根网验证者质押投票、平滑池价（dTAO）、净质押流入均值（TaoFlow）以及带资金成熟度折扣的三次方价格门槛等七个阶段，可对照 [多代公式同组样本算例](#同一组样本子网在多代公式下的重排) 核验份额排序变化。

<RuleReplay />

核查某一历史区块的子网排放规则时，先按日期定位当时的主分配公式，再核对该区块高度的超参数开关（发布标签日期、主网运行时升级与超参数启用未必在同一天）：

| 起始 | 版本 | 规则 | 当前状态 | 换掉或调整的理由 |
|---|---|---|---|---|
| 2021-01-03 | Kusanagi / Nakamoto | 单一网络，没有子网间竞争；矿工与验证者按 50/50 分 TAO | 已退役 | 全网只做同一类任务 |
| 2023-03-20 | Finney 早期 | 少数内部网络并存，由管理权限直接写 `EmissionValues` 定额 | 已退役 | 外部团队无法自助开子网 |
| 2023-10-02 | v1.x | 根网最多 64 名注册验证者投票，按加权分与支持度汇总 | 已退役 | 票权集中，验证者可以偏向自己的子网 |
| 2025-02-13 | v2.0.0 | 按慢线平滑价格占比（dTAO） | 已退役 | 价格有惯性，早期高价的子网继续按旧价格领取 |
| 2025-11-04 | v3.2.10 / 11 | 按净流入 TAO 的长期均值（TaoFlow） | 已退役 | 回购与销毁矿工奖励可刷高净流，均值非正即归零 |
| 2026-05-28 | v411 / v419 | [TaoFlow 后期](taoflow.md#v419-协议成本流量的缩放扣除) 按开关扣除经缩放的协议成本 | 已退役 | 负协议成本反成加分，仍难区分回购与外部消费 |
| 2026-06-23 | v421 | 慢线 × 根比例 × (1 − 烧毁比例) | 已退役 | 根比例项三周后去掉 |
| 2026-07-16 | v432（含 v430 内容） | 慢线 × (1 − 烧毁比例) | 已退役 | 尾部子网仍分走近四成 |
| 2026-07-27 | v440 | 再乘价格门槛，按累计份额找分界 | 已退役 | 分界名次随集中度摆动 |
| 2026-08-03 | v441 | 用固定第 32 个正份额作三次方价格门槛 | 现行（名次已调） | 名次参数可以单独调整 |
| 2026-11-23 | 参数调整 | 先扩到 160 席，约三小时后价格门槛改到第 48 名 | 现行启用 | 适配子网名额上限扩容 |
| 2026-12-15 | v505（随运行时 506） | 去掉烧毁惩罚，`MinerBurned` 仅留作观察指标 | 已退役 | Etao 后子网主已可自定拆分向量 |
| 2026-12-18 | v509 引入，v600 启用 | 慢线先按未成熟资金占比打折（`λ = 1`） | 现行启用 | 压制突击买入与冷启动虚高慢线 |
| 2026-12-18 | v509 引入，v600 改公式 | 按 `R / √池中 TAO` 排名的资金流门槛（`FlowGateEnabled`） | 已部署未启用 | 链上已在累计流量与名次，等待单向开启调用 |
| 2026-12-27 | v603（发布标签） | 修正空头平仓与循环 Gamma 的信用流量记账，新增休眠参数 `FlowPriceLiquidityK` | 现行启用（区块 9,816,433 生效） | 消除空头完结后的残余扣减与互买 Gamma 刷流量 |

## 分代专题与机制状态对照

五篇分代专页按时间顺序展开各代规则的公式、算例与停用原因。

| 专题页面 | 覆盖阶段与状态 | 核心公式与边界问题 |
|---|---|---|
| [根网投票时代](root-voting.md) | 2021 单网定额 → 2023-10 至 2025-02 根网投票（已退役） | 相同加权分下的共识系数分化、`0.001` 微票对支持度的放大效应，以及 dTAO 切换块 `4,920,351` 的零慢线起步状态 |
| [TaoFlow](taoflow.md) | 2025-02 纯慢线惯性 → 2025-11 至 2026-06 净流入均值（已退役） | 销毁矿工奖励配小额自回购的刷流路径、零下限截断导致 `77 / 128` 子网零排放（2026-05-31），以及 `v419` 协议成本缩放扣除 |
| [烧毁惩罚](burn-penalty.md) | 2026-06 至 2026-12 矿工截留折扣（已退役） | 截留一半矿工激励叠加三次方价格门槛后的双重份额压缩，以及借独立 `coldkey` 规避链上统计的路径 |
| [信用流量](../mechanisms/credited-flow.md) | 2026-12 起双时钟记账（账本已启用；锁定与销毁额外奖励系数现设为 `0`） | 单笔 100 TAO 买入在第 33 天前后的双时钟信用峰值，以及后进先出冲销对快进快出的压制 |
| [子网份额](../mechanisms/subnet-share.md) | v602 现行三步管线（前两步现行启用，第三步资金流门槛已部署未启用） | 从慢线价格出发，叠算未成熟资金折扣与第 48 名三次方门槛，推导每块 0.5 TAO 配额 |

至于“把链下真实客户账单直接接入协议排放”的讨论，截至 v603 仍停留在社区与研究提案层面，没有任何已合并进运行时的链外收入预言机；链上的 [Gamma](../mechanisms/gamma.md) 消费只销毁 alpha 并记入买盘资金流，同样不区分付款方是外部客户还是子网团队自己。

## 同一组样本子网在多代公式下的重排

假设三家子网都已启动，甲有长期积累的高价，乙刚吸引最多新资金，还扣下了一半矿工奖励，丙和乙价格相同但资金更年轻。多代排放重演试算器采用同一组基准输入，将各时期预算统一折算为百分占比（非三个真实历史区块）：

### 质押投票与决策风险分离

在 [根网投票时代](root-voting.md)，持有质押的根网验证者直接向各子网分配权重：设掌握全部有效质押的两席验证者均按 `2∶1∶1` 投票，则甲、乙、丙三个子网的支持面同为 100%（共识系数相等），归一化后份额依次为 50%、25%、25%（若仅单席改票，最终份额还取决于该席质押权重及各列支持度变化，不可仅按席位人数计数）。集中投票的固有局限是：少数验证者难以跨行业核验数十类异构任务，且无需亲自承担目标子网的流动性风险；dTAO 上线后，根网不再投票决定子网间的排放份额，但根网质押仍按权重系数计入子网验证权重并分得根网分红（早期版本自动卖成 TAO，2026 年 8 月起留入 [根网篮子](../mechanisms/root.md)）。

### 早期慢线价格比例分配

2025 年 2 月的 dTAO 让每个动态子网有自己的代币和兑换池。选择支持哪个子网会改变该池的价格，持有者也开始承担退出时的价格风险。早期按慢线的相对大小分配，慢线是每块只向市场现价移动一小步的平滑价格。

若甲乙丙的慢线为 0.08、0.04、0.04，各自除以合计 0.16，份额仍是 50%、25%、25%。这里和投票结果相同只是巧合。即使今天没有资金进来，甲也能靠较高的旧价格继续领先。要分清两种规则，可以保持价格不变只改投票，观察哪一套输出会改变。

### TaoFlow 净流入均值分配

[TaoFlow](taoflow.md) 改按近期净买入 TAO 的指数移动平均分配份额。取初期指数 `1`，假设甲、乙、丙三网平滑净流扣除共同下限后的正值之比为 `1∶2∶1`（合计 4 份），份额即重排为 `25%`、`50%`、`25%`：乙即便边际池价只有甲的一半，也能凭借当期净买盘反超甲；若乙仅在两天内快进快出，30 天半衰期的长期均值也不会像单日净额那样即刻归零。

净流入指标本身无法区分外部真实买盘与团队自回购，后期版本还需叠算协议自身注资与卖出的净成本，详见 [v419 协议成本扣除](taoflow.md#v419-协议成本流量的缩放扣除) 与 [Covenant 三次排放归零争议](../events/2026-04-covenant-exit.md#三次排放归零)。

### 价格回归、三次方门槛与资金成熟度折扣

`v421` 切回价格信号初期曾同时乘上根比例与烧毁惩罚，后续版本依次移除根比例、引入三次方价格门槛，最终在 `v505` 取消烧毁惩罚：设三网根比例相同，乙先因扣留一半矿工奖励在 `v432` 降至 `14.3%`，叠加 `v440` 三次方门槛后进一步压缩至 `2.4%`，复盘历史曲线时不可将这几次分步调整视作同日生效。[^return]

切至 `v600` / `v602` 快照并设丙有一半资金尚未成熟，三网折扣后有效价格变为 `0.08`、`0.04`、`0.02`，代入 [三网价格门槛算例](../mechanisms/subnet-share.md#三个样本子网分摊-05-tao-的分步算例) 后最终份额约为 `76.19%`、`21.43%`、`2.38%`。**主网取样高度虽已逐块计算信用流量，第三步流量排名门槛（`FlowGateEnabled`）仍处于关闭状态**；核对设计文档中的可选门控前，须先查验目标区块的实际链上开关。

<details>
<summary>历史归档区块的分配规则归因步骤</summary>

单凭“子网乙的排放份额为子网甲的两倍”无法反推链上运行的分配公式：根网投票、平滑池价与净质押流均可产出相同的 `2∶1` 比值。核查历史区块时，须先读取目标高度的运行时版本（`System.LastRuntimeUpgrade`），再核验对应门控开关与分母口径，最后代入当块链上存储还原输出，不可仅按版本标签发布日期推断，详见 [运行时版本记录](runtime-releases.md)。

</details>

[^return]: 官方：[Spec 421 公告](https://docs.learnbittensor.org/learn/announcements)、[价格模型说明](https://guides.learnbittensor.org/learn/emissions)。源码：[v602 的三步处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L402-L528)。链上配置见[参数速查](../mechanisms/parameters.md)。

### 两种流量的区别

旧 [TaoFlow](taoflow.md) 直接拿平滑后的流量分 TAO。v421 切回按价格分配，旧函数即使还在代码里也不再决定份额。v509 建立的是另一套记录，从零累计净额，并单独记录旧子网已折算年龄的开网资金。它不把 TaoFlow 的旧均值搬进来。

主网区块 9,750,434 开始新记账，9,752,063 的折扣强度仍为 0，下一块才改为 1。此时排名算法已从 v509 的直接比较信用流量，变成 v600 的按兑换池大小校正。两块的 `FlowGateEnabled` 都是关。[信用流量](../mechanisms/credited-flow.md) 有读数、价格开始打折、按流量名次调份额，三项变更可在不同区块分步激活。[^gates]

## v440 门槛前后

### 累计分位数法与固定名次法的差异

v440 从高到低累加各子网份额，达到设定比例（初始为 61%，按当时分布约落在第 32 名）时取最后入列的一项作为门槛；v441 改为直接指定固定名次，仅在名次参数设为 `0` 时回退至累计分位数法。[^rank]

设四个子网的份额由高到低排列，并将固定名次法暂设为第 2 名：

| 从大到小的份额 | 累计到 61% | 取第 2 名 |
|---|---:|---:|
| 45%、25%、20%、10% | 45% 不够，再加 25% 过线，门槛为 25% | 25% |
| 65%、15%、10%、10% | 第一项就够，门槛为 65% | 15% |

第二组分布更集中，两套算法算出的门槛却向相反方向移动，可见判断门槛高低前须先确认取值规则。

### 主网取样

官方发布页给的测算：[^v440]

| | 之前 | 之后 |
|---|---:|---:|
| 门槛以下子网所得合计 | 38.4% | 12.5% |
| 前 8 名所得合计 | 32.8% | 52.7% |
| 占到 80% 需要的子网数 | 64 | 23 |
| 有效子网数 | 约 50 | 约 22 |

区块 8,713,794 上的累计参数原为 61%，到区块 8,715,258（2026-07-27 19:09:12 UTC）改写为 75%：在同一组份额分布下，调高累计目标通常会把分界推向更靠后的名次，不能单凭参数变大就判断门槛收紧。至区块 8,765,684，运行时已升为 441，改为固定取第 32 名；后续两次变更见 [11 月扩容](../events/2026-11-limit-160.md)。[^archive]

## 历次改规的共性与边界

2025 年 11 月至 2026 年 6 月间，子网分配主指标先由平滑价格切换为净质押流，随后再次切回带门槛与成熟度折扣的平滑价格；同一笔市场回购在不同时期会进入截然不同的核算分支。

每次改版都在封堵上一代公式的主流套利路径：根网投票易受席位利益关联左右，初代慢线带有长期高价惯性，TaoFlow 易被销毁矿工奖励配小额自回购刷榜，三次方价格门槛则将第 40 名与第 60 名的补贴拉开数倍级差，详见 [刷排放的手法史](../analysis/gaming.md)。贯穿各代公式未变的两项前提是：链级分配始终依赖二级市场或质押投票代理信号，从不直接核验链下任务质量与营业收入；而公式切换与超参数调整权始终集中在链级管理多签手中。

## 子网内部的拆分

| 起始 | 规则 |
|---|---|
| 2023 年起 | 子网主 18%、验证者 41%、矿工 41%，固定 |
| 2025-02-13 | v2.0.0 每块卖出划归根网的 alpha，累积 TAO 到子网结算。到 v3.2.10-334，符合条件的分红先以 alpha 累积[^sell] |
| 2026-08-03 | 根网部分留在篮子里，不再立刻卖 |
| 2026-10-19 | v481（Etao）：子网主可自定拆分向量，初始要求矿工槽位至少 33%，见 [子网内部拆分](../mechanisms/emission-split.md) |
| 2026-12-15 | v505（随运行时 506）：取消矿工 33% 下限，开放拆分向量中的直接 `burn` 与 `recycle` 槽位 |

[^v440]: 官方：[V440 发布页](https://www.bittensor.com/releases/v440-upgrade)。
[^archive]: 链上：`EmissionBarQuantile`、`EmissionBarRank`、`System.LastRuntimeUpgrade`，本页所列归档区块。三方对时间线的记录见 [Khala Research](https://www.khala.io/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy)。
[^rank]: 源码：[v440 默认累计比例](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/lib.rs#L1852-L1856)、[`maybe_update_emission_gate_bar`](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/coinbase/subnet_emissions.rs#L401-L438)、[v441 默认名次](https://github.com/RaoFoundation/subtensor/blob/v441/pallets/subtensor/src/lib.rs#L1881-L1894)、[两种取值分支](https://github.com/RaoFoundation/subtensor/blob/v441/pallets/subtensor/src/coinbase/subnet_emissions.rs#L427-L456)。
[^gates]: 源码：[v419 流量入口](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/subnet_emissions.rs#L288-L336)、[v421 价格入口](https://github.com/RaoFoundation/subtensor/blob/v3.4.6-421/pallets/subtensor/src/coinbase/subnet_emissions.rs#L336-L373)、[v509 `start_flow`](https://github.com/RaoFoundation/subtensor/blob/v509/pallets/subtensor/src/coinbase/credited_flow.rs#L125-L166)、[v509 排名](https://github.com/RaoFoundation/subtensor/blob/v509/pallets/subtensor/src/coinbase/subnet_emissions.rs#L509-L530)、[v600 排序](https://github.com/RaoFoundation/subtensor/blob/v600/pallets/subtensor/src/coinbase/subnet_emissions.rs#L17-L47)、[v602 排名和开关](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L555-L619)。链上：`FlowStartBlock`、`FlowPriceMaturityLambda`、`FlowGateEnabled`、`System.LastRuntimeUpgrade`。
[^sell]: 源码：[v2.0.0 卖出并记账](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/coinbase/run_coinbase.rs#L155-L199)、[到期提取](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/coinbase/run_coinbase.rs#L207-L246)、[v3.2.9-326 仍卖出](https://github.com/RaoFoundation/subtensor/blob/v3.2.9-326/pallets/subtensor/src/coinbase/run_coinbase.rs#L217-L233)、[v3.2.10-334 只给未标记补贴的子网累计根网 alpha](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/run_coinbase.rs#L192-L211)。
