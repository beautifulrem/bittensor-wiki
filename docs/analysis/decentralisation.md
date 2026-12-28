# 谁控制这条链

> **类型**：分析，含作者判断  
> **数据截至**：2026-12-26。质押统计的取样日单列。<br>
> **相关**：[治理与升级](../mechanisms/governance.md)、[出块与终局](../mechanisms/chain-consensus.md)、[sudo 密钥移交](../events/2026-12-sudo-handover.md)

能注册矿工、能提交评分、能决定升级，是三种不同的权力。统计时要先说明看的是哪一层，再问一份决定需要多少个独立参与者。

| 层 | 现状 | 怎样理解 |
|---|---|---|
| 规则 | [sudo 由三把密钥中的两把控制](../mechanisms/governance.md)，升级另有外层审批 | 一次权限调用与一次运行时升级的条件不同 |
| 出块 | [主网有 20 个授权出块公钥](../mechanisms/chain-consensus.md)，区块 9,805,628 | 公钥数不能回答由几家机构运营 |
| 质押 | 前五个 hotkey 占 54.9%（2026-11-08） | 按 hotkey 归集，不能推出这些资金都属于验证者 |
| 子网质押 | 第三方称样本子网中最大 coldkey 占比的中位数为 49% | 该数未注明日期，不能拿来与 11 月 8 日同日比较 |
| 子网规则 | 子网主的链下代码 | 子网主 |
| 矿工激励 | [区块 9,786,638](../subnets/overview.md#全网情况)，142 个子网中有 43 个在机制 0 下至少有 10 个外部 coldkey，按有预算的机制合并后为 44 个 | 子网主和验证者 |
| 代码 | 单一仓库，开源，可复现构建 | 维护团队 |

质押数据来自 [Grey Area Labs](https://greyarealabs.co/2026/03/23/what-is-bittensor) 和 [Own Your Mind](https://ownyourmind.ai/projects/bittensor)。后一页另记 9 月 18 日为 57.26%、12 月 2 日为 61.14%。矿工激励按链上 UID 和登记关系统计。

<figure class="diagram">
  <strong>全网质押集中度</strong>
  <div class="slabs">
    <span class="said" style="flex-grow: 54.9"><i>前五个 hotkey<b>54.9%</b></i></span>
    <span class="rest" style="flex-grow: 45.1"><i>其余 hotkey<b>45.1%</b></i></span>
  </div>
  <figcaption>2026-11-08 的质押快照。这里按 hotkey 统计，无法直接推算背后有多少人。</figcaption>
</figure>

## 四名验证者做了几次评测

SN53 engy 的项目说明列出两种角色。主验证者抽样检查推理结果，为各矿工和模型打分。轻验证者核对签名、结果摘要与子网，再从已核对的正文取出权重提交。签名可以帮助确认传来的内容和发布者签过的一致。判断发布者最初打得准不准，还要看样本和评测过程。[^engy]

下面是假设的 [Yuma](../mechanisms/yuma.md) 算例，不代表 engy 的实测数据。四名验证者都有许可且活跃，两个矿工都能得分。

| 验证者 | 活跃质押占比 | 评测来源 | 给甲 | 给乙 |
|---|---:|---|---:|---:|
| A | 30% | 评测一 | 0.8 | 0.2 |
| B | 25% | 也用评测一 | 0.8 | 0.2 |
| C | 25% | 评测二 | 0.2 | 0.8 |
| D | 20% | 评测三 | 0.2 | 0.8 |

<figure class="diagram">
  <strong>四张票背后，第一份报告占了多少？</strong>
  <b>评测报告</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 55" data-k="a b"><i>评测一 55%</i></span>
    <span class="rest" style="flex-grow: 25" data-k="c"><i>评测二</i></span>
    <span class="rest" style="flex-grow: 20" data-k="d"><i>评测三</i></span>
  </div>
  <b>谁用了它</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 30" data-k="a"><i>A 30%</i></span>
    <span class="said" style="flex-grow: 25" data-k="b"><i>B 25%</i></span>
    <span class="rest" style="flex-grow: 25" data-k="c"><i>C 25%</i></span>
    <span class="rest" style="flex-grow: 20" data-k="d"><i>D 20%</i></span>
  </div>
  <b>给甲的分</b>
  <div class="slabs">
    <span class="paid" style="flex-grow: 55" data-k="a b"><i>0.8</i></span>
    <span class="rest" style="flex-grow: 45" data-k="c d"><i>0.2</i></span>
    <u style="--at: 50"></u>
  </div>
  <figcaption>宽度代表质押，虚线是一半。A 和 B 都用第一份报告，两人的票加起来越过一半。右边两份独立报告合计只有 45%。</figcaption>
</figure>

1. 甲有 55% 的活跃质押支持 0.8，乙只有 45%。按默认 κ，两个共识上限分别是 0.8 和 0.2。
2. 削平以后，甲的加权和为 `0.55 × 0.8 + 0.45 × 0.2 = 0.53`。乙的高分被削到 0.2，整列都是 0.2。
3. 甲占矿工预算 `0.53 / (0.53 + 0.2) ≈ 72.6%`，乙占 27.4%。[^math]

一份评测通过两名验证者获得 55% 的活跃质押支持。即使另外两份评测看法相反，前一份仍能决定两列的上限。反过来，两名验证者给分完全相同，也可能是独立运行得到了相同结果。没有来源记录时应当标为未知。

还有一种情况是某个验证者授权别人代交指定机制的权重。许可和质押仍属于原验证者，代理没有因此多一张票。[^delegate]

### 四个席位，三个来源，两种停摆

把上表的占比按从大到小累加。按 hotkey 数，第一个只有 30%，前两个合计 55%，要两个席位才够一半。改按评测来源合并，第一份报告单独就占 55%。两种统计回答的是“谁能交票”和“谁决定票里的内容”。[^math]

再假设评测一停了，比较三种状态。评分、许可和矿工身份沿用上表，所有提交均已揭示，只改变更新时间。

| 结算时观察到的情况 | 计算中还剩什么 | 甲占矿工预算 |
|---|---|---:|
| A、B 暂时没更新，旧票仍有效且在活跃期内 | 四行和原来相同 | 72.60% |
| 只有 A 超出窗口 | B、C、D 按 25∶25∶20 重新归一，支持乙高分的质押占 45/70 | 25.45% |
| A、B 都超出窗口 | C、D 的票相同，都是 0.2、0.8 | 20.00% |

中间一行可用未归一的数直接验算。甲的上限为 0.2，保留量 `70 × 0.2 = 14`。乙的上限为 0.8，保留量 `25 × 0.2 + 45 × 0.8 = 41`。所以甲得 `14 ÷ 55 ≈ 25.45%`。

这项推演只看矿工预算。判断实际停摆要把评测报告时间、最后一次权重更新和[活跃窗口](../mechanisms/yuma.md#一张迟到的票怎样影响其他矿工)对齐。看见矿工奖励几轮没变，仍不能确定上游报告持续更新。

## 官方怎么说

Steeves 在 2026 年 6 月 22 日公开承认 Bittensor 还不是去中心化协议，并给出约 18 个月的路线图。官方文档计划转向 NPoS，注明日期只是估计。12 月他说 2027 年会给子网和验证者投票权。

区块 9,805,628 仍由授权节点出块。上述时间表属于计划。如何核对一次实际升级，见[运行时版本表](../history/runtime-releases.md)。

## 集中带来的好处

[2024 年 7 月事故](../events/2024-07-pypi-theft.md)中，基金会称从异常转出到限制网络访问约 35 分钟，链上的安全模式进入事件更晚。[2026 年 8 月接管成本](../events/2026-08-takeover-cost.md)的副作用当天修复。两次都能查到响应时间，仅凭这两个例子无法判断采用另一种治理方式要多花多久。

## 集中带来的问题

- 没有预告就能改动影响资产价格的参数，而改的人可能持有相关资产。
- 最高权限移交给身份未公开的签名人，外界只能猜。
- [Covenant 的排放争议](../events/2026-04-covenant-exit.md)中，链上能复算三次归零，交易动机仍待核实。

## 作者的判断

把 Bittensor 当作一家快速迭代的公司所运营的网络来评估，比当作中立的公共协议更接近现实。做长期投入前应当问：如果明天规则改了，我还能不能继续。

下面三件事中任一件发生，这个判断就需要更新：

1. 出块节点由质押选出并在链上生效；
2. sudo 被移除或受链上投票约束；
3. 至少一次有争议的参数改动被投票否决。
[^engy]: 项目方：[主验证者与轻验证者](https://github.com/hanlinai/engy/blob/4352c08e6ca8d1f7be9561de11bf46af037d32eb/docs/ANNOUNCEMENT.md#L77-L100)、[可复算的汇总数据](https://github.com/hanlinai/engy/blob/ba18a8aa3b4f0eaa3d0dc374f5f12b4f4a1833ef/README.md#L114-L126)。
[^math]: 源码：[v602 默认 κ](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L1466-L1468)、[转换](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L1311-L1314)、[加权中位数、削平与归一化](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/epoch/run_epoch.rs#L995-L1018)。
[^delegate]: 官方：[v602 代理权限边界](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/channel-commitments.mdx#L151-L156)。源码：[核对代理后仍以原验证者身份提交](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/weights.rs#L56-L106)。
