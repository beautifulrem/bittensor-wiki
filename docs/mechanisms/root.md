# 根网与篮子

> **状态**：现行（Root Reborn，v441 起，2026-08-03）  
> **核对**：v602 与官方文档，2026-12-24  
> **相关**：[子网内部拆分](emission-split.md)、[根网投票时代](../history/root-voting.md)、[质押与兑换池](staking.md)

根网是 netuid 0，没有矿工。把 TAO 存在根网验证者名下，本金以 TAO 计价，收益来自各子网分出的 alpha。这些 alpha 不会立刻卖掉，而是留在该验证者的**篮子**里，质押者按份额持有。

| 项目 | 数值 |
|---|---|
| 席位 | 64，满员时挤掉质押最低且过了免疫期的 |
| 进场 | 付根网注册费，价格随需求浮动，约 72 分钟减半 |
| 份额单位 | beta（β），数量随收益增加、随领取减少 |
| 质押权重折算 | 1 根网 TAO 计 0.18 TAO（主网 `TaoWeight`） |
| 单一持仓上限 | 篮子净值的约 12%（链上值；v461 上线时为 1/16） |
| 日换手上限 | 10% |
| 单一持仓占池上限 | 池中 alpha 的 10% |
| 单笔滑点上限 | 5%（链上 500 bps） |

## 收益怎么来

每个子网在付给自己的验证者之前，先把根网基线那一份切出来，公式见 [子网内部拆分](emission-split.md#根网先拿走一块)。子网越老、alpha 发得越多，根网比例越低。所以根网的 alpha 收入主要来自年轻子网，而年轻子网的 alpha 风险也更高。

篮子的净值按“现在全部卖掉能拿到多少”计算，已经扣掉滑点。薄池子不能把账面价值撑高。

## 领取

`btcli root claim` 把应得份额按比例卖成 TAO，再存回根网。v602 新增 `redeem_basket`，可以直接换成自由余额。

- 没有截止日期，不领会一直累积。
- 单个验证者低于 0.0005 TAO 的应得额会跳过，继续累积。
- 手续费随篮子里 alpha 的种类增加，128 种约 0.057 TAO。小额持有者领取前先跑 `--dry-run`，费用可能比收益高。
- 撤回本金不会自动领取收益。
- 不能只领一部分。

若子网注销，篮子里那一份换成 TAO，仍归原来的份额持有人。

<figure class="diagram tracks">
  <strong>v602 的两条收益领取路径</strong>
  <div><i data-art="pool" aria-hidden="true"></i><b>常规领取</b><span>按份额卖出</span><span>再存入根网</span></div>
  <div><i data-art="tau" aria-hidden="true"></i><b>直接赎回</b><span>按份额卖出</span><span>进入自由余额</span></div>
  <figcaption>两条路径都换回 TAO。撤回原有本金不会自动触发其中任何一条。</figcaption>
</figure>

## 验证者怎么管篮子

v461 起，改变成分的唯一办法是交易：`swap_basket` 卖出一种、买入另一种。每笔都受价格带、换手、流动性和集中度约束。主网 2026-09-21（v468）开放交易。

不同验证者的篮子差别会越来越大。选根网验证者等于选基金经理，抽成之外还应看持仓和历史净值：`btcli root list <hotkey>`。

## 2026 年 8 月前后的差别

| | 之前 | 现在 |
|---|---|---|
| alpha 分红 | 到账即卖成 TAO，或由质押者选择保留 | 留在验证者的篮子里 |
| 对子网的影响 | 每块都有卖压 | 只有领取或调仓时才卖 |
| 质押者的风险 | 拿到的是 TAO | 未领取部分随 alpha 价格波动 |
| 进场条件 | 质押量排进前 64 | 付注册费，之后按质押淘汰 |

官方说改动的理由是停止对价格不敏感的机械卖出。代价由根网质押者承担：未领取的收益从 TAO 变成了一篮子小币。

## 与存入单个子网相比

| | 根网 | 子网 alpha |
|---|---|---|
| 本金计价 | TAO | alpha，随池价变 |
| 进出滑点 | 无 | 有 |
| 收益币种 | 多种 alpha 的份额 | 该子网 alpha |
| 子网注销的影响 | 只影响篮子中的一项 | 整个仓位按注销规则清算 |

2026 年 5 月有 49.6% 的 TAO 在根网，约 21% 在子网池里。[^falconx]

## 沿革

| 日期 | 版本 | 变化 |
|---|---|---|
| 2025-02-13 | v2.0.0 | 根网不再投票决定排放，改领 alpha 分红 |
| 2026-08-03 | v441 | 篮子取代逐块卖出；改为付费注册 |
| 2026-08-27 | v450 | 短暂开放按权重配置篮子，单项上限 1/16 |
| 2026-09-17 | v461（随 v464 上主网） | 删除权重，改为交易 |
| 2026-09-21 | v468 | 主网开放篮子交易 |
| 2026-12-22 | v602 | 可直接赎回成自由 TAO |

## 来源

- 官方：[Root Reborn](https://www.bittensor.com/docs/guides/root-reborn)，[Beta tokens](https://www.bittensor.com/docs/concepts/beta-tokens)，[V441](https://www.bittensor.com/releases/v441-upgrade)、[V461](https://www.bittensor.com/releases/v461-upgrade)、[V602](https://www.bittensor.com/releases/v602-upgrade) 发布页
- 链上：`BasketConcentrationCap` = 7,865/65,535，2026-12-24

[^falconx]: 三方：[FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)，2026-05-13。
