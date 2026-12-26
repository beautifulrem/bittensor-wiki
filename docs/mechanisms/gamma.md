# Gamma 服务积分

> **状态**：现行（v488 于 2026-11-05 上主网，11-09 打开全网开关）  
> **核对**：v602 与官方文档，2026-12-24  
> **相关**：[子网内部拆分](emission-split.md)、[补贴与真实需求](../analysis/subsidy-vs-demand.md)

Gamma 是子网可以接受的付款积分，以美元计价。买家烧掉价值 1 美元的子网 alpha，得到 1 个该子网的 Gamma，然后凭它使用服务。Gamma 花掉就消失，服务商在链上收不到钱。

## 谁得到了什么

| 角色 | 付出 | 得到 |
|---|---|---|
| 买家 | TAO 或 alpha | 等值的服务额度 |
| 服务商 | 提供服务 | 链上没有收入 |
| alpha 持有人 | 无 | alpha 流通量减少 |

服务商如果自己不持有 alpha，就没有直接的理由接受 Gamma。官方文档直说：花掉的 Gamma 在链上不付给服务方任何东西，价值归 alpha 持有人。子网要靠自己的规则把服务商的付出和收入接起来。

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

gamma 价格是专门给铸造用的慢价格。现价下跌它立刻跟着跌，上涨时每 600 块（约两小时）只补一半差距。这样短时间拉高 alpha 价格的人换不到更多积分。

TAO/USD 由管理密钥指定的预言机喂价，超过 300 块没更新就不能铸造。链上采纳价每块最多上涨 0.0066%（喂价本身不受限，链按这个速度跟上去）。文档把预言机列为受信任方，最坏情况下它的价格一天能涨约 61%。

单次最少 0.1 Gamma。铸造前子网主要打开 `gamma_enabled`，全网开关由根权限控制，主网在 2026-11-09 20:27 UTC（区块 9,471,027）打开。11-10 20:22 UTC 起 TAO/USD 喂价停更，约一小时后因价格过期无法铸造，11-11 14:26 UTC 恢复，期间开关一直开着。区块 9,791,072 时有 43 个子网开启。

## 存放与花费

- Gamma 放在**存款**里，每个存款由一个 coldkey 拥有、对应一个 hotkey。hotkey 负责签名请求并花费。
- v498 起 Gamma 也可以放在 coldkey 的余额里（不挂 hotkey）。余额不能直接花，可以转给别的 coldkey 或移入存款。
- 每个 coldkey 在一个子网最多 64 个存款。
- 存款可以设每日花费上限。额度按 7,200 块线性恢复，设为 0 等于暂停。
- 花费不收手续费，所以这个 hotkey 不需要 TAO。
- 为每个存款新建 hotkey，不要拿质押用的 hotkey 来签请求。

v498 起 Gamma 可以转给别的 coldkey，也有对应的 EVM 预编译（`0x0814`）。

## 用排放买别家的 Gamma

2026-11-20 起（代码自 v490，白名单当天打开），子网主可以在拆分向量里划出至多 10% 给另一个子网，链会用这部分去买对方的 Gamma，存进子网主的存款。最多 16 个目标，目标子网要在根权限的白名单里。

v495 起这样开出的存款没有每日上限（之前上限为 0），拿到子网主 hotkey 的人能一次花光。想要上限，要在第一笔到账前自己先铸一小笔并设好。

## 限制

- 不能换回 alpha 或 TAO。
- 子网注销后，它的 Gamma 全部作废，持有人得不到补偿。
- coldkey 换钥匙公告期间，Gamma 操作会被拒绝，但 hotkey 仍能花费。

## 来源

- 官方：[Gamma](https://www.bittensor.com/docs/guides/gamma)，[V487](https://www.bittensor.com/releases/v487-upgrade)、[V493](https://www.bittensor.com/releases/v493-upgrade)、[V498](https://www.bittensor.com/releases/v498-upgrade) 发布页
