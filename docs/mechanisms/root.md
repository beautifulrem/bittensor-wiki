# 根网与篮子

> **状态**：现行（Root Reborn，v441 起，2026-08-03）<br>
> **核对**：v603，主网区块 9,829,430（2026-12-29）<br>
> **相关**：[子网内部拆分](emission-split.md)、[根网投票时代](../history/root-voting.md)、[质押与兑换池](staking.md)

**根网**（`netuid 0`）不设矿工席位：质押者将 TAO 挂在根网验证者名下时，本金保持以 TAO 计价并按面值进出，收益则来自各非根子网每轮划拨的根网基线 alpha。自 2026 年 8 月 `v441`（Root Reborn）起，这些子网 alpha 不再逐轮自动卖成 TAO，而是直接存入对应根网验证者的多资产**篮子**，由质押者按所持 `β` 份额认领或赎回。

根网质押把本金与收益分开记账：存入的 100 TAO 本金不进入任何兑换池，可按面值撤回；它在各子网计票时按 0.18 倍（`TaoWeight`）折算质押权重，分红则铸成代表一篮子子网 alpha 的份额（`β`）。未赎回期间，份额价值随篮中各子网 alpha 涨跌；赎回时，链按份额比例卖出对应的一小部分 alpha 结算为 TAO。

| 项目 | 数值 |
|---|---|
| 席位 | 64，满员时要与免疫期已过的最低质押比较，见[根网席位](uid-registration.md#根网席位) |
| 进场 | 付根网注册费，价格随需求浮动，约 72 分钟减半 |
| 份额单位 | beta（β），数量随收益增加、随领取减少 |
| 质押权重折算 | 1 根网 TAO 计 0.18 TAO（主网 `TaoWeight`） |
| 调仓买入项的集中度上限 | 100%（`65,535/65,535`，2026-12-27 区块 9,814,877 由约 12% 放宽），分母采用保守估值 |
| 日换手上限 | 10% |
| 单一持仓占池上限 | 池中 alpha 的 10% |
| 单笔滑点上限 | 5%（链上 500 bps） |

## 收益来源与净值估算

每个子网在向本地验证者结算分红前，先按根网权重占比划出根网基线份额，公式见 [子网内部拆分](emission-split.md#验证者槽位中的根网基线扣减)。其他条件相同时，子网的 alpha 发行总量越大，根网比例越低。这里的[发行总量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L34-L38)包括池内、池外和协议暂存的 alpha。根网实得还受验证者槽位和分红开关限制。

篮子的净值按“现在全部卖掉能拿到多少”计算，已经扣掉滑点。浅池不能把账面价值撑高。

<figure class="illustration">
  <strong>根网本金隔离与多资产篮子结构</strong>
  <span class="plate"><img src="/images/root-basket-architecture.webp" alt="左侧根网质押者的 TAO 本金留在面值本金池并按 0.18 倍 TaoWeight 折算跨子网投票权重；中间各非根子网每轮将基线 alpha 划入验证者多资产篮子；右侧铸造篮子份额 β，提供 root claim 变现复投根网与 redeem_basket 直接赎回到自由 TAO 余额两条出口。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>根网 TAO 本金不进入任何兑换池；满足全网慢线价格总和门控时，各非根子网划出的基线 alpha 汇入验证者多资产篮子并铸为 <code>β</code> 份额（未达门控则直接回收）。</figcaption>
</figure>

### 两种得到 β 的方式

取得 β 份额有两条入口：普通根网质押把本金按 TAO 记账，分红以新增 β 入账（每名验证者各自维护独立篮子，持有甲篮子的 1 β 与乙篮子的 1 β 净值未必相等）；直接买入篮子份额（v441 引入 `stake_into_basket`）则把投入的 TAO 当场换成 β，连同本金一并随篮子净值浮动。空篮子先持有 TAO；v464 按已有持仓的可变现价值分配入金，v468 又把零估值项由整笔失败改为跳过。[^buy]

### 分红入篮与新增 β 份额定价

篮子自身留存的根网 TAO 同样参与分红结算。设某验证者名下有普通质押 `80 TAO`、篮子自持 `20 TAO`，入账前篮子净值为 `98 TAO`、已发行 `100 β`，本轮新增分红使篮子总净值增加 `10 TAO`：

1. 普通质押者占 80%，分得价值 8 TAO。其余 2 TAO 归已有篮子份额，先加进定价基数。
2. 定价时的净值为 `98 + 2 = 100`。给普通质押者新发 `8 × 100 / 100 = 8 β`。
3. 其中持有 20 TAO 普通质押的账户，分得 `8 × 20 / 80 = 2 β`。结算后总净值 108 TAO，共 108 β。[^mint]

若直接买入，净值以外还有一道逐项检查。假设原净值 120 TAO，原份额 100 β，新投入使净值增加 12 TAO。单看净值可以增发 10 β。但若增长最慢的一项只从 200 枚增加到 216 枚，增长 8%，本次最多发 8 β。立即按比例赎回这项，最多取出 `216 × 8 / 108 = 16` 枚，正好是新买的量。[^cap]

## 领取

收益转换提供两条入口：`btcli root claim` 把所选验证者名下的全部应得份额按比例卖成 TAO 后复投回根网；v602（PR `#3507`）新增的 `redeem_basket` 则支持指定精确 β 数量（或全额）直接变现到自由 TAO 余额，不动摇根网本金与递延分红。两条路径均无截止日期，未领取份额持续累积；调用 `remove_stake` 撤回根网 TAO 本金仅停止后续新增分红，已铸出的 β 份额既不会自动卖成 TAO 也不会作废，后续仍可随时赎回。[^redeem]

常规领取按验证者逐个估值，主网 `RootClaimableThreshold[0]` 折合 0.0005 TAO，低于该门槛的篮子默认跳过。交易手续费随篮中持有的 alpha 币种数递增，官方指南估算 128 种持仓约需 0.057 TAO（预留与实扣可能存在差额）；小额持有人执行前应先用 `--dry-run` 核对费用是否高于预期到账额。若篮中某个子网被注销，对应持仓按注销清算换成根网现金项 TAO，仍归原份额持有人共有。

```bash
# 查看指定验证者篮子的各子网 alpha 持仓与净值
btcli root list <hotkey>
# 预览常规领取复投或直接赎回到自由余额的估值与手续费
btcli root claim --dry-run
btcli tx redeem-basket --hotkey <hotkey> --dry-run
```

### 部分赎回 `β` 份额的底层资产扣减比例

假设整个篮子共 100 β，甲持有 30 β，打算赎回 10 β。甲用掉了自身份额的三分之一，对应取出整个篮子底层资产的十分之一。直接买来的 β 与分红铸出的 β 合并记账。直接赎回不动原有的根网 TAO 本金，也不顺带领取单独记账的递延分红。

<figure class="diagram">
  <strong>个人赎回 1/3 持仓与提取全篮子 1/10 资产</strong>
  <b>赎回前，全篮子 100 β</b>
  <div class="slabs">
    <span class="said" style="flex-grow: 3; --n: 3"><i v-for="n in 3"></i>甲的 30 β</span>
    <span class="rest" style="flex-grow: 7; --n: 7"><i v-for="n in 7"></i>其他人的 70 β</span>
  </div>
  <div class="brace" style="--from: 0; --size: 30"><b>赎回 1/3</b></div>
  <div class="slabs">
    <span class="empty" style="flex-grow: 1; --n: 1"><i v-for="n in 1"></i>赎回</span>
    <span class="said" style="flex-grow: 2; --n: 2"><i v-for="n in 2"></i>还剩 20 β</span>
    <span class="rest" style="flex-grow: 7; --n: 7"><i v-for="n in 7"></i>其他人的 70 β</span>
  </div>
  <div class="brace under" style="--from: 0; --size: 100"><b>赎回 1/10</b></div>
  <figcaption>一格代表 10 β。个人扣减按甲的三格算，提取或变现篮中资产按全部十格算。</figcaption>
</figure>

| 篮子中的项目 | 整项估值 | 赎回 10 β 对应的权益 | 例中实际处理 |
|---|---:|---:|---|
| TAO | 20 | 2 | 取出 2 TAO |
| 某子网 alpha | 全卖估值 80 TAO | 8 | 只卖十分之一，若得到 8.4 TAO，给赎回者 8，余下 0.4 留在篮子 |

合计到账 10 TAO；篮子还剩 90 β，其中甲剩 20 β。小笔卖出滑点低于全仓一次性清算，变现额可能高于整项估值的等比切分。非最后一笔赎回按实际变现额与该项应得额取小；赎回全篮子最后一份时才把实际变现额全部付出（上例忽略费用及取整）。[^cash]

看预览（`BetaBasketRuntimeApi.get_basket_redeem_preview`）须区分 `gross_tao`（总估值）、`forfeited_tao_est`（过小而跳过的持仓估值）与 `redeemable_tao`（预计到账）。小额跳过项留在篮子内。若上例要求最低到账 10.1 TAO，实得 10 TAO 不足则整笔回滚；即便最低到账设为 0，直接赎回也不会在零到账时销毁 β。[^preview]

### 零到账结算的回滚与核销边界

单看篮子里的某一项持仓：假设整项只有 3 个 alpha 最小单位，本次赎回 10/100 的份额，按数量向下取整为 0。若该项按整仓估值分摊给赎回方的权益仍有 2 rao 且持仓仍可出售，代码会尝试取出 1 个最小单位；假设实际卖出得 5 rao，本次只付 2 rao，余下 3 rao 记入篮子的根网现金项。余额极小与池子无法变现走的是两条不同分支。[^zeroout]

放到整只篮子结算时（假设现金项也无可付金额，核销指持仓确实无法变现并满足终止条件）：

| 入口 | 零到账的原因 | 链上状态变更结果 |
|---|---|---|
| 直接赎回，最低到账为 1 rao | 任意原因 | 先触发最低到账检查，报 `BasketMinOutNotMet`，回滚 |
| 直接赎回，最低到账为 0 | 包括只发生核销 | 报 `AmountTooLow`，回滚，β 不减少 |
| 常规领取 | 只有被跳过的小额项，没有核销 | 返回零，撤销本次尝试的改动 |
| 常规领取 | 至少一项确实被核销 | 继续完成清理，不能从零到账推断持仓维持原值 |

复核时对照同一验证者的 β 总量、个人份额、根网现金项和 `BasketAlphaWrittenOff` 事件。若只看钱包自由余额，连一笔正常存回根网的领取也会看成零。

[^zeroout]: 源码：[v602 小额进位、核销与可付上限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L901-L999)、[最低到账、零支付及现金项](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L1002-L1046)。

## 验证者篮子调仓约束

主网在 v468 开放篮子调仓。验证者通过 `swap_basket` 卖出一项、买入另一项，不再填一张目标权重表等链代为调仓。检验单笔调仓须同时核对四项约束。

| 约束项目 | 校验口径与恢复机制 |
|---|---|
| 价格带 | 本次主网设置取现价、快线、慢线。买入用最低者加 5%，卖出用最高者减 5% |
| 换手 | 整个篮子的可用交易预算，按 7,200 块恢复，不能把它理解为每天零点清空 |
| 集中度 | 买入项的可变现价值相对交易后保守净值。计算该净值时，逐项取可变现价值和慢线估值的较低者 |
| 流动性 | 既检查目标池内所占份额，又检查一段时间内累计买入的量。卖掉仓位不会马上清空累计用量 |

若现价 0.11、快线 0.105、慢线 0.10，买入上限为 `0.10 × 1.05 = 0.105`。现价已经超出价格带，缩小买单也过不了。若价格参考设成只看现价，上限才是 0.1155。持仓自然涨过集中度上限不会触发自动卖出。[^guard]

卖出操作另受来源子网的单独额度约束。假设各篮子在某子网合计持有 1,000 枚计入额度的 alpha，其中某篮子有 200。持仓不变期间，池侧新增 10 TAO，篮子约增加 `10 × 200 / 1,000 = 2 TAO` 卖出额度。若没有旧余额，预计能卖出 3 TAO 的调仓会失败。质押者领取不受这项额度拦截，但领取时实际卖出的 TAO 也会消耗额度，最低扣到零。[^sell]

同一笔分红放进不同篮子，以后卖出的结果可能不同。`btcli root list <hotkey>` 可查看该验证者的篮子。

## 2026 年 8 月前后的差别

| | 之前 | 现在 |
|---|---|---|
| alpha 分红 | 早期每块卖出，后期领取时可按设置保留 alpha | 留在验证者的篮子里 |
| 对子网的影响 | 卖出时点随版本与领取设置变化 | 分红先进入篮子，领取或调仓时再卖 |
| 质押者的风险 | 保留 alpha 时仍有价格风险 | 未领取部分随 alpha 价格波动 |
| 进场条件 | 满员时要严格超过候选质押 | 付注册费，v602 满员时另有质押比较 |

旧的 `claim_root` 仍能接收子网列表。v602 忽略这项参数，不能再靠它挑某个子网单独领取。若只想处理一名验证者，要选按 hotkey 领取的入口。[^old]

## 与存入单个子网相比

| | 根网 | 子网 alpha |
|---|---|---|
| 本金计价 | TAO | alpha，随池价变 |
| 进出滑点 | 无 | 有 |
| 收益币种 | 多种 alpha 的份额 | 该子网 alpha |
| 子网注销的影响 | 只影响篮子中的一项 | 整个仓位按注销规则清算 |

2026 年 5 月有 49.6% 的 TAO 在根网，约 21% 在子网池里。[^falconx]

### 根网质押与单子网质押的敞口对比

用一个 90 天简化算例对比两类风险敞口（进出均忽略小额滑点）：路径 A 将 100 TAO 存入根网，90 天累计分到按期初价格折合 3 TAO 的一篮子子网 alpha；路径 B 将 100 TAO 全部换入某单一子网的 1,000 枚 alpha（入场价 0.10 TAO），因本地 alpha 不受 0.18 折算限制，90 天分红累计 80 枚该网 alpha（合计持有 1,080 枚）。期末价格变动后的总可提现 TAO 对比如下：

| 期末价格情景 | 路径 A：根网普通质押（100 TAO 本金 + 篮子分红） | 路径 B：单子网 alpha 质押（1,080 枚 alpha） | 敞口差异 |
|---|---:|---:|---|
| 有关 alpha 价格均持平 | `100 + 3 = 103.0` TAO | `1,080 × 0.10 = 108.0` TAO | 平稳期本地质押获无折扣分红 |
| 目标子网涨 50%（篮子整体涨 20%） | `100 + 3 × 1.2 = 103.6` TAO | `1,080 × 0.15 = 162.0` TAO | 根网仅分红部分随篮子上涨，本金不变 |
| 目标子网跌 50%（篮子整体跌 20%） | `100 + 3 × 0.8 = 102.4` TAO | `1,080 × 0.05 = 54.0` TAO | 根网 100 TAO 本金不受 alpha 下跌拖累（若走 `stake_into_basket` 直接买 β，则本金同为篮子敞口） |

## 沿革

| 日期 | 版本 | 变化 |
|---|---|---|
| 2025-02-13 | v2.0.0 | 根网不再投票决定排放，改领 alpha 分红 |
| 2025-11-04 | v3.2.10-334 | 领取时可选择卖成 TAO 或保留 alpha，见 [当时的两条分支](https://github.com/RaoFoundation/subtensor/blob/v3.2.10-334/pallets/subtensor/src/staking/claim_root.rs#L162-L202) |
| 2026-08-03 | v441 | 篮子取代按子网选择的旧领取方式；改为付费注册 |
| 2026-08-27 | v450 | 短暂开放按权重配置篮子，单项上限 1/16 |
| 2026-09-17 | v461（随 v464 上主网） | 删除权重，改为交易 |
| 2026-09-21 | v468 | 主网开放篮子交易 |
| 2026-12-22 | v602 | 可直接赎回成自由 TAO |

## 来源

- 官方：[Root Reborn](https://www.bittensor.com/docs/guides/root-reborn)，[Beta tokens](https://www.bittensor.com/docs/concepts/beta-tokens)，[V441](https://www.bittensor.com/releases/v441-upgrade)、[V461](https://www.bittensor.com/releases/v461-upgrade)、[V602](https://www.bittensor.com/releases/v602-upgrade) 发布页
- 链上：区块 9,805,628、9,814,877 与 9,829,430 的 `BasketConcentrationCap`、`BasketTradeRefillBlocks`、`BasketTradePriceReferenceMode`、`BasketTradeMaxSlippageBps`、`RootClaimableThreshold[0]`。

[^falconx]: 三方：[FalconX](https://www.falconx.io/newsroom/state-of-bittensor-subnet-adoption-trends-network-mechanics-and-covenants-departure)，2026-05-13。
[^buy]: 源码：[v441 直接买入](https://github.com/RaoFoundation/subtensor/blob/v441/pallets/subtensor/src/staking/claim_root.rs#L341-L361)、[v450 目标权重](https://github.com/RaoFoundation/subtensor/blob/v450/pallets/subtensor/src/macros/dispatches.rs#L80-L101)、[v464 按持仓分配](https://github.com/RaoFoundation/subtensor/blob/v464/pallets/subtensor/src/staking/claim_root.rs#L188-L217)、[v468 跳过零估值](https://github.com/RaoFoundation/subtensor/blob/v468/pallets/subtensor/src/staking/claim_root.rs#L245-L258)。
[^mint]: 源码：[v602 分红归属与定价](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L213-L249)、[总份额与每单位质押的分红](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L271-L287)。
[^cap]: 源码：[v602 净值定价](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L173-L199)、[逐项上限与入账记录](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L545-L621)。
[^redeem]: 官方：[直接赎回](https://www.bittensor.com/docs/tx/redeem-basket)。源码：[常规领取](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L815-L847)、[指定份额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L1863-L1902)。
[^cash]: 源码：[v602 份额估值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_views.rs#L103-L117)、[按比例取出](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L891-L916)、[差额回存](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L984-L1035)。
[^preview]: 源码：[v602 小额项处理](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L891-L899)、[最低到账与回滚](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L1002-L1016)、[预览字段](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/claim_root.rs#L1908-L1922)。
[^guard]: 源码：[v602 默认价格基准](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L3939-L3950)、[买卖方向和拒绝条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_trade.rs#L835-L880)、[v602 分子与分母](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_trade.rs#L644-L662)、[保守估值](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_trade.rs#L725-L738)、[换手预算及两类流动性检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_trade.rs#L898-L983)、[上限生效条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_trade.rs#L997-L1028)。
[^sell]: 源码：[v602 额度来源和领取例外](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_sell_cap.rs#L1-L42)、[累计增量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_sell_cap.rs#L115-L134)、[分摊](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_sell_cap.rs#L72-L95)、[扣减与拒绝](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/basket_sell_cap.rs#L249-L279)。
[^old]: 源码：[v440 领取方式](https://github.com/RaoFoundation/subtensor/blob/v440/pallets/subtensor/src/staking/claim_root.rs#L170-L185)、[v441 份额计算](https://github.com/RaoFoundation/subtensor/blob/v441/pallets/subtensor/src/staking/claim_root.rs#L479-L495)。官方：[v602 兼容说明](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/root-reborn.mdx#L394-L406)。
