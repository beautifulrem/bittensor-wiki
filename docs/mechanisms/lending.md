<script setup lang="ts">
import ShortLab from "../.vitepress/theme/ShortLab.vue";
</script>

# 做空与借贷

> **状态**：主网 2026-12-15 开放做空，12-16 开放杠杆做多；抵押借 TAO 未开放（时间为 UTC）  
> **核对**：v602，主网区块 9,805,628、测试网区块 8,743,980（2026-12-26）<br>
> **相关**：[上线与调参](../events/2026-12-shorting-launch.md)、[平仓与到期](lending-settlement.md)、[alpha 与兑换池](alpha-pool.md)

同样是借 TAO，一种把 TAO 交给借款人，另一种在同一个池子里立即买入 alpha。主网只开放了后一种和做空。三种仓位都可能耗尽抵押品。价格变动本身不会触发即时强平，仍要区分定期付息、到期和子网注销。

## 做空时的三笔钱

主网的 `ShortFunding` 在取样时为 `Lift`。协议从池中按比例取出 `q` 枚 alpha 和 `L` 枚 TAO，把 alpha 卖回原池，得到 `P` 枚 TAO。开仓者另交保证金 `C`。平仓买回相同数量的 alpha，连同保管的 `L` 放回池子。另一种可配置模式会铸造和销毁 alpha，不从池中配套取出 TAO。

沿用[官方 v503 说明页](https://www.bittensor.com/releases/v503-upgrade/lending)的等权池。池里有 50,000 TAO、500,000 枚 alpha，块初现价和做空慢价都取 0.1 TAO。做空 5,000 枚，先忽略取整和费用。

| 步骤 | 池内 TAO | 池内 alpha | 钱去了哪里 |
|---|---:|---:|---|
| 开仓前 | 50,000 | 500,000 | 现价 0.1 |
| 取出 1% | 49,500 | 495,000 | 配套的 500 TAO 单独保管 |
| 卖回 5,000 枚 | 49,005 | 500,000 | 得到 `49,500 × 5,000 / 500,000 = 495` TAO |
| 补足担保 | 49,005 | 500,000 | 开仓者再交 1,505 TAO，合计锁住 2,000 TAO |

<figure class="diagram">
  <strong>2,000 TAO 的担保里，自己要出多少？</strong>
  <b>锁住的担保 2,000</b>
  <div class="slabs">
    <span class="rest" style="flex-grow: 495"><i>卖出所得<b>495</b></i></span>
    <span class="said" style="flex-grow: 1505"><i>自己另付<b>1,505</b></i></span>
  </div>
  <b>另存 500</b>
  <div class="slabs loose">
    <span class="rest" style="flex-grow: 500"><i>配套取出<b>500</b></i></span>
    <span style="flex-grow: 1500"></span>
  </div>
  <figcaption>两行同一刻度。下面的 500 TAO 平仓时归还池子，不能用它再抵一次保证金。</figcaption>
</figure>

### 同一个仓位为什么有三个数

- **担保 2,000 TAO**。取卖出所得和按较高价格计算的名义额中较大的一项，乘本次主网的 4 倍。即 `4 × max(495, 5,000 × max(现价, 慢价))`。所需担保减去已锁的 495 TAO，就是另交的保证金。这里的慢价是 `ShortSlowPrice`，半衰期 25 块。[^cover]
- **计息本金 500 TAO**。取 `max(495, 5,000 × 慢价)`。有慢价时不再同现价取高。若做空慢价只有 0.09，其他条件不变，担保仍为 2,000 TAO，计息本金变为 495 TAO。[^base]
- **占用额度 1,000 TAO**。计息本金再加配套取出的 500 TAO。假设没有其他占用，按 20% 上限，额度为 `min(50,000, 49,005) × 20% = 9,801` TAO，本笔用了约 10.20%。套用上线时的 1% 上限，额度只有 490.05 TAO，这个例子过不了开仓检查。[^cap]

### 七天利息为什么差 0.04 TAO

官方旧例用卖出后约 490 TAO 的市值、18% 年利率估出 7 天利息约 1.69 TAO。v506 已记录开仓时的计息本金。若七天的实际年利率始终是 18%，上例应计 `500 × 18% × 7 / 365 ≈ 1.73` TAO。[^base]

沿用旧例中价格下跌后的回购成本 395.58 TAO，净收益约为 `495 − 395.58 − 1.73 = 97.69` TAO。若回购成本为 644.41 TAO，净亏约 151.14 TAO。回购要看当时的池深，旧例里的约 3.9 倍价格不能套给别的池子。

<ShortLab />

## 做空：当前参数

| 参数 | 上线时 | 2026-12-26 链上值 |
|---|---:|---:|
| 单个子网可做空比例 | 1% | 20% |
| 最长持仓 | 7 天 | 2,628,000 块，约 1 年 |
| 最小名义额 | 10 TAO | 0.25 TAO |
| 担保倍数 | 4 | 4 |
| 基础年利率 | max(18%, 2 × 根比例)，上限 200% | 实测质押收益（无下限），按使用率抬升，上限 200% |

### 利率和扣款

v506 以根网比例估算质押收益，设 18% 下限。v508 起用实测年化收益，没有平滑观测值时才用根网比例估算。`LendingParamsStore.apr_bps` 仍可读到 1,800，空头利率已不再用它保底。[^rate]

假设另一子网的年化收益为 8%，做空额度使用率 25%，上限 200%。先算子网年利率 `8% + (200% − 8%) × 25% = 56%`。按慢价折算的债务若超过剩余担保，个人利率还可能再提高，仍受上限约束。已平仓待处理的回补金额会挤占新开仓额度，计算利率时不加这一项。[^use]

若 500 TAO 的本金按 56% 计了整整 1,800 块，利息约 `500 × 56% × 1,800 / 2,628,000 = 0.19178` TAO。链逐段累计并保留不足 1 rao 的余数，首次定期扣款在开仓所在窗口的**下一个**窗口中随机选块。两次扣款未必正好相隔 1,800 块。[^window]

对开仓时记有资金流的空头，持有人提前平仓还要按基础利率补足最短计息期。v509 已有这条规则。区块 9,805,628 的 `FlowShortMinHold` 为 50,400 块，持有 7,200 块时还差 43,200 块。若基础年利率为 8%，补息约 `500 × 8% × 43,200 / 2,628,000 = 0.658` TAO。[^early]

### 扣息事件写着 84%，为什么实扣接近 56%

先看一个时点。沿用开仓例子的 5,000 枚 alpha、保证金 1,505 TAO、卖出所得 495 TAO。持仓用于担保的总额是 `C + P = 2,000`，配套取出的 500 TAO 属于池子，不能再加一次。设子网按额度使用率调整后的年利率为 56%，上限 200%。以下慢价为假设值。[^stretch]

| 做空慢价 | 债务估值 | 债务 ÷ 担保 | 该时点个人年利率 |
|---|---:|---:|---:|
| 0.20 | 1,000 | 0.5 | 56%，不因担保富余打折 |
| 0.40 | 2,000 | 1 | 56% |
| 0.60 | 3,000 | 1.5 | 56% × 1.5 = 84% |
| 1.60 | 8,000 | 4 | 224% 超过上限，取 200% |

再看一次扣息覆盖的整个区间。设期间没有其他结息，前后各 900 块，计息索引分别按 0.20 和 0.60 的慢价累计，担保量不变，忽略进位余数。链累计三组数，在结息时才对整段取上下限。把共同的本金和年化分母先提出来，剩下的量如下。[^windowmath]

1. 子网利率累计为 `56% × 1,800 = 1,008`。
2. 按债务比例放大的累计值为 `56% × (0.5 × 900 + 1.5 × 900) = 1,008`。
3. 上限累计为 `200% × 1,800 = 3,600`。前两项取大，再与上限取小，仍是 1,008。
4. 乘冻结的计息本金并除以全年块数，得到 `500 × 1,008 ÷ 2,628,000 ≈ 0.19178 TAO`。

末块显示 84%，把它乘整个区间会算成 0.28767 TAO。把两段分别保底后再平均也会算成 70%，相当于改变了结息边界。核账要看上次结息以来的索引差、旧余数和实际可扣担保。提前平仓的未满期补息另按基础利率向上取整。若无法付清，调用报 `CloseInsolvent`。[^windowmath]

[^stretch]: 源码：[v602 计息本金](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/types.rs#L191-L210)、[持仓分母和个人利率](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/types.rs#L239-L257)、[慢价缺失时回退现价](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/interest.rs#L120-L124)。
[^windowmath]: 源码：[三项累计与区间取界](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/math.rs#L457-L499)、[已付金额与事件利率分别计算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L382-L405)、[未满期补息](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/lending/src/positions.rs#L1034-L1066)。

### 用根网质押担保

v508 起可以用同一验证者名下的根网质押担保。担保中的 TAO 仍赚取根网分红，期间不能撤回。利息从这部分质押扣除并销毁，正常结清只动用缺口所需金额，其余解除担保。[^root]

## 做多

代码里有两种产品，开关各自独立，名字容易混：

| 产品 | 链上调用 | `btcli` 里的名字 | 主网 | 测试网 |
|---|---|---|---|---|
| 抵押 alpha 借出 TAO | `open_long` | `lending borrow` | 关 | 关 |
| 借 TAO 加杠杆买 alpha | `open_buy_long` | `lending long` | 开 | 关 |

截至 [2026-12-26 复查](parameters.md)，主网仍只开放第二种。官方列出了[抵押借款的管理开关](https://www.bittensor.com/docs/tx/set-longing-enabled)，未查到开放日期。

杠杆做多的过程：

1. 开仓者锁住自己的 `A` 个 alpha。
2. 协议从兑换池按比例取出 `L` 个 TAO 和对应的 alpha。
3. 这 `L` 个 TAO 当场在同一个池子买入 alpha，照付兑换费。买到的 alpha 和 `A` 锁在一起，开仓者拿不到 TAO。
4. 平仓时卖出一部分锁住的 alpha，把 `L` 还回池子，剩下的退给开仓者。

按上面的等权池，借 100 TAO，先配套取走 1,000 枚 alpha，剩下 49,900 TAO、499,000 枚 alpha。忽略费用，借来的 TAO 能换到 `499,000 × 100 / 50,000 = 998` 枚 alpha。官方旧例中价格涨 20% 后多得 166.5 枚的结果同样忽略了费用和利息。实际买入收兑换费。[^buy]

平仓所得不足时，旧入口会拒绝平仓。v601 增加可指定补款上限的入口，此时还可能动用自由 TAO。见[欠 100 TAO、只能卖出 97 TAO 的例子](lending-settlement.md#杠杆做多)。

两种做多共用一组参数：

| 参数 | 上线时 | 2026-12-26 链上值 |
|---|---:|---:|
| 单个子网可借出的池中 TAO 比例 | 1% | 10% |
| 最长持仓 | 7 天 | 2,628,000 块，约 1 年 |
| 抛售担保系数（dump cover） | 100% | 75% |
| 基础年利率 / 上限 | 18% / 200% | 18% / 18% |

### 担保系数 75% 用在哪里

链估算其他持有人把能卖的 alpha 都卖进池子时，需要留下多少 alpha 才能覆盖借款。再为未来的利息预留一份。两项都算好后，才与开仓者抵押的 alpha 加配套取出的 alpha 比较。借来的 TAO 买到的新 alpha 还不能用于通过这次检查。块初和实际执行时的池子都要通过。[^risk]

设该子网的 alpha 发行总量为 1,000,000 枚，池里仍是 50,000 TAO 和 500,000 枚 alpha。借 100 TAO，占比 `l = 100 / 50,000 = 0.002`。对等权池，抛售覆盖量约为 `1,000,000 × (2l − l²) × 75% = 2,997` 枚。扣除配套的 1,000 枚，还需抵押约 1,997 枚，**另加利息预留量**。把系数调到 25% 也只改变第一项。[^formula]

当前主网做多的基础年利率和上限均为 18%。v601 起可使用[信念锁](conviction.md)下的 alpha 担保。可卖出的数量还受剩余锁定量限制。

## 仓位数量

每个 coldkey 在一个子网上，每种产品最多一个仓位。跨子网的上限从最初的 32 个改为可调参数，区块 9,805,628 读到 `MaxPositionsPerHolderStore = 256`。同块全网 `TotalPositions = 105`，这是三个产品合计的仓位数，不代表 105 名持有人。

## 对子网的影响

做空开仓把 alpha 卖进池子，杠杆做多开仓则买入。两者都可能影响之后的[子网份额](subnet-share.md)。主动平仓、扣息、到期的资金方向各不相同。例如杠杆多头到期时，协议通常直接留存一部分 alpha 清偿本金，不能把所有到期量都算成即时卖盘。

## 风险

- 薄池子平仓滑点大，账面盈利可能吃不到。
- 参数由管理密钥直接改，没有提前通知的义务。
- 子网注销会换用[统一的结算顺序](lending-settlement.md#子网注销)，普通质押者可分金额也会变化。

```bash
btcli query lending-market --netuid 1
btcli query quote-open-short --help
btcli query quote-open-buy-long --help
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
