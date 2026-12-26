# 排放规则变迁

> **状态**：沿革页。现行规则见 [子网份额](../mechanisms/subnet-share.md)  
> **核对**：版本标签、发布页与主网归档区块，2026-12-26
> **相关**：[根网投票时代](root-voting.md)、[TaoFlow](taoflow.md)、[烧毁惩罚](burn-penalty.md)

新发的 TAO 先在子网之间分配，子网内的参与者再分各自的奖励。第一张表追踪前者。先按日期找当时的主公式，再查该高度的开关。标签日期、主网更换运行时和参数生效可能不在同一天。

| 起始 | 版本 | 规则 | 换掉的理由 |
|---|---|---|---|
| 2023-10-02 | | 根网最多 64 名注册验证者投票，按加权分与支持度汇总 | 票权集中，验证者可以偏向自己的子网 |
| 2025-02-13 | v2.0.0 | 按平滑 alpha 价格占比（dTAO） | 价格有惯性，早期高价的子网长期吃老本 |
| 2025-11-04 | v3.2.10 / 11 | 按净流入 TAO 的长期均值（TaoFlow） | 回购可影响分配，均值不高于下限时得零 |
| 2026-05-28 | v411 | [TaoFlow 后期](taoflow.md#后期还要扣协议自己的流量)按开关扣除经缩放的协议成本 | 协议自己的买入也会影响流量 |
| 2026-06-23 | v421 | 平滑价格 × 根比例 × (1 − 烧毁比例) | 根比例项三周后去掉 |
| 2026-07-16 | v432（含 v430 内容） | 平滑价格 × (1 − 烧毁比例) | 尾部子网仍分走近四成 |
| 2026-07-27 | v440 | 再乘价格门槛，按累计份额找分界 | 分界名次随集中度改变 |
| 2026-08-03 | v441 | 可以直接用第 32 个正份额作门槛 | 名次参数可以单独调整 |
| 2026-11-23 | 参数调整 | 先扩到 160 席，约三小时后门槛改到第 48 名 | |
| 2026-12-15 | v505（随运行时 506） | 去掉烧毁惩罚 | Etao 后子网主可自定拆分 |
| 2026-12-18 | v509 引入，运行时 600 时启用 | 平滑价格先按资金成熟度打折 | 防止突击买入 |

<figure class="diagram timeline">
  <strong>子网之间分配 TAO 的主要依据</strong>
  <div class="moments">
    <span><b>2023-10</b>根网投票</span>
    <span><b>2025-02</b>平滑价格</span>
    <span><b>2025-11</b>净流入均值</span>
    <span><b>2026-06</b>回到价格</span>
  </div>
  <figcaption>这里只标出主指标的切换，后续的门槛和折扣仍会改变实际份额。</figcaption>
</figure>

### 两种流量的区别

旧 [TaoFlow](taoflow.md) 直接拿平滑后的流量分 TAO。v421 切回按价格分配，旧函数即使还在代码里也不再决定份额。v509 建立的是另一套记录，从零累计净额，并单独记录旧子网已折算年龄的开网资金。它不把 TaoFlow 的旧均值搬进来。

主网区块 9,750,434 开始新记账，9,752,063 的折扣强度仍为 0，下一块才改为 1。此时排名算法已从 v509 的直接比较信用流量，变成 v600 的按池子大小校正。两块的 `FlowGateEnabled` 都是关。可见[信用流量](../mechanisms/credited-flow.md)有读数、价格开始打折、按流量名次调份额，三件事可以分开发生。[^gates]

## v440 门槛前后

### 第 32 名是估出来的还是指定的

v440 从大到小累加份额，累计达到设定比例时，取最后一项作门槛。初始比例为 61%，按当时分布大致落在第 32 名。v441 加入固定名次，参数为 0 才回到累计法。[^rank]

假设四个子网的份额如下，暂时把名次法设为第 2 名。

| 从大到小的份额 | 累计到 61% | 取第 2 名 |
|---|---:|---:|
| 45%、25%、20%、10% | 45% 不够，再加 25% 过线，门槛为 25% | 25% |
| 65%、15%、10%、10% | 第一项就够，门槛为 65% | 15% |

第二组更集中，两个门槛却向相反方向移动。判断门槛高低要先看取值方法。

### 主网取样

官方发布页给的测算：[^v440]

| | 之前 | 之后 |
|---|---:|---:|
| 门槛以下子网所得合计 | 38.4% | 12.5% |
| 前 8 名所得合计 | 32.8% | 52.7% |
| 占到 80% 需要的子网数 | 64 | 23 |
| 有效子网数 | 约 50 | 约 22 |

区块 8,713,794 的累计参数为 61%。区块 8,715,258（2026-07-27 19:09:12 UTC）改写为 75%。在同一组份额下，提高累计目标通常会把分界推到更靠后的名次，不能只根据参数变大就称门槛收紧。到区块 8,765,684，运行时已是 441，固定名次为 32。后续两次变更见[11 月扩容](../events/2026-11-limit-160.md)。[^archive]

## 几条规律

从 2025 年 11 月到 2026 年 6 月，主指标先变成流量，再改回价格。同样一笔回购，在两个时期会走不同的计算路径。

每次改动都堵一个口子，同时开出新的。投票制的毛病是关系，价格制的毛病是惯性，流量制的毛病是回购，门槛制让第 40 名和第 60 名的收入差出好几倍。细节见 [刷排放的手法史](../analysis/gaming.md)。

有两点一直没变：分配依据始终是市场或投票信号，链从不核实成果质量或收入；改规则的决定权始终在少数人手里。

## 子网内部的拆分

| 起始 | 规则 |
|---|---|
| 2023 年起 | 子网主 18%、验证者 41%、矿工 41%，固定 |
| 2025-02-13 | v2.0.0 每块卖出根网那份 alpha，累积 TAO 到子网结算。到 v3.2.10-334，符合条件的分红先以 alpha 累积[^sell] |
| 2026-08-03 | 根网部分留在篮子里，不再立刻卖 |
| 2026-10-19 | 子网主可以自定拆分，见 [子网内部拆分](../mechanisms/emission-split.md) |

[^v440]: 官方：[V440 发布页](https://www.bittensor.com/releases/v440-upgrade)。
[^archive]: 链上：`EmissionBarQuantile`、`EmissionBarRank`、`System.LastRuntimeUpgrade`，上文所列区块。三方对时间线的记录见 [Khala Research](https://www.khala.io/state-of-bittensor-2026-carbon-nova-404gen-reax-targon-vanta-engy)。
[^rank]: 源码：[v440 默认累计比例](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/lib.rs#L1852-L1856)、[`maybe_update_emission_gate_bar`](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/coinbase/subnet_emissions.rs#L401-L438)、[v441 默认名次](https://github.com/RaoFoundation/subtensor/blob/v441/pallets/subtensor/src/lib.rs#L1881-L1894)、[两种取值分支](https://github.com/RaoFoundation/subtensor/blob/v441/pallets/subtensor/src/coinbase/subnet_emissions.rs#L427-L456)。
[^gates]: 源码：[v419 流量入口](https://github.com/RaoFoundation/subtensor/blob/v3.4.5-419/pallets/subtensor/src/coinbase/subnet_emissions.rs#L288-L336)、[v421 价格入口](https://github.com/RaoFoundation/subtensor/blob/v3.4.6-421/pallets/subtensor/src/coinbase/subnet_emissions.rs#L336-L373)、[v509 `start_flow`](https://github.com/RaoFoundation/subtensor/blob/v509/pallets/subtensor/src/coinbase/credited_flow.rs#L125-L166)、[v509 排名](https://github.com/RaoFoundation/subtensor/blob/v509/pallets/subtensor/src/coinbase/subnet_emissions.rs#L509-L530)、[v600 排序](https://github.com/RaoFoundation/subtensor/blob/v600/pallets/subtensor/src/coinbase/subnet_emissions.rs#L17-L47)、[v602 排名和开关](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L555-L619)。链上：`FlowStartBlock`、`FlowPriceMaturityLambda`、`FlowGateEnabled`、`System.LastRuntimeUpgrade`。
[^sell]: 源码：[v2.0.0 卖出并记账](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/coinbase/run_coinbase.rs#L155-L199)、[到期提取](https://github.com/RaoFoundation/subtensor/blob/v2.0.0/pallets/subtensor/src/coinbase/run_coinbase.rs#L207-L246)、[v3.2.9-326 仍卖出](https://github.com/RaoFoundation/subtensor/blob/v3.2.9-326/pallets/subtensor/src/coinbase/run_coinbase.rs#L217-L233)、[v3.2.10-334 只给未标记补贴的子网累计根网 alpha](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/coinbase/run_coinbase.rs#L192-L211)。
