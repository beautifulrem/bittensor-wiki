# 做空与借贷

> **状态**：主网 2026-12-15 开放做空，12-16 开放杠杆做多；抵押借 TAO 未开放（时间为 UTC）  
> **核对**：v602；主网参数读于区块 9,791,138（2026-12-24）  
> **相关**：[做空与杠杆做多上线](../events/2026-12-shorting-launch.md)、[alpha 与兑换池](alpha-pool.md)

子网 alpha 从 2026 年 12 月起可以在链上做空和加杠杆做多。出借方是协议和兑换池，没有对手盘，也没有因价格变动触发的强制平仓。这个设计很少见，先看清楚损失从哪里来。

## 做空：开仓时发生什么

1. 协议按池内比例从兑换池取出 `q` 个 alpha 和 `L` 个 TAO，`L` 由链单独保管。
2. `q` 个 alpha 立刻在兑换池卖掉，得到 `P` 个 TAO。
3. 开仓者再交 `C` 个 TAO 作为保证金。
4. `P + C` 一起锁住，要求 `C + P ≥ 4 × max(P, q × max(现价, 短期慢价))`。

平仓时，用锁住的 TAO 从池子里买回 `q` 个 alpha，连同 `L` 一起放回池子（不铸不销），剩下的归开仓者。管理权限可以把新仓位改成铸造、销毁模式。

## 做空：数字例子

池中 50,000 TAO，alpha 现价 0.1，做空 5,000 alpha：

| | TAO |
|---|---:|
| 卖出所得 P | 约 495 |
| 最低保证金 C | 约 1,505 |
| 价格跌 20% 后平仓 | 赚约 97.7 |
| 价格涨 30% 后平仓 | 亏约 151.1 |

以上盈亏已扣 7 天利息 1.69 TAO，未计兑换费。价格涨到约 3.9 倍时，锁住的 TAO 不够买回，仓位不能正常平仓，亏损最多是 `C`。

## 做空：当前参数

| 参数 | 上线时 | 2026-12-24 链上值 |
|---|---:|---:|
| 单个子网可做空比例 | 1% | 20% |
| 最长持仓 | 7 天 | 2,628,000 块，约 1 年 |
| 最小名义额 | 10 TAO | 0.25 TAO |
| 担保倍数 | 4 | 4 |
| 基础年利率 | max(18%, 2 × 根比例)，上限 200% | 实测质押收益（无下限），按使用率抬升，上限 200% |

利息在每 1,800 块的窗口里随机挑一块扣，扣掉的 TAO 销毁。上线时（运行时 506）的质押收益按 2 × 根比例估算，以 18% 为下限；v508 起改用实测收益、取消下限，并加入使用率。上限从 1% 提到 20% 用了六天，逐次改动见 [事件页](../events/2026-12-shorting-launch.md)。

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

最多亏掉锁住的全部 alpha。如果锁住的 alpha 全卖掉也不够还 `L`，平仓会被拒绝，仓位留到违约或到期时由链上结算。官方例子：池中 50,000 TAO、50 万 alpha，借 100 TAO 买到 998 alpha，价格涨 20% 后平仓多得 166.5 alpha，价格不变则不赚，利息另扣。

两种做多共用一组参数：

| 参数 | 上线时 | 2026-12-24 链上值 |
|---|---:|---:|
| 单个子网可借出的池中 TAO 比例 | 1% | 10% |
| 最长持仓 | 7 天 | 2,628,000 块，约 1 年 |
| 抛售担保系数（dump cover） | 100% | 75% |
| 基础年利率 / 上限 | 18% / 200% | 18% / 18% |

担保系数按“持有人把全部场外 alpha 砸向池子，池子仍不亏”来算需要锁多少 alpha，100% 才足额。现在是 75%，池子承担了一部分风险。利率上限等于基础利率，所以做多固定按年利率 18% 计息。

v601 起，被 [信念锁](conviction.md) 锁住的 alpha 也能当杠杆做多的抵押品。

<figure class="diagram tracks">
  <strong>两种杠杆仓位的兑换方向</strong>
  <div><i data-art="alpha" aria-hidden="true"></i><b>做空开仓</b><span>卖出 alpha</span><span>锁定 TAO</span></div>
  <div><i data-art="tau" aria-hidden="true"></i><b>杠杆做多</b><span>买入 alpha</span><span>锁定 alpha</span></div>
  <figcaption>平仓时方向相反。杠杆做多借出的 TAO 当场买入 alpha，不能直接提走。</figcaption>
</figure>

## 仓位数量

每个 coldkey 在一个子网上，每种产品最多一个仓位。全部子网合计的上限在上线时是 32 个，v601 改为可调参数，默认并且最多 256 个。

区块 9,791,138 之后不久读到的未平仓位：空头 106 个，杠杆多头 27 个，抵押借款 0 个。

## 对子网主意味着什么

- 价格下跌现在有人能直接获利。子网公开的事故、停机和争议都有了交易价值。
- 做空把 alpha 卖进池子，会拉低平滑价格，也就影响 [子网份额](subnet-share.md)。杠杆做多方向相反，并且会让池子变薄。
- 空头到期或违约时链要从池子买回 alpha，杠杆多头则卖出抵押的 alpha，薄池子的价格会跳动。

## 风险

- 薄池子平仓滑点大，账面盈利可能吃不到。
- 参数由管理密钥直接改，没有提前通知的义务。
- 子网注销时仓位按专门规则结算，动手前读规格书对应章节。

```bash
btcli query lending-market --netuid 1
btcli query quote-open-short --help
btcli query quote-open-buy-long --help
```

## 来源

- 官方：[借贷规格 v2.3](https://github.com/RaoFoundation/subtensor/blob/v602/docs/lending/SPEC-v2.3.md)，[做多规格](https://github.com/RaoFoundation/subtensor/blob/v602/docs/lending/SPEC-longs.md)，[V503](https://www.bittensor.com/releases/v503-upgrade)、[V508](https://www.bittensor.com/releases/v508-upgrade)、[V601](https://www.bittensor.com/releases/v601-upgrade) 发布页
- 链上：`Lending` 模块的 `IsShortingEnabled`、`IsLongingEnabled`、`IsBuyLongingEnabled`、`ShortParamsStore`、`LongParamsStore`、`LendingParamsStore`、`MaxPositionsPerHolderStore`
