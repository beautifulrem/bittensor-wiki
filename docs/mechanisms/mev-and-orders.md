<script setup lang="ts">
import SandwichLab from "../.vitepress/theme/SandwichLab.vue";
</script>

# MEV 防护与限价单

> **状态**：现行（MEV Shield 自 `v3.3.0-361` 启用，限价单与联动订单自 `v448` 扩展）  
> **核对**：v602（2026-12-22），主网区块 9,805,628（2026-12-26）  
> **相关**：[质押与兑换池](staking.md)、[alpha 与兑换池](alpha-pool.md)、[钱包、代理与后量子](wallets.md)、[提交揭示与承诺](commit-reveal.md)

dTAO 兑换池把每笔质押与撤出变成公开池子里的兑换，交易池里的明文大单容易遭到三明治抢跑。Bittensor 在运行时提供两套互补工具：`pallet-shield`（MEV Shield）用每块轮换的 ML-KEM-768 后量子公钥在交易池阶段隐藏交易内容；`pallet-limit-orders` 允许用户离线签名或链上授权限价买单、止盈单、止损单与多腿联动订单，由链下中继批量撮合并对冲残差。

| 机制 | 模块 | 核心能力 | 解密与撮合执行方 | 局限 |
|---|---|---|---|---|
| MEV Shield | `pallet-shield` | 隐藏待入块交易内容，防止基于交易池的抢跑 | 当前槽位出块节点在构块时解密并同块打包 | 不保证成交价，仍须配合 `*_limit` 滑点保护；测试网未跑解密端 |
| 链上限价单 | `pallet-limit-orders` | 限价买、止盈、止损、单次净额批撮合与多腿联动 | 链下中继调用 `execute_orders` / `execute_batched_orders` | 依赖中继在线提交，中继停机不会自动成交 |

## dTAO 兑换池的三明治攻击

在恒定乘积兑换池中，一笔未设价格保护的明文大额质押会推高现价。攻击者监听公开交易池，在目标交易前抢先买入同子网 alpha（front-run），让目标交易在更高价格上成交，随后立刻卖出 alpha（back-run）锁定无风险差价。

由于 Subtensor 将所有普通交易的交易池优先级统一固定为 `1`（小费不提升优先级），2026 年主网上曾出现利用 Substrate 特权调度类排序的抢跑机器人：攻击者直接或通过 `Multisig::as_multi_threshold_1` 包装提交静态标注为 `DispatchClass::Operational` 的特权或废弃调用，在入池阶段获得 `10,000,000,000` 顶格优先级排在所有未加密质押交易之前，入块执行时再以 `BadOrigin` 或 `Deprecated` 失败并仅付出约 0.00009 TAO 手续费。Rao Foundation 于 2026 年 11 月发布运行时 `v492`（PR `#3341`，安全公告 `GHSA-hrpf-79hq-r2qq`），将 `Operational` 顶格优先级严格限定为当前链上 `Sudo` 密钥签名者，其余账户一律降回 `1`；但公开交易池里的未加密大单本身仍暴露交易意图与滑点空间。[^mev-bg]

### 三明治攻击算例

假设某子网兑换池初始储备为 `1,000 TAO` 和 `10,000 alpha`（现价 `0.10 TAO/alpha`），忽略 0.05% 兑换费。受害者提交一笔 `100 TAO` 的普通 `add_stake`（无 `limit_price`）。若无人抢跑，受害者应得 `10,000 × 100 / (1,000 + 100) = 909.0909 alpha`（均价 `0.1100 TAO/alpha`）。若攻击者抢先买入 `100 TAO` 并在受害者之后立刻卖出：

| 步骤 | 交易方向与数量 | 成交输出 | 池中 TAO | 池中 alpha | 成交后现价（TAO/alpha） |
|---|---|---:|---:|---:|---:|
| 初始状态 | 无 | 无 | 1,000.0000 | 10,000.0000 | 0.1000 |
| 1. 攻击者抢买 | 投入 `100 TAO` | `909.0909 alpha` | 1,100.0000 | 9,090.9091 | 0.1210 |
| 2. 受害者质押 | 投入 `100 TAO` | `757.5758 alpha` | 1,200.0000 | 8,333.3333 | 0.1440 |
| 3. 攻击者卖出 | 卖出 `909.0909 alpha` | `118.0328 TAO` | 1,081.9672 | 9,242.4242 | 0.1171 |

攻击者毛利为 `118.0328 − 100 = 18.0328 TAO`（扣除两笔兑换费与交易费前）。受害者实得 `757.5758 alpha`，比无抢跑时少 `151.5152 alpha`，损失比例达到 `16.67%`。

<SandwichLab />

## MEV Shield 后量子加密交易池

`v3.3.0-361`（2025-12-09）引入 `pallet-shield`，所有签名交易均可选走加密交易池提交。`btcli` 的质押命令默认启用该防护；官方质押文档建议，小于约 1 TAO 的小额兑换与不进出兑换池的根网质押无需开启。[^shield-overview]

未加密交易在交易池中直接公开了目标子网、买卖方向与金额。开启 MEV Shield 后，链提前公布未来第 `N + 2` 块出块节点的 ML-KEM-768 封装公钥，客户端在本地加密已签名的内层交易后广播外层密文载体；交易池观察者只能看到定长公钥哈希与密文，待目标出块节点轮值构块时，才在本地用解封装私钥还原并同块执行。链同时维护 `CurrentKey`、`PendingKey`、`NextKey` 三把公钥以跨块承接客户端密文。

<figure class="illustration">
  <strong>MEV Shield 后量子加密交易池流程</strong>
  <span class="plate"><img src="/images/mev-shield-pipeline.webp" alt="区块 N 读取第 N+2 块出块者公钥 NextKey 在本地封装已签名内层交易；公开交易池中外部观察者仅见外层密文载体 submit_encrypted；到达目标区块 N+2 时轮值出块者用本地私钥调用 try_unshield_tx 解封装并同块配合限价保护成交。" width="1536" height="864" loading="lazy" decoding="async" /></span>
  <figcaption>交易池阶段隐藏目标子网、方向与金额以阻断三明治抢跑，入块成交阶段仍需配合 <code>limit_price</code> 约束正常市场波动带来的滑点。</figcaption>
</figure>

### 三级 ML-KEM-768 密钥轮换流水线

每个区块的出块节点通过 inherent 调用 `announce_next_key(enc_key)` 公布自己的 ML-KEM-768 封装公钥（长度固定 `1,184` 字节），同时按固定四步推进三级密钥流水线：[^shield-rotate]

1. `CurrentKey <- PendingKey`（当前区块构块者用于解密的公钥，内部使用）。
2. `PendingKey <- NextKey`（为下一块预置的公钥，有效期上限 `PendingKeyExpiresAt = now + 2`）。
3. `NextKey <- AuthorKeys[next_next_author]`（面向客户端的公钥，对应 `N + 2` 块出块者，有效期上限 `NextKeyExpiresAt = now + 3`）。
4. `AuthorKeys[current_author] <- announced_key`（在轮换完成后写入，确保前一步读取一致）。

三级流水线把客户端加密与提交窗口从单个出块周期拉长到 2 个区块（约 12 至 24 秒），减少跨块边界时的密钥失效。设出块者序列按槽位依次为 A、B、C、D、E，连续四个区块的密钥推进状态依次为：

| 当前区块 | 出块者 | `CurrentKey`（本块解密用） | `PendingKey`（过期块） | `NextKey`（客户端加密用，过期块） |
|---:|---|---|---|---|
| `N` | A | A 的公钥 | B 的公钥（`N + 2`） | C 的公钥（`N + 3`） |
| `N + 1` | B | B 的公钥 | C 的公钥（`N + 3`） | D 的公钥（`N + 4`） |
| `N + 2` | C | C 的公钥 | D 的公钥（`N + 4`） | E 的公钥（`N + 5`） |
| `N + 3` | D | D 的公钥 | E 的公钥（`N + 5`） | 下一轮出块者公钥（`N + 6`） |

若 Aura 出块者名单发生非计划变更，`on_authorities_changed` 会立即按新名单刷新 `PendingKey` 与 `NextKey`，保留正在出块的 `CurrentKey` 不变。

### 加密提交、同块解密与代理载体

客户端执行一次受保护交易需要两笔独立签名：[^shield-flow]

1. 读取链上 `NextKey`（1,184 字节）。
2. 构造并签名**内层交易**（实际要执行的 `add_stake_limit` 等调用），若内外层由同一账户签名，内层使用 `nonce = n + 1`。
3. 用 ML-KEM-768 对 `NextKey` 封装生成共享密钥与 `kem_ct`，再用 `XChaCha20-Poly1305` 与随机 24 字节 `nonce` 加密签名后的内层交易，拼装密文载荷（上限 `32,768` 字节）：
   ```text
   ciphertext = xxhash128(NextKey)[16] || kem_len[2 LE] || kem_ct || nonce[24] || aead_ct
   ```
4. 签名并广播**外层载体** `MevShield::submit_encrypted(ciphertext)`（使用 `nonce = n`，且运行时 `CheckMortality` 强制要求载体必须是寿命不超过 8 个区块的有期交易）。`v602` 的 `ShieldCarrierLocator` 还允许将 `submit_encrypted` 包在单层 `Proxy::proxy` 内，使开启 `RealPaysFee` 的真实账户同时支付载体手续费。
5. 交易池扩展 `CheckShieldedTxValidity` 只验证密文格式可解析，不检查密钥哈希。轮到对应密钥的出块者构块时，先打包并执行外层载体（仅发出 `EncryptedSubmitted { id, who }` 事件）；当且仅当载体执行成功且 `carrier_dispatched_in` 为真时，构块者才在本地用对应的 ML-KEM-768 解封装私钥调用 `try_unshield_tx` 解密，并在**同一区块**内紧随其后执行内层交易。

### 跨密钥轮换、安全模式与测试网行为

若硬件钱包人工确认耗时过长导致载体错过 `NextKeyExpiresAt`，或目标槽位遇上漏块跳槽（skipped slot），非目标出块者因本地解封装私钥不匹配不会收录该载体；自 `v602`（PR `#3499`）起，提议者会比对节点自身的原子快照封装公钥，跳过非本节点密文载体时显式标记 `report_invalid`，防止同一发送者的后续关联交易被交易池误判为 future nonce 驱逐。未收录的载体在最多 8 个区块寿命到期后自动从交易池移除，不扣手续费；客户端 SDK 也会在二次确认后再读取 `NextKey` 并在广播前复核过期块号。[^shield-edge]

`announce_next_key` 与 `submit_encrypted` 均不在安全模式（`pallet-safe-mode`）白名单中。链进入安全模式后密钥停止轮换，已被打包的载体因 `CallFiltered` 失败，构块者不再解密其内层交易。

测试网的出块节点未运行解密器。带防护的 `submit_encrypted` 载体在测试网仍会被打包扣费并发出 `EncryptedSubmitted` 事件，但内层交易不会执行，因此测试网提交交易须显式加上 `--no-mev-shield`。

### 加密提交与限价保护的分工

MEV Shield 只隐藏交易池里的明文内容，不锁定兑换池价格。在客户端报价到交易真正落块的 12 至 24 秒内，其他用户的正常兑换，以及同块排在前面的已解密或未加密交易，都可能改变兑换池储备。若不设置 `limit_price`（使用 `add_stake_limit`、`remove_stake_limit` 或限价跨子网移动），加密交易照样会在不利价格上成交。

## 链上限价单与联动订单（`pallet-limit-orders`）

`pallet-limit-orders` 提供挂单式链上交易，由全局开关 `LimitOrdersEnabled`（根权限 `set_pallet_status`）控制，单批最多处理 `MaxOrdersPerBatch = 100` 笔订单，目标子网不能为根网（`netuid 0`）。[^lo-core]

### 订单结构与三种触发类型

链上不持久化完整订单明文，只在 `Orders` 映射中按 `OrderId`（`VersionedOrder` 编码的 `blake2_256` 哈希）记录执行终态。V1 载荷 `Order` 与 `v448` 新增的 V2 载荷 `OrderV2` 共用九组核心字段：[^lo-struct]

| 字段 | 含义与编码单位 |
|---|---|
| `signer` / `hotkey` / `netuid` | 授权资金的 `coldkey`、目标验证者 `hotkey`、目标子网 |
| `order_type` | `LimitBuy`（现价 ≤ `limit_price` 时用 TAO 买 alpha）、`TakeProfit`（现价 ≥ `limit_price` 时卖 alpha）、`StopLoss`（现价 ≤ `limit_price` 时卖 alpha） |
| `amount` | V1 为固定原始数量（买单为 rao，卖单为 alpha 原始单位）；V2 支持 `Fixed(u64)` 或 `LinkedPercentage { provider, pct }` |
| `limit_price` | 触发价格阈值，采用 `× 10⁹` 定标（`1_000_000_000` 表示 `1.0 TAO/alpha`） |
| `max_slippage` | 可选 `Perbill` 滑点容差；设为 `Some(p)` 时，买单兑换上限放宽至 `limit_price × (1 + p)`，卖单下限放宽至 `limit_price × (1 − p)`；设为 `None` 表示不设兑换池价格保护 |
| `expiry` | Unix 毫秒时间戳，过期后拒绝执行 |
| `fee_rate` / `fee_recipient` | 按订单 TAO 金额计收的中继/协议费率（买单扣自输入 TAO，卖单扣自输出 TAO）与收款地址 |
| `relayer` | 可选白名单（最多 10 个账户），非空时仅白名单内中继可提交 |
| `partial_fills_enabled` | 是否允许部分成交；开启时必须同时指定 `relayer` 白名单 |

### 离线签名与链上授权

挂单支持离线签名与链上授权两种路径。普通 `sr25519` 或 `ed25519` 账户可直接对 `VersionedOrder` 的 SCALE 编码（或面向 Ledger 硬件钱包的 `<Bytes> + blake2_256 + </Bytes>` 包装）离线签名并交付中继，挂单本身不产生链上交易费（不支持 ECDSA）。后量子账户、代理账户、派生账户与多签账户无法走离线单签名验证，则可调用 `authorize_order(order)` 通过常规链上 Origin 批准完整条款：该调用要求账户拥有存活的 `System` 记录并使用严格递增的 `nonce`，每个账户最多同时保留 8 笔活跃授权（到期或终态槽位在下次授权时自动回收），底层写入 `SHAKE256-64` 承诺，资金仍留在用户余额中、仅在成交时划转。单批 `execute_orders` 或 `execute_batched_orders` 中最多混入 8 笔链上授权订单。[^lo-auth]

### 撤单、部分成交与到期状态转移

订单在链上仅登记 `OrderStatus` 终态。签名人随时可调用 `cancel_order(order)` 提交完整订单结构将其标为 `Cancelled`，此后永久不可执行；若执行时刻链上时间戳 `now_ms > order.expiry`，校验返回 `OrderExpired`，未成交部分自动失效。仅在订单同时开启 `partial_fills_enabled`、指定了非空 `relayer` 白名单且不涉及联动订单三项条件时，白名单中继才可传入 `partial_fill = Some(k)` 分批撮合，链记录累计已成交量 `PartiallyFilled(n)`；一旦进入 `PartiallyFilled(n)`，最后补齐尾量时必须显式传入 `Some(amount − n)`，不能再传 `None`，以防按原单总额重复扣款。[^lo-partial]

### 部分成交的尾量校验

设一张普通限价买单输入总额为 100 TAO，已指定中继、允许部分成交，没有关联订单。假设每次价格和资金检查都通过。表里用 TAO 表示输入额，实际字段按最小单位记录。[^fills]

| 本次请求 | 成交前累计输入 | 还能用的输入 | 成功后的状态 |
|---|---:|---:|---|
| 成交 30 | 0 | 100 | 已成交 30，剩 70 |
| 再成交 50 | 30 | 70 | 已成交 80，剩 20 |
| 明确成交 20 | 80 | 20 | `Fulfilled`，订单完成 |

<figure class="diagram">
  <strong>100 TAO 限价单成交 30 与 50 后的剩余 20 TAO</strong>
  <div class="slabs">
    <span class="said" style="flex-grow: 3"><i>第一笔 30</i></span>
    <span class="said" style="flex-grow: 5"><i>第二笔 50</i></span>
    <span class="empty" style="flex-grow: 2"><i>余 20</i></span>
  </div>
  <div class="axis"><span style="--at: 0">0 TAO</span><span style="--at: 30">30</span><span style="--at: 80">80</span><span style="--at: 100">100 TAO</span></div>
  <figcaption>前两笔已成交 80 TAO（占 80%）；最后一笔若填 21 会超出 1 TAO，省略数量又会按原单 100 TAO 请求，要恰好结清须明确填 20。</figcaption>
</figure>

第三笔若填 21，超过余量。若填 0，也不满足正数条件。若省去部分数量，含义是一次执行原始订单的全部金额，已有部分成交的订单不能这样收尾。这三种请求都会触发 `IncorrectPartialFillAmount`。第二笔即使成交价更好，买到了更多 alpha，也不会增加剩余的 20 TAO。

最后还要核验有效期：订单到期字段按毫秒级时间戳（区别于[按区块计数的结算周期](../start/one-tempo.md)）比较，执行时刻恰好等于截止值仍可通过校验，晚 1 毫秒即返回 `OrderExpired`，而此前已成交的 80 TAO 不会因剩余部分过期而回滚。

[^fills]: 源码：[v602 截止时间、部分成交条件与余量校验](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L1166-L1234)、[累计状态写法](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L1333-L1352)、[买卖两侧的输入单位](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L1390-L1430)。

### v448 联动订单与止盈/止损互斥状态转换

`v448`（2026-08-21）引入的 `OrderV2` 用单次消费的产出记录（`LinkedOutputs`）连接多腿订单，订单结构本身不保存对手单 ID。[^lo-linked]

提供腿（Provider）设置 `has_linked_order = true`（与部分成交互斥）；成交后，链把该笔订单扣除费用后的净产出写入 `LinkedOutputs[provider_id] = { signer, asset, total, expires_at }`。记录只做记账不做托管，资金留在用户余额中。`v448` 发布页与 `v448` 源码中的有效期常量为 7 天，至 `v602` 运行时常量 `LimitOrdersLinkedOutputTtl` 已延长为 180 天；到期前只有签名人可调用 `prune_linked_output` 清理，到期后任何人均可清理。[^lo-ttl]

消费腿（Consumer）将金额设为 `OrderAmount::LinkedPercentage { provider, pct }`（同样与部分成交互斥），要求与提供腿同签名人且资产类型衔接（卖单产出的 TAO 接买单；买单产出的指定 `(netuid, hotkey)` alpha 接卖单），按 `floor(pct × total)` 算出下单量。执行成功后调用 `consume_linked_output`，以 `LinkedOutputs::take(provider)` 一次性取走并删除该产出记录。

`LinkedOutputs` 的产出记录只能被消费一次；把一笔入场买单同时挂接止盈单与止损单，即可构成 OCO（一笔成交自动令另一笔失效）委托：

| 阶段 | 操作 | `LinkedOutputs[id_1]` 状态 | 结果 |
|---|---|---|---|
| 1. 入场买单成交 | `id_1`（`LimitBuy`，`100 TAO`，`has_linked_order = true`）成交得 `900 alpha` | 写入 `{ asset: Alpha, total: 900 }` | 用户持有 `900 alpha`，产出记录生效 |
| 2. 价格涨至 `0.15` | 中继执行 `id_2A`（`TakeProfit`，`provider = id_1`，`pct = 100%`） | `take(id_1)` 移除记录，发出 `LinkedOutputConsumed` | 卖出 `900 alpha` 止盈成交 |
| 3. 后续价格跌至 `0.08` | 中继尝试执行 `id_2B`（`StopLoss`，`provider = id_1`，`pct = 100%`） | 记录已不存在 | `resolve_amount` 返回 `NoLinkedOutput`，止损单无法成交 |

若两笔订单之间要形成串联（先执行提供腿、紧接着执行消费腿），在 `execute_orders` 中可以按“先提供腿、后消费腿”的顺序放在同一笔调用里完成；在 `execute_batched_orders` 中，由于所有订单的下单量在净额兑换前统一解析，提供腿与消费腿必须拆成两笔调用先后提交。

### 链下中继生态与撮合入口

`pallet-limit-orders` 只负责链上验签、价格门控与资产交割，订单簿保管与触发监控由链下中继（如前端交易终端、钱包聚合器或自建看盘脚本）承担。若订单未填 `relayer` 白名单，任何持有完整订单载荷与授权的账户，均可无许可提交撮合以赚取 `fee_rate`（前提是链上实时现价确实跨过了 `limit_price` 且未超 `max_slippage`，中继无法篡改价格或盗转资金）；若开启了部分成交或希望防止订单明文在链下扩散，则应填入受信任中继的 `relayer` 白名单。

中继通过两个链上入口提交已触发订单：[^lo-exec]

`execute_orders(orders, should_fail)` 按序逐笔验证并调用 `OrderSwapInterface`（`pallets/subtensor/src/staking/order_swap.rs`）与兑换池交互。`should_fail = false` 时跳过单笔失败并发出 `OrderSkipped`；`should_fail = true` 时任一失败整批回滚。

`execute_batched_orders(netuid, orders)` 面向同一子网做原子批量净额撮合（任一订单无效即整批回滚）。链读取一次当前现价，先把全部买单净 TAO 与卖单净 alpha 汇集到模块中间账户，按现价内部对冲买卖双方，只把净残差送入兑换池做一次兑换（采用主导方最严格的 `effective_swap_limit`），再按比例将“兑换池输出 + 对手方内部对冲资产”分配给各方。被对冲侧按现价零滑点成交；中继还可把整个批撮合调用包进 `MevShield::submit_encrypted`，防止整批撮合在交易池被抢跑。

### 批量净额撮合算例

设兑换池储备为 1,000 TAO 与 10,000 alpha（现价 0.10 TAO/alpha，忽略 0.05% 池兑换费与订单 `fee_rate = 0`）。中继在同一批 `execute_batched_orders` 中提交三笔已满足价格条件的订单：买单甲 60 TAO、买单乙 40 TAO（买方净额合计 100 TAO），以及卖单丙 400 alpha（按现价 0.10 折合 40 TAO）。

1. 买方合计 100 TAO 高于卖方折合的 40 TAO，由买方主导，净残差 `net_tao = 100 − 40 = 60` TAO。
2. 仅 60 TAO 净残差进入兑换池，换得 `10,000 × 60 / (1,000 + 60) = 566.0377` alpha。
3. 买方总可分 alpha 为池输出加丙的对冲盘 `566.0377 + 400 = 966.0377` alpha，按 60% 与 40% 分给甲、乙：

| 参与者 | 方向与输入 | 批撮合实得 | 若全部 100 TAO 直接入池兑换（无对冲） | 批撮合改善 |
|---|---|---:|---:|---:|
| 买单甲 | 买 60 TAO（占买方 60%） | 579.6226 alpha | 545.4545 alpha | +34.1681 alpha（+6.26%） |
| 买单乙 | 买 40 TAO（占买方 40%） | 386.4151 alpha | 363.6364 alpha | +22.7787 alpha（+6.26%） |
| 卖单丙 | 卖 400 alpha（对冲侧） | 40.0000 TAO | 38.4615 TAO（单独入池卖出） | +1.5385 TAO（零滑点） |

<details>
<summary>边界情形：买卖净额完全对冲时的零滑点交割</summary>

沿用同一个 `1,000 TAO`、`10,000 alpha` 兑换池（现价 `0.10 TAO/alpha`），若同一批 `execute_batched_orders` 内买单合计恰好为 `80 TAO`、卖单合计恰好为 `800 alpha`，卖方 `800 alpha` 按当前现价 `0.10` 折合 `80 TAO`，与买方 `80 TAO` 在模块中间账户内部一比一对冲清零，净残差为 `0`：当次批撮合向兑换池换出的代币为 `0`，池内储备与 `0.10 TAO/alpha` 边际现价均保持不变，买卖双方全部按现价零滑点成交。

</details>

## 常用查询与提交选项

```bash
# 主网质押默认走 MEV Shield，仍应显式传入限价保护；测试网须加 --no-mev-shield
btcli stake add --netuid 1 --amount 50 --max-slippage 0.01
btcli stake add --network test --netuid 1 --amount 10 --no-mev-shield
```

```python
import bittensor as bt

sub = bt.Subtensor(network="finney")
next_key = sub.substrate.query("MevShield", "NextKey").value
expires_at = sub.substrate.query("MevShield", "NextKeyExpiresAt").value
lo_enabled = sub.substrate.query("LimitOrders", "LimitOrdersEnabled").value
print(f"NextKey bytes={len(next_key) if next_key else 0}, expires_at={expires_at}, LimitOrdersEnabled={lo_enabled}")
```

## 来源

- 官方：[Advanced submission](https://www.bittensor.com/docs/concepts/advanced)、[Staking and pools](https://www.bittensor.com/docs/concepts/staking-pools)、[V448 发布页](https://www.bittensor.com/releases/v448-upgrade)、[authorize-order 文档](https://www.bittensor.com/docs/tx/authorize-order)、[execute-orders 文档](https://www.bittensor.com/docs/tx/execute-orders)、[execute-batched-orders 文档](https://www.bittensor.com/docs/tx/execute-batched-orders)
- 三方：[Taostats 对 MEV 机器人与 PR #3341 的分析（2026-11-21）](https://taostats.io/blog/how-a-failed-transaction-steered-a-bittensor-mev-bot)、[Alessio Giannini 对三明治机器人的分析](https://alessiogiannini.dev/how-sandwich-bots-extracted-value-from-every-stake-on-bittensor)
- 源码：[`v602` `pallets/shield`](https://github.com/RaoFoundation/subtensor/tree/v602/pallets/shield)、[`v602` `pallets/limit-orders`](https://github.com/RaoFoundation/subtensor/tree/v602/pallets/limit-orders)、[`v602` `order_swap.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/order_swap.rs)

[^mev-bg]: 官方：[Staking and pools: MEV and shielded submission](https://www.bittensor.com/docs/concepts/staking-pools)、[GHSA-hrpf-79hq-r2qq 安全公告（2026-11-20）](https://github.com/RaoFoundation/subtensor/security/advisories/GHSA-hrpf-79hq-r2qq)。源码：[PR #3341（仅允许 Sudo 签名者获得 `Operational` `10^10` 优先级）](https://github.com/RaoFoundation/subtensor/pull/3341)、[v492 发布标签](https://github.com/RaoFoundation/subtensor/releases/tag/v492)。三方：[Taostats（2026-11-21）](https://taostats.io/blog/how-a-failed-transaction-steered-a-bittensor-mev-bot)、[Alessio Giannini](https://alessiogiannini.dev/how-sandwich-bots-extracted-value-from-every-stake-on-bittensor)。
[^shield-overview]: 源码：[v3.3.0-361 发布标签（2025-12-09）](https://github.com/RaoFoundation/subtensor/releases/tag/v3.3.0-361)、[`v602` `pallets/shield/README.md`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/shield/README.md)。官方：[MEV Shield 概念文档](https://docs.learnbittensor.org/concepts/mev-shield)。
[^shield-rotate]: 源码：[v602 `CurrentKey` / `PendingKey` / `NextKey` 存储与过期块](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/shield/src/lib.rs#L142-L171)、[`announce_next_key` 四步轮换与 `now + 2` / `now + 3`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/shield/src/lib.rs#L317-L381)、[`on_authorities_changed` 刷新逻辑](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/shield/src/lib.rs#L696-L720)。
[^shield-flow]: 源码：[v602 `submit_encrypted` 载荷格式与事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/shield/src/lib.rs#L383-L418)、[`try_unshield_tx` 与 `unshield`（ML-KEM-768 + XChaCha20-Poly1305）](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/shield/src/lib.rs#L722-L782)、[`CheckShieldedTxValidity`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/shield/src/extension.rs#L51-L78)、[`ShieldCarrierLocator` 单层代理载体](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L187-L205)。
[^shield-edge]: 源码：[`v602` `pallets/shield/README.md` 安全模式与 8 块寿命说明](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/shield/README.md)、[PR #3499（`v602` 跳槽解密与 `report_invalid` 修复）](https://github.com/RaoFoundation/subtensor/pull/3499)、[PR #3400](https://github.com/RaoFoundation/subtensor/pull/3400) 与 [PR #3411](https://github.com/RaoFoundation/subtensor/pull/3411)。
[^lo-core]: 源码：[v602 `LimitOrdersMaxOrdersPerBatch = 100`](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L2210-L2213)、[`set_pallet_status`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L743-L762)。
[^lo-struct]: 源码：[v602 `OrderSide` / `OrderType` / `Order`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L52-L114)、[`OrderV2` 与 `OrderAmount`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/v2.rs#L17-L104)、[`compute_effective_swap_limit` 滑点展宽注释](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L824-L835)。
[^lo-auth]: 源码：[v602 `authorize_order`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L791-L818)、[`order_approval_commitment`（SHAKE256-64）与 `approve_order`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/authorization.rs#L254-L320)。官方：[authorize-order](https://www.bittensor.com/docs/tx/authorize-order)。
[^lo-partial]: 源码：[v602 `OrderStatus` 枚举](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L284-L291)、[`cancel_order`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L710-L735)、[部分成交与到期、价格条件校验](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L1155-L1235)。
[^lo-linked]: 源码：[v602 `resolve_amount`、`consume_linked_output`（`LinkedOutputs::take`）与 `record_linked_output`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L1237-L1322)、[`prune_linked_output`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L766-L785)。官方：[V448 发布页](https://www.bittensor.com/releases/v448-upgrade)。
[^lo-ttl]: 源码：[v448 运行时 `LimitOrdersLinkedOutputTtl = 7 天`](https://github.com/RaoFoundation/subtensor/blob/v448/runtime/src/lib.rs#L1334)、[v602 运行时 `LimitOrdersLinkedOutputTtl = 180 天`](https://github.com/RaoFoundation/subtensor/blob/v602/runtime/src/lib.rs#L2211-L2212)。
[^lo-exec]: 源码：[v602 `execute_orders` 与 `execute_batched_orders`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L636-L702)、[`do_execute_batched_orders` 与 `execute_classified_batch`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L1484-L1594)、[`net_pool_swap` 与 `distribute_alpha_pro_rata`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/limit-orders/src/lib.rs#L1780-L1855)、[`OrderSwapInterface`（`buy_alpha` / `sell_alpha`）](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/order_swap.rs#L7-L140)。
