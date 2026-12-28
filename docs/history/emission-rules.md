# 排放规则变迁

> **状态**：沿革页。现行规则见 [子网份额](../mechanisms/subnet-share.md)  
> **核对**：版本标签、发布页与主网归档区块，2026-12-26
> **相关**：[根网投票时代](root-voting.md)、[TaoFlow](taoflow.md)、[烧毁惩罚](burn-penalty.md)

新发的 TAO 先在子网之间分配，子网内的参与者再分各自的奖励。第一张表追踪前者。先按日期找当时的主公式，再查该高度的开关。标签日期、主网更换运行时和参数生效可能不在同一天。

| 起始 | 版本 | 规则 | 当前状态 | 换掉或调整的理由 |
|---|---|---|---|---|
| 2021-01-03 | Kusanagi / Nakamoto | 单一网络，没有子网间竞争；矿工与验证者按 50/50 分 TAO | 已退役 | 所有人被迫答同一类题 |
| 2023-03-20 | Finney 早期 | 少数内部网络并存，由管理权限直接写 `EmissionValues` 定额 | 已退役 | 外部团队无法自助开子网 |
| 2023-10-02 | v1.x | 根网最多 64 名注册验证者投票，按加权分与支持度汇总 | 已退役 | 票权集中，验证者可以偏向自己的子网 |
| 2025-02-13 | v2.0.0 | 按平滑 alpha 价格占比（dTAO） | 已退役 | 价格有惯性，早期高价的子网长期吃老本 |
| 2025-11-04 | v3.2.10 / 11 | 按净流入 TAO 的长期均值（TaoFlow） | 已退役 | 回购与烧矿工奖励可刷高净流，均值非正即归零 |
| 2026-05-28 | v411 / v419 | [TaoFlow 后期](taoflow.md#后期还要扣协议自己的流量)按开关扣除经缩放的协议成本 | 已退役 | 负协议成本反成加分，仍难区分回购与外部消费 |
| 2026-06-23 | v421 | 平滑价格 × 根比例 × (1 − 烧毁比例) | 已退役 | 根比例项三周后去掉 |
| 2026-07-16 | v432（含 v430 内容） | 平滑价格 × (1 − 烧毁比例) | 已退役 | 尾部子网仍分走近四成 |
| 2026-07-27 | v440 | 再乘价格门槛，按累计份额找分界 | 已退役 | 分界名次随集中度摆动 |
| 2026-08-03 | v441 | 用固定第 32 个正份额作三次方价格门槛 | 现行（名次已调） | 名次参数可以单独调整 |
| 2026-11-23 | 参数调整 | 先扩到 160 席，约三小时后价格门槛改到第 48 名 | 现行启用 | 适配子网名额上限扩容 |
| 2026-12-15 | v505（随运行时 506） | 去掉烧毁惩罚，`MinerBurned` 仅留作观察指标 | 已退役 | Etao 后子网主已可自定拆分向量 |
| 2026-12-18 | v509 引入，v600 启用 | 平滑价格先按未成熟资金占比打折（`λ = 1`） | 现行启用 | 压制突击买入与冷启动虚高慢线 |
| 2026-12-18 | v509 引入，v600 改公式 | 按 `R / √池中 TAO` 排名的资金流门槛（`FlowGateEnabled`） | 已部署未启用 | 链上已在累计流量与名次，等待单向开启调用 |

## 分代专题与机制状态对照

各代规则不宜只看上表缩写，建议按以下顺序逐代核对背景、公式、算例与漏洞：

| 专题页面 | 覆盖阶段与状态 | 读完能独立算清的问题 |
|---|---|---|
| [根网投票时代](root-voting.md) | 2021 单网定额 → 2023-10 至 2025-02 根网投票（已退役） | 为什么两网加权分相同却份额悬殊，一笔 `0.001` 垫票如何跳变支持度，dTAO 切换块 `4,920,351` 主网为什么没有继承旧票起点 |
| [TaoFlow](taoflow.md) | 2025-02 纯平滑价惯性 → 2025-11 至 2026-06 净流入均值（已退役） | 为什么烧毁矿工奖励加小额自回购能压倒大市值子网，零下限为何让七成以上尾部或获利回吐子网断粮，`v419` 协议成本扣除怎样运作 |
| [烧毁惩罚](burn-penalty.md) | 2026-06 至 2026-12 矿工截留折扣（已退役） | 烧掉一半矿工奖励在叠加三次方价格门槛后为何会让 TAO 份额跌去大半，独立 `coldkey` 如何绕过统计 |
| [信用流量](../mechanisms/credited-flow.md) | 2026-12 起双时钟记账（账本已启用；锁定与销毁额外奖励系数现设为 `0`） | 一笔 100 TAO 买入为何在约第 33 天才达到信用峰值，后进先出冲销如何防刷快进快出 |
| [子网份额](../mechanisms/subnet-share.md) | v602 现行三步管线（前两步现行启用，第三步资金流门槛已部署未启用） | 如何从慢线价格、未成熟资金折扣和第 48 名三次方门槛一步步算出每块 0.5 TAO 的归属 |

至于“把链下真实客户账单直接接入协议排放”的讨论，截至 v602 仍停留在社区与研究提案层面，没有任何已合并进主网运行时的链外收入预言机；链上的 [Gamma](../mechanisms/gamma.md) 消费只销毁 alpha 并记入买盘资金流，同样不区分付款方是外部客户还是子网团队自己。

<figure class="diagram">
  <strong>子网之间分配 TAO 的主要依据</strong>
  <div class="slabs loose" style="--tall: 60px">
    <span class="said" style="flex-grow: 500"><i>根网投票<b>500 天</b></i></span>
    <span class="said" style="flex-grow: 264"><i>平滑价格<b>264 天</b></i></span>
    <span class="said" style="flex-grow: 231"><i>净流入<wbr>均值<b>231 天</b></i></span>
    <span class="paid" style="flex-grow: 186"><i>回到<wbr>价格<b>至今</b></i></span>
  </div>
  <div class="axis dense"><span style="--at: 0">2023-10</span><span style="--at: 42.34">2025-02</span><span style="--at: 64.7">2025-11</span><span style="--at: 84.25">2026-06</span></div>
  <figcaption>宽度按天数，画到 2026-12-26。这里只标出主指标的切换，后续的门槛和折扣仍会改变实际份额。</figcaption>
</figure>

## 同一组子网，换三套规则

先遮住上面的日期。假设三家子网都已启动，甲有长期积累的高价，乙刚吸引最多新资金，丙和乙价格相同但资金更年轻。以下重放同一组教学输入，各时期的预算都换算成每 100 份的占比。它们并非三个真实历史区块。

### 谁投票，谁承担判断的成本

在[根网投票时代](root-voting.md)，代表质押的验证者直接把票投给子网。若两位有全部有效质押的评分者都按 2∶1∶1 投，三个子网的支持面相同，归一化后甲乙丙分别占 50%、25%、25%。这里把共识系数设为相同，方便单独看分数。若只有一人改票，还要看他的质押占比和各列支持度。不能只数人数。

集中评估的代价在于同一批人要比较性质完全不同的服务，还可能偏向自己参与的子网。根网之后仍存在，但今天的[根网篮子](../mechanisms/root.md)主要处理质押和分红，不能拿旧的投票流程解释今天的份额。

### 用价格表达选择

2025 年 2 月的 dTAO 让每个动态子网有自己的代币和兑换池。选择支持哪个子网会改变该池的价格，持有者也开始承担退出时的价格风险。早期按平滑价的相对大小分配，平滑价是每块只向市场报价移动一小步的历史价格。

若甲乙丙的平滑价为 0.08、0.04、0.04，各自除以合计 0.16，份额仍是 50%、25%、25%。这里和投票结果相同只是巧合。即使今天没有资金进来，甲也能靠较高的旧价格继续领先。要分清两种规则，可以保持价格不变只改投票，观察哪一套输出会改变。

### 用流量表达变化

[TaoFlow](taoflow.md)把问题换成最近一段时间里，净投入的 TAO 有多少。取初期指数 1，假设三网平滑净流量扣除共同下限后，正值之比为 1∶2∶1。合计 4 份，分配变成 25%、50%、25%。乙即使价格只有甲的一半，也能超过甲。若乙只是在两天内先买再卖，均值不会像当天净值那样立即归零。

谁在买也很重要。团队回购和外部客户消费产生的资金变化可能相似。后期还要考虑协议自身的支出。见[成本扣除](taoflow.md#后期还要扣协议自己的流量)和[一次排放归零的争议](../events/2026-04-covenant-exit.md#三次排放归零)。

### 价格回归之后，钱进来多久也有影响

v421 恢复价格信号时，根比例和烧毁惩罚都曾影响结果。后续版本先移除根比例，再引入价格门槛，之后才取消烧毁惩罚。读旧图时，不能把这几次变化算在同一天。[^return]

回到 v602 快照，假设只有丙有一半资金还未成熟。折扣后价格变成 0.08、0.04、0.02。在[三网手算](../mechanisms/subnet-share.md#从三张报价算到-05-tao)的教学门槛下，最后约为 76.19%、21.43%、2.38%。丙的折扣和门槛连续生效。**主网取样时已在计算信用流量，流量排名门槛仍关闭**。设计文档里的可选步骤需要查当时开关才能用于历史对账。

<figure class="diagram">
  <strong>同样三个子网，领先者随分配规则改变</strong>
  <b>早期按价格</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 50" data-k="1"><i>甲<b>50%</b></i></span>
    <span class="rest" style="flex-grow: 25" data-k="2"><i>乙<b>25%</b></i></span>
    <span class="rest" style="flex-grow: 25" data-k="3"><i>丙<b>25%</b></i></span>
  </div>
  <b>TaoFlow 按流量</b>
  <div class="slabs">
    <span class="rest" style="flex-grow: 25" data-k="1"><i>甲<b>25%</b></i></span>
    <span class="paid" style="flex-grow: 50" data-k="2"><i>乙<b>50%</b></i></span>
    <span class="rest" style="flex-grow: 25" data-k="3"><i>丙<b>25%</b></i></span>
  </div>
  <b>v602 教学门槛</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 76.19" data-k="1"><i>甲<b>76.19%</b></i></span>
    <span class="rest" style="flex-grow: 21.43" data-k="2"><i>乙<b>21.43%</b></i></span>
    <span class="rest thin" style="flex-grow: 2.38" data-k="3"><i></i>丙 2.38%</span>
  </div>
  <figcaption>每行共 100 份，蓝色是领先者。乙靠流量反超甲。价格重新参与分配后，丙有一半资金未成熟，折扣和门槛一起压低了它的份额。</figcaption>
</figure>

<details>
<summary>自测。只看到乙的份额变成甲的两倍，能确定正在运行 TaoFlow 吗？</summary>

不能。投票、价格或净流量都可能产生相同比例。先查目标区块使用的运行时，再查启用开关和当时分母，最后验证哪组输入能还原结果。只知道某天发布过一个版本也不够，见[部署时间](runtime-releases.md)。

</details>

[^return]: 官方：[Spec 421 公告](https://docs.learnbittensor.org/learn/announcements)、[价格模型说明](https://guides.learnbittensor.org/learn/emissions)。源码：[v602 的三步处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/subnet_emissions.rs#L402-L528)。链上配置见[参数速查](../mechanisms/parameters.md)。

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
