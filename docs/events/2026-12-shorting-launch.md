# 2026-12 做空与杠杆做多上线

> **证据**：官方规格与发布页、社群日报、链上参数  
> **相关**：[做空与借贷](../mechanisms/lending.md)

alpha 做空于 2026 年 12 月 15 日 18:49 UTC 在主网开放，杠杆做多在次日 17:52 UTC 开放。开放做空后一小时多，最小名义额就从 10 TAO 降到了 0.25 TAO。六天内，单个子网可做空的比例从 1% 分三次调到 20%，最长持仓从 7 天调到一年。

| 日期 | 事件 |
|---|---|
| 12-11 | 测试网发现可以抽干池子的缺陷并修补 |
| 12-14 | v505 打标签，包含借贷模块 |
| 12-15 | 主网 v506 在区块 9,729,686 打开 `IsShortingEnabled` |
| 12-15 | 有成员指出利息公式可以被利用，v508 改为随使用率变化 |
| 12-16 | 主网 v507 在区块 9,736,601 打开 `IsBuyLongingEnabled`，抵押借 TAO 保持关闭 |
| 12-18 至 22 | 上限、期限和担保系数多次调整，见下表。Const 称做空机制本身会给弱项目带来一次“purge”，并说自己会为此挨骂 |

## 参数改动记录

最初每 2,000 块取样，两次不同就二分到变化处。2026-12-26 又逐项对比了表中 12 个区块及各自的前一块。两次取样间改动又改回的情况仍可能漏掉。时间为 UTC。

| 时间 | 区块 | 改动 |
|---|---:|---|
| 12-15 19:42 | 9,729,953 | 最小名义额 10 → 1 TAO |
| 12-15 19:54 | 9,730,013 | 最小名义额 1 → 0.25 TAO |
| 12-16 13:51 | 9,735,394 | 可做空比例 1% → 5% |
| 12-18 15:53 | 9,750,398 | 可做空比例 5% → 10% |
| 12-18 20:10 | 9,751,683 | 做多可借比例 1% → 5% |
| 12-18 20:45 | 9,751,856、9,751,858 | 先是做空，24 秒后是做多。两类仓位的到期窗口起点都改为持有 2,628,000 块 |
| 12-20 22:08 | 9,766,673 | 做多担保系数 100% → 50%，利率上限 200% → 100% |
| 12-21 23:10 | 9,774,179 | 做多担保系数 50% → 25%，利率上限 100% → 18% |
| 12-21 23:13 | 9,774,197 | 做多可借比例 5% → 10% |
| 12-21 23:14 | 9,774,200 | 可做空比例 10% → 20% |
| 12-22 14:59 | 9,778,924 | 做多担保系数 25% → 75% |

### 担保系数降到 25% 的 15 小时 49 分钟

假设等权池对应的子网一共发行 10,000 枚 alpha，借款占池内 TAO 的 2%。[抛售覆盖量](../mechanisms/lending.md#担保系数-75-用在哪里)在乘系数之前约为 `10,000 × (2 × 0.02 − 0.02²) = 396` 枚。系数 25% 时这项为 99 枚，调回 75% 后为 297 枚。

还需另加利息预留量，池中随借款配出的 alpha 也算担保。个人要另交多少，单凭 25% 这个系数算不出。见 [v508 公式](https://github.com/RaoFoundation/subtensor/blob/v508/pallets/lending/src/longs.rs#L181-L198)和[两次检查](https://github.com/RaoFoundation/subtensor/blob/v508/pallets/lending/src/longs.rs#L299-L311)。

<figure class="diagram trend steps">
  <strong>单个子网的可做空比例上限 · 主网</strong>
  <div class="plot">
    <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 95H150V75H300V50H450V0H600V100H0Z" fill="currentColor" opacity=".09"/>
      <path d="M0 95H150V75H300V50H450V0H600" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
    </svg>
    <span style="left: 12.5%; --level: 95%"><b>1%</b>12-15</span>
    <span style="left: 37.5%; --level: 75%"><b>5%</b>12-16</span>
    <span style="left: 62.5%; --level: 50%"><b>10%</b>12-18</span>
    <span style="left: 87.5%; --level: 0%"><b>20%</b>12-21</span>
  </div>
  <figcaption>2026 年 12 月主网。横向按调参次序排列，间隔不代表持续时间。</figcaption>
</figure>

## 支持与反对

支持者认为，没有做空时坏子网的价格只能靠持有人自己卖下来，做空让看空的人也能表达意见，尾部子网更快出清。

反对者的担心有三条：小池子容易被砸；子网团队要分心防守价格；价格又决定排放，做空等于直接压低一个团队的收入。

## 教训

- 上线前的规格写得很细，上线后的参数却在聊天中边问边改。同样的精确度应当用在参数上：先定好调整步长和观察期。
- 可做空比例从 1% 到 20% 只隔六天，做多担保系数两天内减到四分之一又调回四分之三，规格里按 1% 做的风险分析不再适用。
- 子网团队要假设负面消息会被交易。事故披露要快、要一次说清，拖延会给先知道的人留下套利空间。
- 复算旧仓位要区分开仓时适用的检查和当前[到期窗口](../mechanisms/lending-settlement.md#到期窗口)。期限变化也会影响已开的仓位。

## 来源

- 官方：[V503](https://www.bittensor.com/releases/v503-upgrade)、[V508](https://www.bittensor.com/releases/v508-upgrade) 发布页，[借贷规格](https://github.com/RaoFoundation/subtensor/blob/v602/docs/lending/SPEC-v2.3.md)
- 社群日报 [12-16](http://www.1t1b.ai/2026-12-16)、[12-19](http://www.1t1b.ai/2026-12-19)
- 链上：主网 `Lending` 模块的三项开关和 `LendingParamsStore`、`ShortParamsStore`、`LongParamsStore`，另核 `System.LastRuntimeUpgrade` 和区块时间，2026-12-24 取样、12-26 复查。
