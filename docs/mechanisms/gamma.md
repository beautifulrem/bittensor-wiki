# Gamma 服务积分

> **状态**：现行（v488 于 2026-11-05 上主网，11-09 打开全网开关）  
> **核对**：v602，主网区块 9,805,628（2026-12-26）<br>
> **相关**：[子网内部拆分](emission-split.md)、[补贴与真实需求](../analysis/subsidy-vs-demand.md)

Gamma 是子网可以接受的付款积分，以美元计价。买家烧掉价值 1 美元的子网 alpha，得到 1 个该子网的 Gamma，然后凭它使用服务。Gamma 花掉就消失，服务商在链上收不到钱。

## 谁得到了什么

| 角色 | 付出 | 得到 |
|---|---|---|
| 买家 | TAO 或 alpha | 等值的服务额度 |
| 服务商 | 提供服务 | 链上没有收入 |
| alpha 持有人 | 无 | alpha 流通量减少 |

铸造时销毁 alpha，消费时扣除 Gamma。服务商若有其他报酬，要查子网自己的定价和结算规则。仅凭链上的消费量，无法推出服务商收到多少美元。

<figure class="diagram objects sequence">
  <strong>一次 Gamma 消费</strong>
  <div>
    <span><i data-art="alpha" aria-hidden="true"></i><b>销毁 alpha</b>计价 1 美元</span>
    <span><i data-art="card" aria-hidden="true"></i><b>铸造积分</b>1 Gamma</span>
    <span><i data-art="server" aria-hidden="true"></i><b>使用服务</b>积分随消费扣除</span>
  </div>
  <figcaption>按铸造时的协议计价举例。服务商提供服务，链不会把扣掉的积分转给服务商。</figcaption>
</figure>

## 铸造

```text
gamma = 烧掉的 alpha × min(gamma 价格, 现价) × TAO/USD
```

用 TAO 铸造时，先记下买入**之前**的价格，再买入并销毁实际收到的 alpha。买入未用完的 TAO 退回。若直接用质押铸造，就烧掉已有的 alpha。两条路径都先把销毁量折为整数 rao，再计美元价值。[^mark]

假设花 1 TAO 买入并销毁 9 枚 alpha。买入前现价 0.10 TAO，Gamma 慢价 0.08 TAO，协议采纳价为每 TAO 200 美元。

| 数量 | 本次结果 |
|---|---|
| 实付 | 1 TAO |
| 计价 | `9 × 0.08 = 0.72` TAO |
| 铸造 | `0.72 × 200 = 144` Gamma |

若要求最少拿到 150 Gamma，这笔铸造失败。预算换成了多少 alpha、销毁的 alpha 按什么价格折算，都会影响结果。

### 两道价格限制

**alpha 对 TAO**。Gamma 慢价在现价跌到它以下时立即跟跌。上涨时，每块增加 `min(现价 − 慢价, 慢价) × ln(2) / 600`。若现价稳定且不超过慢价两倍，约 600 块后补上一半差距。若现价从 1 跳到 10 并保持，慢价从 1 起步，600 块后只有约 2。[^slow]

**TAO 对美元**。预言机由管理权限指定。下调立即跟随，上调时用喂价那一刻的采纳价算步长。例如原价 200 美元，新报价 220，每块最多涨 `200 × 0.0066% = 0.0132` 美元。若一直不更新，第 300 块的采纳价为 203.96 美元，仍可用。第 301 块起报 `TaoUsdPriceUnavailable`。[^feed]

区块 9,805,628 的 `TaoUsdPrice` 记录了 18 块前的采纳价 171.053531433 美元和报价 171.118549317 美元。18 个步长足以追上这笔报价，所以当块铸造使用后一个价格。读 `accepted` 字段时还要看 `fed_at`。可用 [`btcli query tao-usd-price`](https://www.bittensor.com/docs/query/tao-usd-price) 复查。

### 开关打开却暂时无法铸造

每次最少铸造 0.1 Gamma。还要同时满足全网开启、子网开启、子网代币可用和价格未过期。2026 年 11 月曾出现全网开关打开、喂价却过期的情况。[^gate]

| 主网区块 | 时间（UTC） | 观察 |
|---|---|---|
| 9,442,682 | 11-05 21:58 | 运行时从 v486 升到 v488 |
| 9,471,027 | 11-09 20:27 | `GammaEnabled` 从关变开 |
| 9,478,200 | 11-10 20:22 | 停更前最后一次喂价 |
| 9,478,500 → 9,478,501 | 11-10 21:22 | 报价年龄从 300 块变为 301 块，跨过有效期 |
| 9,483,618 | 11-11 14:26 | `fed_at` 再次更新，过期限制解除 |

这些高度的开关与价格能证明是否满足铸造条件。期间每笔请求是否成功，还要看实际调用记录。

## 存放与花费

- Gamma 放在**存款**里，每个存款由一个 coldkey 拥有、对应一个 hotkey。hotkey 负责签名请求并花费。
- v498 起 Gamma 也可以放在 coldkey 的余额里（不挂 hotkey）。余额不能直接花，可以转给别的 coldkey 或移入存款。
- 每个 coldkey 在一个子网最多 64 个存款。
- 存款可以设每日花费上限。额度按 7,200 块线性恢复，设为 0 等于暂停。
- 花费不收手续费，所以这个 hotkey 不需要 TAO。
- 为每个存款新建 hotkey，不要拿质押用的 hotkey 来签请求。

### 余额与可花额度

v498 起，跨 coldkey 转移时，未指定目标 hotkey 就进对方余额，指定了则进对方在同一子网的存款。EVM 也有对应的预编译（`0x0814`）。只有在该子网登记过的服务上消费，才会按子网、服务和付款 hotkey 累加 `GammaSpent`。转账不增加这个数。[^spent]

假设存款有 30 Gamma，每日限额 12，额度已满。付掉 9 后，存款还有 21，可花额度只有 3。过 1,800 块，额度恢复 `12 × 1,800 / 7,200 = 3`，这时付 7 仍会失败。把日限额提高到 24，当下仍只能花 6，之后按新速度恢复。单次消费通常至少 0.1 Gamma。若余额更少，可以一次花清，仍须满足额度限制。[^cap]

## 用排放买别家的 Gamma

2026-11-20 起（代码自 v490，白名单当天打开），子网主可以在拆分向量里划出至多 10% 给另一个子网，链会用这部分去买对方的 Gamma，存进子网主的存款。最多 16 个目标，目标子网要在根权限的白名单里。

区块 9,805,628，43 个非根子网打开 Gamma，其中 18 个在排放目标白名单。另从付款方看，11 个子网配置了共 28 项分配，去重后指向 12 个目标。这些数只描述设置。实际兑换要看 `GammaEmissionMinted`，使用服务再看 `GammaSpent`。[^targets]

结算时先按限价卖出来源子网的 alpha，再用所得 TAO 买入并销毁目标子网的 alpha。若后一步用不完这笔 TAO，该目标本次兑换回滚，未转出的源 alpha 留待以后处理。其他目标仍可独立结算。关闭目标的铸造开关也会使兑换等待，已有存款仍能消费。[^split]

v494 自动新建的存款上限为 0。v495 起新存款默认不限额，已有存款沿用原设置。要让第一笔到账就受限，可以先开存款并设好限额，到账后也能调整。[^auto]

## 限制

- 不能换回 alpha 或 TAO。
- 子网注销后，它的 Gamma 全部作废，持有人得不到补偿。
仍有旧换钥匙公告待处理时，签名 coldkey 的操作受限，独立的付款 hotkey 仍可使用存款。v500 起已[停止接受新公告](https://github.com/RaoFoundation/subtensor/blob/v500/pallets/subtensor/src/macros/dispatches.rs#L2455-L2482)。

## 来源

- 官方：[Gamma](https://www.bittensor.com/docs/guides/gamma)，[V487](https://www.bittensor.com/releases/v487-upgrade)、[V493](https://www.bittensor.com/releases/v493-upgrade)、[V498](https://www.bittensor.com/releases/v498-upgrade) 发布页
- 链上：按表中高度读取 `System.LastRuntimeUpgrade`、`GammaEnabled` 和 `TaoUsdPrice`，2026-12-26 复查。

[^mark]: 源码：[v602 价格和退款](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L194-L233)、[两种铸造及最低输出](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L397-L463)。官方：[报价字段](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/gamma.mdx#L91-L96)。
[^slow]: 源码：[v602 慢价格递推](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/stake_utils.rs#L160-L180)、[半衰期](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L294-L296)。官方：[更新频率](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/gamma.mdx#L81-L89)。
[^feed]: 源码：[v602 时效与上升步长](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L353-L357)、[采纳价格和过期检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/tao_usd_price.rs#L9-L51)。
[^gate]: 源码：[v602 铸造条件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L22-L29)、[v490 有效期](https://github.com/RaoFoundation/subtensor/blob/v490/pallets/subtensor/src/lib.rs#L288)、[过期检查](https://github.com/RaoFoundation/subtensor/blob/v490/pallets/subtensor/src/subnets/tao_usd_price.rs#L22-L26)。
[^spent]: 源码：[v498 转移](https://github.com/RaoFoundation/subtensor/blob/v498/pallets/subtensor/src/subnets/gamma.rs#L761-L800)、[v602 目标选择](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L763-L802)、[消费记账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L580-L599)。官方：[累计消费](https://www.bittensor.com/docs/query/gamma-spent)。
[^cap]: 源码：[v602 恢复和改限额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L129-L166)、[周期与下限](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/lib.rs#L343-L348)、[消费检查](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L610-L636)。
[^targets]: 链上：同块逐子网读 `SubnetGammaEnabled`、`SubtokenEnabled`、`SubnetGammaEmissionWhitelisted`、`SubnetGammaEmission`，见[排放拆分](emission-split.md)。
[^split]: 源码：[v602 分目标结算与剩余量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L329-L380)。官方：[开关作用范围](https://github.com/RaoFoundation/subtensor/blob/v602/docs/guides/gamma.mdx#L98-L105)。
[^auto]: 源码：[v494 暂停](https://github.com/RaoFoundation/subtensor/blob/v494/pallets/subtensor/src/subnets/gamma.rs#L304-L311)、[v495 默认不限额](https://github.com/RaoFoundation/subtensor/blob/v495/pallets/subtensor/src/subnets/gamma.rs#L304-L309)、[v602 存量规则](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L246-L275)、[修改限额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/gamma.rs#L565-L576)。
