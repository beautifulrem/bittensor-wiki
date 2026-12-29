# 平仓、到期与子网注销

> **状态**：现行。抵押借款仅说明代码，主网开关关闭。<br>
> **核对**：v507、v508、v601、v602，主网区块 9,805,628（2026-12-26）<br>
> **相关**：[做空与借贷](lending.md)、[信念锁](conviction.md)、[子网注销](subnet-lifecycle.md#注销)

subtensor 原生借贷仓位共有主动平仓、到期窗口自动结算与子网淘汰注销三套结清路径：主动平仓按实时池深买回或变现并支持显式指定补款上限；持仓期满进入链上处理窗口后，协议仅动用仓位内锁定资产结清本息、不追扣账户自由 TAO；一旦所属子网触发注销，则暂停常规扣息与开平仓，改按平滑价格与全网可分配储备统一清算。

| 结清路径 | 计息截止高度 | 本金缺口承担方式 |
|---|---|---|
| 主动平仓 | 平仓块，部分空头还需补息 | 杠杆多头可在授权范围内补，不够则回滚 |
| 到期 | 实际处理块 | 先用仓位内的资产，不自动扣自由 TAO |
| 子网注销 | 上次实际扣款 | 从整个子网的可分金额重新核算 |

## 主动平仓

### 做空

沿用[开仓例子](lending.md#做空时的三笔钱)。先结息，再检查买回 5,000 枚 alpha 所需的 TAO，报价要为向上取整留出余量。超过自定上限会报 `SlippageExceeded`，超过可用金额则报 `CloseInsolvent`。主动平仓失败会回滚。[^close]

平仓还有一笔兑换池的账。开仓时取出 500 TAO，又卖出 alpha 拿走 495 TAO，兑换池共少了 995 TAO。假设平仓归还配套的 500 TAO，加上回购后实际进池的 540 TAO，净多出 45 TAO。协议从兑换池中销毁这 45 TAO，持有人不用再付第二遍。[^burn]

### 杠杆做多

借 100 TAO，年利率 18% 保持七天，利息约为 `100 × 18% × 7 / 365 = 0.3452` TAO。定期付息通过向兑换池卖出抵押的 alpha 并销毁换得的 TAO 完成；相同利息在不同深度的兑换池中消耗的 alpha 数量不同。若某次定期扣息耗尽全部可用抵押品仍不足抵付当期利息，仓位当场转入违约清算：协议将仓位内剩余抵押 alpha 与配套资产一并归入兑换池核销，不追扣持有人账户中的自由 TAO，该仓位随即关闭。[^long]

主动平仓时先保留信念锁仍要求锁住的部分，余下的先付息再还本。假设利息已结清，可卖部分全部卖完只能得到 97 TAO，欠款还差 3 TAO。

<figure class="diagram">
  <strong>平仓存在 3 TAO 本金缺口时的补款上限校验与回滚</strong>
  <b>上限 2，整笔回滚</b>
  <div class="slabs loose">
    <span class="empty" style="flex-grow: 3; --n: 3"><i v-for="n in 3"></i>要补 3，一格也不扣</span>
    <span style="flex-grow: 2"></span>
    <u style="--at: 40"></u>
  </div>
  <b>上限 5，结清</b>
  <div class="slabs loose">
    <span class="said" style="flex-grow: 3; --n: 3"><i v-for="n in 3"></i>用掉 3</span>
    <span class="empty" style="flex-grow: 2; --n: 2"><i v-for="n in 2"></i>没动用 2</span>
    <u style="--at: 100"></u>
  </div>
  <figcaption>一格是 1 TAO，竖线是补款上限。旧入口的补款上限为 0。</figcaption>
</figure>

`close_buy_long_v2` 的补款上限包含这次平仓要补的利息和本金。可支配余额不足，哪怕上限足够也不能结清。抵押借款则是另一条路径，持有人在开仓时已经拿到 TAO，主动平仓要从余额还本金。[^topup]

## 到期窗口

期限给出最早处理块。同一批每 600 个开仓块共享一个截止块。举例只用假设期限 10,000 块，实际两类期限见[参数速查](parameters.md#篮子与做空)。

| 项目 | 算法 | 结果 |
|---|---|---:|
| 开仓 | 假设 | 1,250 |
| 所在批次起点 | 向下取到 600 的整数倍 | 1,200 |
| 最早处理 | 1,250 + 10,000 | 11,250 |
| 最迟处理 | 1,200 + 10,000 + 7,200 − 1 | 18,399 |

<figure class="diagram">
  <strong>开仓第 1,250 块在 7,200 块批次网格下的到期处理窗口</strong>
  <div class="slabs">
    <span class="rest" style="flex-grow: 10000"><i>等待 10,000 块</i></span>
    <span class="paid" style="flex-grow: 7150"><i>可处理 7,150 块</i></span>
  </div>
  <div class="axis"><span style="--at: 0">开仓 1,250</span><span style="--at: 58.31">最早 11,250</span><span style="--at: 100">最迟 18,399</span></div>
  <figcaption>从开仓开始按块数画。开仓时已进入该批次 50 块，余下的处理窗口因此比 7,200 块少 50 块，首尾都算。</figcaption>
</figure>

链在窗口内随机选块。持仓期间若管理者改变期限，已开的仓位也会跟着移动窗口。[^time]

| 仓位类型 | 到期结算动作 | 资产不足或回退处理 |
|---|---|---|
| 空头（Short） | 先尝试用托管 TAO 从兑换池全额买回所欠 alpha | v507 买不够转逾期；v508 起当块尽数买回且持有人无退款，取自池子的仓位归还已买回 alpha 与配套 TAO，铸造型仓位按缺口规则核销[^short] |
| 杠杆多头（Buy-Long） | 先扣清累计利息，再按当前池价估算偿还本金所需的 alpha 数量 | 协议直接留存抵本 alpha 与配套份额，余量退回持有人质押；总值不足抵债时留存全部抵押品[^keep] |
| 抵押借款（Cash Long） | 按应还本息留存对应数量的抵押 alpha，余量退回原质押账户 | 若剩余抵押品退回失败，本次到期处理整笔回滚，仓位继续计息并在后续扣息块重试[^retry] |

### 空头到期未足额回购的缺口记账

假设原仓位有 100 枚 alpha，到期只能买回 80 枚，核算前须先区分开仓时的资金来源。此处仅计算单笔到期仓位对子网 `ResidualAlpha` 的**新增**写入量，不能将存储项中的历史累计值当作本次增量。[^shortfall]

| 资金来源 | 买回的 80 枚 | 另 20 枚 | 新增未消缺口 |
|---|---|---|---:|
| 从池里按比例取出（Lift） | 随配套 TAO 归池 | 开仓没有增铸，不需要补销 | 0 |
| 另行铸造（Mint），储备可再销 30 枚 | 销毁 | 只需再销 20 枚 | 0 |
| 另行铸造，储备距离最低保留量只有 12 枚 | 销毁 | 再销 12 枚，剩 8 枚 | 8 |

<figure class="diagram">
  <strong>100 枚空头到期仅买回 80 枚时三类资金来源的缺口核销对比</strong>
  <b>从池里取出，缺口 0</b>
  <div class="slabs loose">
    <span class="said" style="flex-grow: 80" data-k="back"><i>买回 80</i></span>
    <span class="rest" style="flex-grow: 20"><i>不用补 20</i></span>
  </div>
  <b>另行铸造，储备可再销 30，缺口 0</b>
  <div class="slabs loose">
    <span class="said" style="flex-grow: 80" data-k="back"><i>买回 80</i></span>
    <span class="cut" style="flex-grow: 20" data-k="cut"><i><span>再销 20</span></i></span>
  </div>
  <b>另行铸造，储备只剩 12 可销，缺口 8</b>
  <div class="slabs loose">
    <span class="said" style="flex-grow: 80" data-k="back"><i>买回 80</i></span>
    <span class="cut" style="flex-grow: 12" data-k="cut"><i><span>销 12</span></i></span>
    <span class="empty" style="flex-grow: 8"><i>8</i></span>
  </div>
  <figcaption>原仓位都是 100 枚，只统计本仓位新增的缺口。</figcaption>
</figure>

第三行可以用 `100 = 80 + 12 + 8` 对账。若只看从兑换池买回的数量，后两行看起来完全相同。保留最低储备是为了让兑换池继续有效报价；而在子网整体注销场景下，兑换池即将退役清算，改走独立的平滑价格定债路径。

[^shortfall]: 官方：[v508 到期处理变更](https://www.bittensor.com/releases/v508-upgrade)。源码：[v602 到期转入违约处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/expiry.rs#L195-L230)、[按来源计算差额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/interest.rs#L375-L414)、[储备下限与余额写入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L441-L481)。

## 子网注销

子网一旦标记注销，链即暂停正常开平仓、定期扣息与到期处理：首先按平滑价格与储备量核算空头债务（平滑值缺失时回退实时值），将归还的 TAO 并入可分金额；接着清算两类多头，最后由子网清理流程按[注销规则](subnet-lifecycle.md#注销)向普通质押者等分配剩余储备，上次扣款以来的未结利息免收。[^order]

### 子网注销时的空头定债公式

假设平滑储备 A 为 1,000 枚 alpha，价格为 0.09 TAO，空头数量 q 为 100。按最小单位先算 `q × 价格` 并向下取整，本例为 9 TAO。再算 `9 × A ÷ (A − q) = 10 TAO`。分母扣去 q，体现一次买回这笔数量带来的成本。链只用这个数定债，实际没有向兑换池发起交易。[^dissolve]

若是铸造型空头，应付 10 TAO。若是取自池子的空头，另有配套的 9 TAO 要先归还，应付合计 19。假设后者可用托管余额只有 15 TAO，也没有可补入的根网担保，就只付 15，其中 9 属于配套返还。若 q 已达到 A，公式的分母不再可用，代码改用最大整数表示债务，收取额仍受实际可用余额限制。

[^dissolve]: 源码：[v602 注销时按单笔空头估值、补入担保与支付](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/dissolution.rs#L261-L307)。

### 子网注销时的多头资不抵债剔除与重算

假设结清空头后剩 900 TAO，其他计入分配的 alpha 共 8,400 枚。还有两笔多头。

| 仓位 | 抵押 alpha | 借出 TAO | 按第一次分摊能分到 | 扣本金后 |
|---|---:|---:|---:|---:|
| 甲 | 1,500 | 80 | 150 | 暂计 70 TAO |
| 乙 | 100 | 20 | 10 | 不能抵债，退款为零 |

1. 先把借走的 TAO 加回来估价，`(900 + 80 + 20) / (8,400 + 1,500 + 100) = 0.1` TAO。
2. 按借款与抵押量之比从高到低检查。乙的 100 枚只分到 10 TAO，抵不完 20 TAO。把乙的借款与抵押量同时移出算式。
3. 重新算甲的净额，`(900 + 80) × 1,500 / (8,400 + 1,500) − 80 ≈ 68.48` TAO。最初的 70 TAO 高估了约 1.52 TAO。
4. 若所有多头的应收合计仍超过实际可支付金额，再等比例折减。[^adjust]

## 仓位查询与主动平仓命令

```bash
# 查看名下各子网借贷仓位的本金、累计计息、到期批次窗口
btcli lending list --json
# 主动平掉指定空头或杠杆多头（建议先加 --dry-run 核对滑点与补款上限）
btcli lending close-short --position-id 12 --dry-run
btcli lending close-buy-long --position-id 15 --max-top-up 5 --dry-run
```

## 来源

- 官方：[v508 到期规则](https://www.bittensor.com/releases/v508-upgrade)、[v601 信念锁抵押](https://www.bittensor.com/releases/v601-upgrade)
- 源码：[`v602` `pallets/lending/src/positions.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs)、[`expiry.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/expiry.rs)、[`dissolution.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/dissolution.rs)

[^close]: 源码：[v602 主动平仓回滚](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L1010-L1017)、[回购余量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/math.rs#L38-L53)、[平仓检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L1071-L1080)。
[^burn]: 源码：[净增量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L1131-L1153)、[销毁和事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L663-L703)。
[^long]: 源码：[v602 多头计息](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/math.rs#L531-L559)、[卖出抵押品](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L381-L423)、[杠杆多头定期扣款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/buy_longs.rs#L394-L431)。
[^topup]: 源码：[v601 补款入口](https://github.com/RaoFoundation/subtensor/blob/v601/pallets/lending/src/lib.rs#L1165-L1186)、[v602 默认与补款上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/buy_longs.rs#L221-L242)、[利息](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L445-L484)、[本金](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/buy_longs.rs#L268-L302)、[锁定部分](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/buy_longs.rs#L316-L349)、[归还本金](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L930-L954)。
[^time]: 源码：[v602 窗口参数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/schedule.rs#L63-L72)、[起止块](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/schedule.rs#L326-L368)、[期限更新](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/expiry.rs#L3-L10)。
[^short]: 源码：[v507 逾期](https://github.com/RaoFoundation/subtensor/blob/v507/pallets/lending/src/expiry.rs#L16-L27)、[v508 当块结算](https://github.com/RaoFoundation/subtensor/blob/v508/pallets/lending/src/expiry.rs#L16-L26)、[v602 处理顺序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/expiry.rs#L181-L227)。
[^keep]: 源码：[v602 到期处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/buy_longs.rs#L438-L480)、[池子留存](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/buy_longs.rs#L524-L530)、[不足时全留](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L332-L349)。
[^retry]: 源码：[v602 留存与退款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L666-L682)、[到期失败重试](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L772-L805)。
[^order]: 源码：[v602 注销次序](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/dissolution.rs#L3-L36)、[空头结清](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/dissolution.rs#L261-L307)。
[^adjust]: 源码：[多头排序与重新分摊](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/dissolution.rs#L338-L425)、[实际可支付额与等比例折减](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/dissolution.rs#L426-L466)。
