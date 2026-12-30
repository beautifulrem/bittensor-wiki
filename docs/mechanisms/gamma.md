<script setup lang="ts">
import Plot from "../.vitepress/theme/Plot.vue";
</script>

# Gamma 服务积分

> **状态**：现行（v488 于 2026-11-05 上主网，11-09 打开全网开关）  
> **核对**：v602，主网区块 9,805,628（2026-12-26）<br>
> **相关**：[子网内部拆分](emission-split.md)、[补贴与真实需求](../analysis/subsidy-vs-demand.md)

**Gamma** 是各子网用于结算链下 API 或算力服务费的美元锚定消费积分：买方销毁折合 1 美元的本子网 alpha 即可铸出 1 个该网 Gamma；向已登记服务商发起免手续费扣款时，链上直接核销积分并累加 `GammaSpent` 消费统计，不会向服务商账户铸造或转入新的链上代币。

铸造折算基准同时受[兑换池](alpha-pool.md)现价、单向限速慢价与 TAO/USD 预言机报价三重约束；链上 `GammaSpent` 仅记录积分核销数量，核实服务商实际商业营收仍须查验链下订单与收款流水。

## 各方收支与链上记账

| 角色 | 付出 | 链上记账结果 |
|---|---|---|
| 买家 | TAO 或本网 alpha | 取得对应美元面值的 Gamma 服务额度 |
| 服务商 | 交付 API 或算力服务 | 链上仅累加消费统计，不铸造或转入新代币 |
| alpha 持有人 | 无直接支出 | 本网 alpha 流通盘因铸造销毁而缩减 |

铸造阶段销毁本网 alpha，消费阶段扣减账户 Gamma 存款；服务商在链下是否另获分成取决于各子网自身的结算规则，仅凭链上 `GammaSpent` 总额无法反推服务商实收的法币或代币净额。

<figure class="illustration">
  <strong>Gamma 服务积分的双重限速铸造与免手续费核销</strong>
  <span class="plate"><img src="/images/gamma-mint-spend.webp" alt="从左至右分三步：1. 取 SubnetGammaPrice 慢价与兑换池现价中的较小值，乘上 300 块有效期内的 TAO/USD 预言机采纳价，不可逆销毁本网 alpha 按 1 美元面值铸造 Gamma；2. 存入 coldkey 自由余额或配置每日消费限额（按 7,200 块线性恢复）的专用付款 hotkey 存款；3. 调用免链上交易费的 spend_gamma 向已登记服务商核销积分并累加 GammaSpent。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>铸造端通过慢价封顶与预言机上调限速抑制瞬时拉价套铸，消费端由专用付款 <code>hotkey</code> 免交易费直接核销存款且不向服务商增发新代币。</figcaption>
</figure>

## 铸造

```text
计价 TAO（rao） = floor( 烧掉的 alpha × min(SubnetGammaPrice, 买入前现价) )
铸造的 Gamma    = floor( 计价 TAO × 采纳的 TAO/USD 报价 / 10^9 )
```

链内把 `alpha`、`TAO`、`Gamma` 和 `TAO/USD` 报价统一存成 `10⁹` 精度的 64 位整数（例如 `1 Gamma = 10⁹` 最小单位，单笔门槛 `MIN_GAMMA_AMOUNT = 10⁸` 即 `0.1 Gamma`），而 `SubnetGammaPrice` 与兑换池现价采用 `U64F64` 定点数。用 TAO 铸造时，链先读取买入**之前**的 `min(SubnetGammaPrice, spot)` 作为计价基准（`gamma_mark`），再进池买入并销毁实际拿到的 alpha（计入 `burn_subnet_alpha`，同时把实付 TAO 记入该子网的资金流账本 `flow_gamma`）。买入未用完的 TAO 退回。若直接用已有质押铸造，就按同一计价基准烧掉质押的 alpha。[^mark]

假设花 1 TAO 买入并销毁 9 枚 alpha。买入前现价 0.10 TAO，`SubnetGammaPrice` 慢价 0.08 TAO，协议采纳价为每 TAO 200 美元。

| 数量 | 本次结果 |
|---|---|
| 实付 | 1 TAO |
| 计价 | `9 × 0.08 = 0.72` TAO |
| 铸造 | `0.72 × 200 = 144` Gamma |

<figure class="diagram">
  <strong>慢价封顶（0.08 TAO）时销毁 9 枚 alpha 铸出的 Gamma</strong>
  <Plot :to="0.16" :step="0.005" :start="0.1" :top="288"
    :solids="[{ f: (spot) => 1800 * spot, tone: 'rest' }, { f: (spot) => 1800 * Math.min(spot, 0.08), tone: 'paid' }]"
    :x="[[0, '现价 0'], [0.04, '0.04'], [0.08, '慢价 0.08'], [0.12, '0.12'], [0.16, '0.16 TAO']]"
    :y="[[72, '72'], [144, '144'], [288, '288']]"
    :say="(spot) => `现价 ${spot.toFixed(3)}，按现价折合 ${Math.round(1800 * spot)} 美元，实铸 ${Math.round(1800 * Math.min(spot, 0.08))} Gamma`"
  />
  <figcaption>灰色曲线对应 9 枚 alpha 按现价折算的美元额，蓝色曲线对应实际铸出的 Gamma（慢价固定 0.08 TAO，预言机采纳价 200 美元 / TAO）。</figcaption>
</figure>

若要求最少拿到 150 Gamma，这笔铸造失败。预算换成了多少 alpha、销毁的 alpha 按什么价格折算，都会影响结果。

### 单向快跌慢涨对闪电铸造的限制

固定销毁 100 枚 alpha、采纳价 1 TAO = 200 USD、上一块 `SubnetGammaPrice = 0.08 TAO`，只改变铸造前兑换池的现价，对比不对称限速的效果：

| 场景 | 买入前现价 | 本块 `SubnetGammaPrice` | 铸造采用的 `min` 计价 | 铸出的 Gamma | 机制效果 |
|---|---:|---:|---:|---:|---|
| 温和溢价 | 0.10 | 涨 `0.02 × ln(2)/600 ≈ 0.000023`，约 0.08002 | 0.08002 | 约 1,600.4 | 按慢价保守估值 |
| 现价闪崩 | 0.05 | 立即跟跌到 0.05 | 0.05 | 1,000 | 防止跌价后仍按高旧价超发积分 |
| 瞬间拉高 5 倍 | 0.40 | 单块涨幅上限截断在自身 1 倍以内，仅涨到约 0.08009 | 0.08009 | 约 1,601.8 | 现价推高 5 倍，当块多铸积分不足 0.1% |

若缺少“现价与慢价取小”和“慢价单块涨幅封顶”两重约束，攻击者可在浅池里瞬间推高现价 5 倍，拿廉价囤积的 alpha 铸出 5 倍美元面值的服务额度，随即集中抛售撤走池中 TAO。两道单向快跌慢涨规则堵住了这类闪电铸造套利。

### 两道价格限制

alpha 对 TAO 的 Gamma 慢价在现价跌到它以下时立即跟跌。上涨时，每块增加 `min(现价 − 慢价, 慢价) × ln(2) / 600`。若现价稳定且不超过慢价两倍，约 600 块后补上一半差距。若现价从 1 跳到 10 并保持，慢价从 1 起步，600 块后只有约 2。[^slow]

TAO 对美元汇率预言机由管理权限指定。下调立即跟随，上调时按 `mul_ceil(accepted × 66,000 / 10^9)` 向上取整算每块最大步长（约每块 `0.0066%`）。例如原价 200 美元，新报价 220，每块最多涨 `200 × 0.0066% = 0.0132` 美元。若一直不更新，第 300 块的采纳价为 203.96 美元，仍可用。第 301 块起超出 `TAO_USD_PRICE_MAX_AGE = 300` 有效期，报 `TaoUsdPriceUnavailable`。[^feed]

区块 9,805,628 的 `TaoUsdPrice` 记录了 18 块前的采纳价 171.053531433 美元和报价 171.118549317 美元。18 个步长足以追上这笔报价，所以当块铸造使用后一个价格。读 `accepted` 字段时还要看 `fed_at`。可用 [`btcli query tao-usd-price`](https://www.bittensor.com/docs/query/tao-usd-price) 复查。

<details>
<summary>算例：预言机与池现价双双下调时的即时跟随铸造核算</summary>

设预言机在上一块采纳价 `200` 美元时喂入新报价 `180` 美元；10 个区块后买家销毁 `10` 枚 alpha，此时买入前兑换池现价为 `0.09 TAO`、`SubnetGammaPrice` 为 `0.12 TAO`。由于两道价格限速均采用“下跌即时跟随、上涨限速追赶”，预言机下调至 `180` 美元时当块采纳价立即降为 `180` 美元，同时 `min(0.12, 0.09) = 0.09 TAO`；销毁 `10` 枚 alpha 按 `10 × 0.09 = 0.9 TAO` 计价，乘以 `180` 美元共铸出 `162 Gamma`。

</details>

### 铸造前置条件与喂价过期

单笔最少铸造 `0.1 Gamma`，且须同时满足全局 `GammaEnabled` 开启、目标子网 Gamma 开启、子网代币已启用以及 TAO/USD 预言机喂价未超 300 块有效期四项前置条件；2026 年 11 月主网曾出现全局开关已开而预言机喂价过期的停铸窗口：[^gate]

| 主网区块 | 时间（UTC） | 观察 |
|---|---|---|
| 9,442,682 | 11-05 21:58 | 运行时从 v486 升到 v488 |
| 9,471,027 | 11-09 20:27 | `GammaEnabled` 从关变开 |
| 9,478,200 | 11-10 20:22 | 停更前最后一次喂价 |
| 9,478,500 → 9,478,501 | 11-10 21:22 | 报价年龄从 300 块变为 301 块，跨过有效期 |
| 9,483,618 | 11-11 14:26 | `fed_at` 再次更新，过期限制解除 |

上述区块高度的开关与喂价状态仅说明链上是否具备铸造条件，窗口期内单笔铸造请求是否成交仍须查验具体交易回执与事件。

## 存放、服务登记与花费

Gamma 采用“`coldkey` 余额 + `hotkey` 存款”两层存放结构。每笔存款归一个 `coldkey` 所有，并绑定一把专用 `hotkey` 签发付款请求（单个 `coldkey` 在同一子网最多开立 64 个存款）；自 v498 起，Gamma 也可直接存放在不挂 `hotkey` 的 `coldkey` 余额中，用于跨账户流转或按需划入存款，不能直接用于服务扣费。建议为每个存款单独生成专用付款 `hotkey`，避免与质押或出块用的 `hotkey` 混用。

存款支持配置每日花费上限，已耗额度按 7,200 块（约 24 小时）线性恢复，上限设为 0 即暂停支出。服务商（任意控制服务 hotkey 的 coldkey，或子网主指定的网关）须先在该子网调用 `register_gamma_service` 把服务 hotkey 登记入 `GammaServices`；付款 hotkey 调用 `spend_gamma` 向已登记服务扣费时免收链上交易费（`Pays::No`，付款 hotkey 无需持有 TAO），自 v602（PR #3498）起顶层直接调用 `close_gamma_deposit` 关闭空存款也免收手续费。

### 余额与可花额度

自 `v498` 起跨 `coldkey` 转移 Gamma 时，未指定目标 `hotkey` 则转入接收方自由余额，指定目标 `hotkey` 则直接划入接收方在同一子网的付款存款（EVM 侧同步提供 `0x0814` 预编译入口）；仅在向该子网已登记服务发起实际消费扣款时，链上才按子网、服务与付款 `hotkey` 累加 `GammaSpent`，普通账户间划转不计入消费额。[^spent]

假设存款内有 30 Gamma、每日限额 12 且当前额度已满：支用 9 Gamma 后存款余 21、可花额度仅余 3；经过 1,800 块后额度线性恢复 `12 × 1,800 / 7,200 = 3`（合计 6），此时支用 7 仍会失败，即便将日限额上调至 24，当块可用额度仍为 6，后续区块才按新速率恢复。常规单笔消费下限为 0.1 Gamma；存款余额不足 0.1 Gamma 时允许在可用额度内一次花清。[^cap]

### 消费与转出的最小余额阈值

设某笔已登记服务的付款存款当前余 `0.15 Gamma` 且日可用额度充足，对照 `v602` 常规单笔 `0.1 Gamma` 下限检验三种操作分支：[^dust]

| 动作 | 金额检查 | 结果 |
|---|---|---|
| 向服务支付 0.12 | 付款达到 0.1，且没有超余额或额度 | 还剩 0.03，存款保留 |
| 从存款转出 0.12 | 要转出的够大，但剩下 0.03 小于 0.1 | 报 `AmountTooLow`，原有 0.15 不变 |
| 从存款转出全部 0.15 | 转出后为零，允许清空 | 移走余额并关闭原存款 |

第一行留下的 0.03 只要仍在日额度内，后续买服务时可以一次花清。消费把余额减到零后，所有者即可免费关闭空存款；若还剩 0.03 就直接请求关闭，链会返回 `GammaDepositNotEmpty`。核查存款状态时要分清“消费花空”“全额转空”与“关闭记录”三步。[^dust]

[^dust]: 源码：[v602 最小金额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L348)、[消费、移动与转空](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L604-L702)、[关闭空存款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L544-L559)。

## 跨子网排放购买 Gamma

2026-11-20 起（代码自 v490，白名单当天打开），子网主可以在拆分向量里划出至多 10% 给另一个子网，链会用这部分去买对方的 Gamma，存进子网主的存款。最多 16 个目标，目标子网要在根权限的白名单里。

区块 `9,805,628` 快照中，全网共有 43 个非根子网开启 Gamma，其中 18 个列入跨网排放购买白名单；从付款来源统计，共有 11 个子网配置了 28 条跨网 Gamma 分配项（去重后指向 12 个目标子网）。拆分配置仅代表预算拨付比例，实际铸造到账与服务核销须分别查验 `GammaEmissionMinted` 与 `GammaSpent` 事件。[^targets]

结算时先按限价卖出来源子网的 alpha，再用所得 TAO 买入并销毁目标子网的 alpha。若后一步用不完这笔 TAO，该目标本次兑换回滚，未转出的源 alpha 留待以后处理。其他目标仍可独立结算。关闭目标的铸造开关也会使兑换等待，已有存款仍能消费。自 v603（PR #3566）起，来源子网这一步排放卖出统一借记来源网的 `FlowNet`，防止两网互买 Gamma 虚增[信用流量](credited-flow.md#v603-的三项修正)。[^split]

v494 自动新建的存款上限为 0；v495 起新存款默认不限额，已有存款沿用原设置。需在首笔到账前限制额度时，可预先创建存款并设好上限，到账后仍可调整。[^auto]

## 常用查询与操作命令

```bash
# 查询当前链上 TAO/USD 预言机采纳价与喂价区块
btcli query tao-usd-price --json
# 查询某子网累计已消费的 Gamma 统计
btcli query gamma-spent --netuid 64 --json
# 查看本地钱包的 Gamma 余额与各子网存款列表
btcli gamma list
```

## 不可逆限制

Gamma 一旦铸出即不可兑回 alpha 或 TAO；若所属子网被注销，该网名下全部未消费 Gamma 随即作废且无清算补偿。当 coldkey 名下仍有历史遗留的换钥公告待处理时（v500 起已[停止接受新公告](https://github.com/RaoFoundation/subtensor/blob/v500/pallets/subtensor/src/macros/dispatches.rs#L2455-L2482)），需由 coldkey 签名的转移与改限额操作受限，已配置的独立付款 hotkey 仍可照常消费存款。

## 来源

- 官方：[Gamma](https://www.bittensor.com/docs/guides/gamma)，[V487](https://www.bittensor.com/releases/v487-upgrade)、[V493](https://www.bittensor.com/releases/v493-upgrade)、[V498](https://www.bittensor.com/releases/v498-upgrade) 发布页
- 链上：按各升级节点高度读取 `System.LastRuntimeUpgrade`、`GammaEnabled` 和 `TaoUsdPrice`，2026-12-26 复查。

[^mark]: 源码：[v602 价格和退款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L194-L233)、[两种铸造及最低输出](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L397-L463)。官方：[报价字段](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/gamma.mdx#L91-L96)。
[^slow]: 源码：[v602 慢价格递推](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L160-L180)、[半衰期](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L294-L296)。官方：[更新频率](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/gamma.mdx#L81-L89)。
[^feed]: 源码：[v602 时效与上升步长](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L353-L357)、[采纳价格和过期检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/tao_usd_price.rs#L9-L51)。
[^gate]: 源码：[v602 铸造条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L22-L29)、[v490 有效期](https://github.com/RaoFoundation/subtensor/blob/v490/pallets/subtensor/src/lib.rs#L288)、[过期检查](https://github.com/RaoFoundation/subtensor/blob/v490/pallets/subtensor/src/subnets/tao_usd_price.rs#L22-L26)。
[^spent]: 源码：[v498 转移](https://github.com/RaoFoundation/subtensor/blob/v498/pallets/subtensor/src/subnets/gamma.rs#L761-L800)、[v602 目标选择](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L763-L802)、[消费记账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L580-L599)。官方：[累计消费](https://www.bittensor.com/docs/query/gamma-spent)。
[^cap]: 源码：[v602 恢复和改限额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L129-L166)、[周期与下限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L343-L348)、[消费检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L610-L636)。
[^targets]: 链上：同块逐子网读 `SubnetGammaEnabled`、`SubtokenEnabled`、`SubnetGammaEmissionWhitelisted`、`SubnetGammaEmission`，见[排放拆分](emission-split.md)。
[^split]: 源码：[v602 分目标结算与剩余量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L329-L380)。官方：[开关作用范围](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/gamma.mdx#L98-L105)。
[^auto]: 源码：[v494 暂停](https://github.com/RaoFoundation/subtensor/blob/v494/pallets/subtensor/src/subnets/gamma.rs#L304-L311)、[v495 默认不限额](https://github.com/RaoFoundation/subtensor/blob/v495/pallets/subtensor/src/subnets/gamma.rs#L304-L309)、[v602 存量规则](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L246-L275)、[修改限额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L565-L576)。
