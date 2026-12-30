<script setup lang="ts">
import ShortLab from "../.vitepress/theme/ShortLab.vue";
</script>

# 做空与借贷

> **状态**：主网 2026-12-15 开放做空，12-16 开放杠杆做多；抵押借 TAO 未开放（时间为 UTC）<br>
> **核对**：v603，主网区块 9,829,430、测试网区块 8,767,776（2026-12-29）<br>
> **相关**：[上线与调参](../events/2026-12-shorting-launch.md)、[平仓与到期](lending-settlement.md)、[alpha 与兑换池](alpha-pool.md)

subtensor 内置的 `pallet-lending` 原生借贷模块定义了子网 alpha 做空、借 TAO 即刻买入本池 alpha（杠杆做多）与抵押 alpha 借出自由 TAO 三类定期仓位；Finney 主网于 2026 年 12 月 15 日与 16 日先后开放前两类，抵押借出自由 TAO 仍保持关闭。所有仓位均不设盯市价格强平线，二级市场价格剧烈波动不会触发盘中清算，仅在定期扣息耗尽抵押品、持仓期满进入链上结算窗口或子网淘汰注销时结清本息。

## Lift 模式下的做空开仓资金流

主网取样高度将做空资金源 `ShortFunding` 设为 `Lift` 模式：开仓时协议按当前储备比例，从兑换池同步抽离 `q` 枚 alpha 与配套的 `L` 枚 TAO（单独冻结保管），随即将 `q` 枚 alpha 卖回原池换得 `P` 枚 TAO，并连同开仓者自付保证金 `C` 一并锁入担保池；平仓时买回等量 alpha，连同原配套保管的 `L` 枚 TAO 归还兑换池（另一未启用的可选模式直接铸造与销毁空头 alpha，不抽离池内配套 TAO）。

沿用[官方 v503 说明页](https://www.bittensor.com/releases/v503-upgrade/lending)的等权池与初始 4 倍担保设定（主网已于 2026-12-27 区块 9,814,877 将担保倍数下调为 2 倍，同仓位锁住担保降至 1,000 TAO、自付保证金降至 505 TAO）。池里有 50,000 TAO、500,000 枚 alpha，块初现价和做空慢价都取 0.1 TAO。做空 5,000 枚，先忽略取整和费用。

| 步骤 | 池内 TAO | 池内 alpha | 资金流向与托管状态 |
|---|---:|---:|---|
| 开仓前 | 50,000 | 500,000 | 现价 0.1 |
| 取出 1% | 49,500 | 495,000 | 配套的 500 TAO 单独保管 |
| 卖回 5,000 枚 | 49,005 | 500,000 | 得到 `49,500 × 5,000 / 500,000 = 495` TAO |
| 补足担保 | 49,005 | 500,000 | 开仓者再交 1,505 TAO，合计锁住 2,000 TAO |

<figure class="diagram">
  <strong>4 倍担保（2,000 TAO）的资金组成与配套隔离</strong>
  <b>锁住的担保 2,000</b>
  <div class="slabs">
    <span class="rest" style="flex-grow: 495"><i>卖出所得<b>495</b></i></span>
    <span class="said" style="flex-grow: 1505"><i>自有补足<b>1,505</b></i></span>
  </div>
  <b>另存 500</b>
  <div class="slabs loose">
    <span class="rest" style="flex-grow: 500"><i>配套取出<b>500</b></i></span>
    <span style="flex-grow: 1500"></span>
  </div>
  <figcaption>上下两行共用同一刻度；下排 500 TAO 在平仓时直接归还兑换池，不可重复冲抵保证金。</figcaption>
</figure>

### 单笔空头的三项金额口径

同一笔 5,000 枚 alpha 的空头仓位，在协议内对应三项不同的 TAO 口径（慢价指半衰期 25 块的 `ShortSlowPrice`）：

| 口径 | 本例金额 | 计算式 | 用途与边界 |
|---|---:|---|---|
| 锁住担保 | 2,000 TAO | `4 × max(卖出所得, q × max(现价, 慢价))` | 减去卖出所得 495 TAO 后，开仓者另交保证金 1,505 TAO[^cover] |
| 计息本金 | 500 TAO | `max(卖出所得, q × 慢价)` | 有慢价时不再同现价取高；若慢价为 0.09，担保仍为 2,000 TAO，计息本金降为 495 TAO[^base] |
| 占用额度 | 1,000 TAO | `计息本金 + 配套取出 L` | 按 20% 子网额度上限 `min(50,000, 49,005) × 20% = 9,801` TAO 计占 10.20%；若按上线初 1% 上限（490.05 TAO）则无法开仓[^cap] |

### 七天利息的新旧本金口径差异

官方旧例用卖出后约 490 TAO 的市值、18% 年利率估出 7 天利息约 1.69 TAO。v506 已记录开仓时的计息本金。若七天的实际年利率始终是 18%，上例应计 `500 × 18% × 7 / 365 ≈ 1.73` TAO。[^base]

沿用旧例中价格下跌后的回购成本 395.58 TAO，净收益约为 `495 − 395.58 − 1.73 = 97.69` TAO。若回购成本为 644.41 TAO，净亏约 151.14 TAO。回购要看当时的池深，旧例里的约 3.9 倍价格不能套给别的池子。

<ShortLab />

## 做空：当前参数

| 参数 | 上线时 | 2026-12-29 链上值 |
|---|---:|---:|
| 单个子网可做空比例 | 1% | 20% |
| 最长持仓 | 7 天 | 2,628,000 块，约 1 年 |
| 最小名义额 | 10 TAO | 0.25 TAO |
| 担保倍数 | 4 | 2（12-27 区块 9,814,877 由 4 下调） |
| 基础年利率 | max(18%, 2 × 根比例)，上限 200% | 实测质押收益（无下限），按使用率抬升，上限 100%（12-27 由 200% 下调） |
| 提前平仓最短计息期（`FlowShortMinHold`） | 50,400 块（v509 引入） | 0 块（12-27 区块 9,814,877 清零） |

### 利率和扣款

v506 以根网比例估算质押收益，设 18% 下限。v508 起用实测年化收益，没有平滑观测值时才用根网比例估算。`LendingParamsStore.apr_bps` 仍可读到 1,800，空头利率已不再用它保底。[^rate]

假设另一子网的年化收益为 8%，做空额度使用率 25%，为对照旧例先设利率上限为 200%（测试网现值；主网在 12-27 已调为 100%，按现行主网算则为 `8% + (100% − 8%) × 25% = 31%`）。先算子网年利率 `8% + (200% − 8%) × 25% = 56%`。按慢价折算的债务若超过剩余担保，个人利率还可能再提高，仍受上限约束。已平仓待处理的回补金额会挤占新开仓额度，计算利率时不加这一项。[^use]

若 500 TAO 的本金按 56% 计息满 1,800 块，利息约 `500 × 56% × 1,800 / 2,628,000 = 0.19178` TAO。链逐段累计并保留不足 1 rao 的余数，首次定期扣款在开仓所在窗口的**下一个**窗口中随机选块，相邻两次扣款未必恰好间隔 1,800 块。[^window]

对开仓时记有资金流的空头，若 `FlowShortMinHold > 0`，持有人提前平仓还要按基础利率补足最短计息期（v509 引入）。区块 9,805,628 时主网 `FlowShortMinHold` 曾设为 50,400 块，持有 7,200 块平仓还差 43,200 块，若基础年利率为 8% 须补息约 `500 × 8% × 43,200 / 2,628,000 = 0.658` TAO；区块 9,814,877（2026-12-27）起主网已将 `FlowShortMinHold` 清零。[^early]

### 区间累计计息与末块事件利率的差异

单看某一个区块时点（沿用同一 5,000 枚 alpha、保证金 1,505 TAO、卖出所得 495 TAO，担保总额 `C + P = 2,000` TAO，配套取出的 500 TAO 归兑换池保管不计入担保；设子网按使用率调整后的年利率为 56%，上限 200%），不同假设慢价下的瞬时个人年利率如下：[^stretch]

| 做空慢价 | 债务估值 | 债务 ÷ 担保 | 该时点个人年利率 |
|---|---:|---:|---:|
| 0.20 | 1,000 | 0.5 | 56%，不因担保富余打折 |
| 0.40 | 2,000 | 1 | 56% |
| 0.60 | 3,000 | 1.5 | 56% × 1.5 = 84% |
| 1.60 | 8,000 | 4 | 224% 超过上限，取 200% |

放到整个 1,800 块扣息区间，设期间无其他结息，前后各 900 块的慢价分别为 0.20 与 0.60，担保量不变，忽略进位余数。链分段累计三组指标，结息时才对整段取上下界（提取共同本金与全年块数分母后）：[^windowmath]

1. 子网利率累计为 `56% × 1,800 = 1,008`。
2. 按债务比例放大的累计值为 `56% × (0.5 × 900 + 1.5 × 900) = 1,008`。
3. 上限累计为 `200% × 1,800 = 3,600`。前两项取大，再与上限取小，仍是 1,008。
4. 乘冻结的计息本金并除以全年块数，得到 `500 × 1,008 ÷ 2,628,000 ≈ 0.19178 TAO`。

末块瞬时利率虽显示 84%，若直接将其乘满整个区间会误算为 0.28767 TAO；先把前后两段各自套用下限再求平均也会误算为 70%（相当于人为拆分了结息边界）。对账须核查上次结息以来的累计索引差、前序余数与实际可扣担保；提前平仓的未满期补息另按基础利率向上取整，不足偿付时返回 `CloseInsolvent`。[^windowmath]

[^stretch]: 源码：[v602 计息本金](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/types.rs#L191-L210)、[持仓分母和个人利率](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/types.rs#L239-L257)、[慢价缺失时回退现价](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/interest.rs#L120-L124)。
[^windowmath]: 源码：[三项累计与区间取界](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/math.rs#L457-L499)、[已付金额与事件利率分别计算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L382-L405)、[未满期补息](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L1034-L1066)。

### 用根网质押担保

v508 起可以用同一验证者名下的根网质押担保。担保中的 TAO 仍赚取根网分红，期间不能撤回。利息从这部分质押扣除并销毁，正常结清只动用缺口所需金额，其余解除担保。[^root]

## 做多

借贷模块内置两类开关相互独立的多头接口：

| 产品 | 链上调用 | `btcli` 里的名字 | 主网 | 测试网 |
|---|---|---|---|---|
| 抵押 alpha 借出 TAO | `open_long` | `lending borrow` | 关 | 关 |
| 借 TAO 加杠杆买 alpha | `open_buy_long` | `lending long` | 开 | 关 |

截至 [2026-12-29 复查](parameters.md)，主网仍只开放第二种。官方列出了[抵押借款的管理开关](https://www.bittensor.com/docs/tx/set-longing-enabled)，未查到开放日期。

杠杆做多（`open_buy_long`）的执行步骤如下：

1. 开仓者锁定自有抵押品 `A` 枚 alpha。
2. 协议从兑换池按比例抽出 `L` 枚 TAO 与配套 alpha。
3. 抽出的 `L` 枚 TAO 当场在同一兑换池买入 alpha（照扣兑换费），所得 alpha 与抵押品 `A` 合并锁定，开仓者账户不收到自由支配的 TAO。
4. 平仓时卖出一部分锁住的 alpha，把 `L` 还回池子，剩下的退给开仓者。

沿用 50,000 TAO 对 500,000 枚 alpha 的等权池，借 100 TAO，先配套取走 1,000 枚 alpha，剩下 49,900 TAO、499,000 枚 alpha。忽略费用，借来的 TAO 能换到 `499,000 × 100 / 50,000 = 998` 枚 alpha。官方旧例中价格涨 20% 后多得 166.5 枚的结果同样忽略了费用和利息。实际买入收兑换费。[^buy]

平仓所得不足时，旧入口会拒绝平仓。v601 增加可指定补款上限的入口，此时还可能动用自由 TAO。见[欠 100 TAO、只能卖出 97 TAO 的例子](lending-settlement.md#杠杆做多)。

两种做多共用一组参数：

| 参数 | 上线时 | 2026-12-26 链上值 |
|---|---:|---:|
| 单个子网可借出的池中 TAO 比例 | 1% | 10% |
| 最长持仓 | 7 天 | 2,628,000 块，约 1 年 |
| 抛售担保系数（dump cover） | 100% | 75% |
| 基础年利率 / 上限 | 18% / 200% | 18% / 18% |

### 抛售覆盖与利息预留公式

开仓准入要求开仓者抵押的 alpha 加上随借款配套取出的 alpha，不低于抛售覆盖量与利息预留量 `h` 之和（借出 TAO 新买到的 alpha 不计入本次准入，且块初池与执行时实时池均须通过检查）：[^risk]

```text
要求总 alpha = ceil(X × [1 − (1 − l)^(1 / w_alpha)] × dump_cover_bps / 10,000) + h
最大可能欠息 I_max = ceil(L × rate_cap_bps × (max_duration + 7,200) / (10,000 × 2,628,000))
```

式中 `X` 为子网可抛售 alpha 供应量，`l = L / T` 为借出 TAO 占取出前池内 TAO 的比例，`w_alpha` 为池中 alpha 权重（等权池下括号内化简为 `2l − l²`）。第二项 `h` 先按上限利率计满“最长持仓加 7,200 块到期窗口”的最大欠息 `I_max`，再代入**假定全网抛售压低价格后的兑换池**，按 `alpha_to_raise` 公式向上取整折算出 alpha 数量。

设该子网 alpha 发行总量为 1,000,000 枚，等权兑换池有 50,000 TAO 与 500,000 枚 alpha，借出 `L = 100` TAO（`l = 0.002`）。第一项抛售覆盖量为 `1,000,000 × (2l − l²) × 75% = 2,997` 枚；按主网 `rate_cap = 18%`、最长持仓 `2,628,000` 块加 `7,200` 块窗口算得 `I_max ≈ 18.05` TAO，在池外另 500,000 枚全部卖回后的池态（约 25,000 TAO 兑 1,000,000 alpha，边际价降至 0.025 TAO）下，筹足 18.05 TAO 约需预留 `h ≈ 723` 枚 alpha。两项合计约 3,720 枚，扣除配套取出的 1,000 枚后，开仓者实需抵押约 2,720 枚 alpha。调整抛售担保系数只会改变第一项，不改变 `h`。[^formula]

当前主网做多的基础年利率和上限均为 18%。自 v601 起可用[信念锁](conviction.md)下的 alpha 作 `buy-long` 担保，平仓可卖出的数量仍受剩余锁定量约束。

## 仓位数量

每个 coldkey 在同一子网的每种借贷产品上最多持有一个仓位。跨子网总仓位上限可由根权限调整，区块 9,805,628 读数为 `MaxPositionsPerHolderStore = 256`；同块全网 `TotalPositions = 105` 为三类产品合计的活跃仓位数，不等于独立持有人数。

## 对子网与持有人的影响

做空开仓向兑换池卖出 alpha，杠杆做多开仓则从兑换池买入，两者都会改变随后的资金流与[子网份额](subnet-share.md)（v603 起空头平仓与违约回补立即恢复[信用流量](credited-flow.md#v603-的三项修正)）。主动平仓、定期扣息与到期结算的资金方向各异：杠杆多头到期时协议通常直接留存一部分抵押 alpha 抵偿本金，不会把整笔到期仓位全部抛向兑换池。

<figure class="illustration">
  <strong>借贷池对称抽离、托管与结清</strong>
  <span class="plate"><img src="/images/lending-lift-flow.webp" alt="开仓时从子网兑换池同比例抽离 alpha 与 TAO 以保持开仓前边际现价不变，随后分别进入做空或杠杆做多分支；持仓期资金锁入链上独立托管账户，每 1,800 块随机区块扣息销毁且不设盘中盯市强平线；终态分为主动平仓、持仓期满自动平仓、抵押耗尽违约或子网注销清算三类出口。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>做空与杠杆做多共用兑换池对称抽离（Lift）与独立托管账本，盘中币价波动不触发强平，每 6 小时周期随机扣息，仅在主动平仓、持仓期满、抵押耗尽或子网注销时结清。</figcaption>
</figure>

持仓须留意三项风险：浅池平仓滑点较高，账面浮盈可能在回购或卖币还本时被滑点抵消；额度上限、利率上限与持仓期限均由管理密钥直接调整，无强制公示期；一旦子网触发注销，所有未结仓位立即转入[注销统一清算顺序](lending-settlement.md#子网注销)，并同步改变普通质押者的可分金额。

## 报价与市场查询命令

```bash
# 查看指定子网当前的做空/做多额度使用率、当前年利率与参数
btcli query lending-market --netuid 1 --json
# 按实时池深模拟开立 5,000 枚 alpha 空头所需的保证金与预估利息
btcli query quote-open-short --netuid 1 --amount 5000 --json
# 按实时池深模拟借 100 TAO 杠杆做多所需的最低抵押 alpha（含抛售覆盖与利息预留）
btcli query quote-open-buy-long --netuid 1 --tao-amount 100 --json
```

## 来源

- 官方：[借贷规格 v2.3](https://github.com/RaoFoundation/subtensor/blob/v602/docs/lending/SPEC-v2.3.md)，[做多规格](https://github.com/RaoFoundation/subtensor/blob/v602/docs/lending/SPEC-longs.md)，[V503](https://www.bittensor.com/releases/v503-upgrade)、[V508](https://www.bittensor.com/releases/v508-upgrade)、[V601](https://www.bittensor.com/releases/v601-upgrade) 发布页
- 链上：`Lending` 模块的 `IsShortingEnabled`、`IsLongingEnabled`、`IsBuyLongingEnabled`、`ShortParamsStore`、`LongParamsStore`、`LendingParamsStore`、`MaxPositionsPerHolderStore`、`ShortFunding`、`TotalPositions` 和 `SubtensorModule.FlowShortMinHold`。可用[参数速查](parameters.md)的脚本复查主要开关。

[^cover]: 源码：[v602 按比例取出](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/math.rs#L191-L213)、[担保公式](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/math.rs#L94-L115)、[开仓验算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L767-L809)、[v602 两种定价](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/pool.rs#L94-L123)。
[^base]: 源码：[v506 确定本金](https://github.com/RaoFoundation/subtensor/blob/v506/pallets/lending/src/positions.rs#L664-L675)、[v602 本金与旧仓兼容](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/types.rs#L195-L204)、[计息基数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/types.rs#L267-L283)。官方：[v503 旧算例](https://www.bittensor.com/releases/v503-upgrade/lending)。
[^cap]: 源码：[v602 额度分子](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L332-L358)、[池深选择](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L787-L800)。
[^rate]: 源码：[v506](https://github.com/RaoFoundation/subtensor/blob/v506/pallets/lending/src/positions.rs#L157-L182)、[v508](https://github.com/RaoFoundation/subtensor/blob/v508/pallets/lending/src/positions.rs#L166-L192)、[v602 的基础利率](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L163-L194)、[缺少观测值时的回退](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/staker_yield.rs#L86-L91)。
[^use]: 源码：[使用率分子](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L332-L350)、[v602 使用率与利率](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/math.rs#L230-L264)、[区间计息](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/math.rs#L457-L499)。
[^window]: 源码：[每年块数](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lending.rs#L51-L53)、[v602 扣息窗口](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/interest.rs#L19-L40)。
[^early]: 源码：[v509 补息](https://github.com/RaoFoundation/subtensor/blob/v509/pallets/lending/src/positions.rs#L1020-L1036)、[v602 开仓标记](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L944-L952)、[提前平仓](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L1034-L1068)。
[^root]: 源码：[v508 根网担保](https://github.com/RaoFoundation/subtensor/blob/v508/pallets/lending/src/lib.rs#L1106-L1122)、[v602 扣除与释放](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/root_collateral.rs#L1-L19)。官方：[v508](https://www.bittensor.com/releases/v508-upgrade)。
[^buy]: 源码：[v602 借款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L850-L864)、[杠杆买入](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/buy_longs.rs#L132-L181)、[买入使用的费率](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/buy_longs.rs#L76-L99)。
[^risk]: 源码：[两次检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L292-L309)、[v602 计入配套 alpha](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L80-L97)、[供应量与公式](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L170-L199)。
[^formula]: 源码：[v602 覆盖量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/math.rs#L124-L153)、[利息预留量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/longs.rs#L224-L246)。
