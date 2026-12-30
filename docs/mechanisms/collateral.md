# 注册押金

> **状态**：现行，子网主可选（v437 起，2026 年 7 月中下旬）<br>
> **核对**：v602 与主网区块 9,805,628（2026-12-26）<br>
> **相关**：[UID 注册与淘汰](uid-registration.md)、[刷排放的手法史](../analysis/gaming.md)

**注册押金**自 `v437` 起供子网主可选启用：完整注册报价按锁定比例划定不可退还的回收部分与目标押金（首次注册直接按该比例分账，重新注册时已有旧押金可抵扣补款），押金部分转为锁在注册者名下的子网 alpha 质押。注册报价以 TAO 计，链上实际锁住的是换入兑换池所得的 alpha；该席位后续拿到矿工激励或验证者分红时，再按释放系数逐步解开锁定（解锁只是恢复原有质押的可撤额度，不是多发一笔奖励）。

| 参数 | 含义 | 默认 | 范围 |
|---|---|---:|---|
| `collateral_lock_share` p | 注册费中锁定的比例 | 0 | 0 至约 95% |
| `collateral_drain_ratio` k | 每获得 1 alpha 排放对应的押金释放系数 | 1 | 0 到 10，不含 0 |

## 计算

设完整注册报价为 `T`、押金锁定比例为 `p`（链上以 `u16` 存储，除以 `65,535` 折算比例）、释放系数为 `k`，注册时先以 TAO 核算实付金额：[^topup]

```text
不退部分 = (1 − p) × T
押金补款 = max(0, p × T − 旧押金按平滑价折算的价值)
本次实付 = 不退部分 + 押金补款
```

例如 `T = 1 TAO`、`p = 75%` 且无历史旧押金，设整笔兑换按 `1 TAO = 1 alpha` 成交（忽略兑换费与池滑点）：其中 `0.75 alpha` 转为锁定押金，其余 `0.25 alpha` 执行回收；未设置自定义保留下限时，`k = 1` 须累计获得 `0.75 alpha` 排放才能全额解锁，`k = 0.2` 则须累计获得 `3.75 alpha`。

## 重新注册的差额抵扣

假设在同一子网上用原来的 hotkey 和 coldkey 重新注册。报价 10 TAO，p 的原值为 39,321，即 60%，旧押金为 4 alpha。慢线为每枚 1 TAO。

| 步骤 | 计算 | 结果 |
|---|---|---|
| 目标押金 | 10 × 60% | 6 TAO |
| 扣除旧押金价值 | 6 − 4 × 1 | 补 2 TAO |
| 加回不退部分 | 2 + 10 × 40% | 实付 6 TAO |
| 假设整笔换到 6 alpha | 6 × 2/6 | 新增押金 2 alpha |
| 新旧合计 | 4 + 2 | 锁定 6 alpha |

<figure class="diagram">
  <strong>10 TAO 注册报价下的旧押金抵扣与实付拆分</strong>
  <div class="brace" style="--from: 0; --size: 60"><b>目标押金 6</b></div>
  <div class="slabs loose">
    <span class="rest" style="flex-grow: 4"><i>旧押金抵 4</i></span>
    <span class="said" style="flex-grow: 2"><i>补 2</i></span>
    <span class="cut" style="flex-grow: 4"><i><span>不退 4</span></i></span>
  </div>
  <div class="brace under" style="--from: 40; --size: 60"><b>本次付款 6</b></div>
  <figcaption>上下两个范围都包含中间补交的 2 TAO：左侧 4 TAO 由旧押金抵扣，右侧 4 TAO 本次支付并直接回收。</figcaption>
</figure>

旧押金按平滑价格折算抵扣额，新增押金则按兑换池实收 alpha 切分：若实付 `6 TAO` 经滑点损耗实得 `5.94 alpha`，则本次新增锁定押金为 `1.98 alpha`（算例仅演示比例拆分，链上实盘还须通过限价校验；事件 `CollateralLocked` 中的 `locked` 记录本次新增额，`total_locked` 记录合并后总锁量）。

有补款时，还要过第二道价格检查。链把兑换限价设为当时现价的 105%，金额必须能整笔处理。它限制买 alpha 的成交价，与用户给 [完整注册报价](uid-registration.md#同区块并发注册的逐笔涨价与限价拦截) 设置的上限分属两道独立校验。[^trade]

## 留存、解锁与主动加押规则

释放系数 `k` 在每次付费注册时快照写入该席位的押金记录；子网主事后单独调改子网参数不会回溯改写旧记录，但参与者再次付费注册时（哪怕本次无需补缴新押金）会按新参数重记 `k`。记录严格绑定 `(netuid, hotkey, coldkey)` 三元组：席位遭满员淘汰后，链既不罚没也不自动退还这笔押金，单纯等待时间流逝同样不会解锁。UID 被淘汰后不再产生排放奖励，除非同一组钥匙重新注册并拿到奖励逐步释放（或等待子网注销清算），否则锁住的协议押金不能直接调用撤出或跨网移仓转走。

协议本身不设链上罚没，矿工可以调用 `add_collateral` 自愿追加押金，并通过 `set_min_collateral` 设定一个不随奖励释放的自留底线（调低自设底线仅放宽自愿留存上限，不会直接解开尚未通过奖励挣回的协议锁定额）；验证者则可在链下评分代码中读取各席位的锁定押金，规定低于某一门槛就不给分。

官方指南给出的参考参数组合：常规防刷取 `p = 75%`、`k = 1`；评分易被短期刷分的子网取 `p = 83%` 至 `90%`、`k = 0.2` 至 `0.5`。指南曾以按机器收押金的 Lium 式算力市场举例（示例值 25 alpha），[Lium 现行文档](https://docs.lium.io/llms-full.txt) 写明已不再启用链上注册押金。

### 低于下限时的奖励补押

设某矿工自定义押金下限为 `5 alpha`、`k = 0.5`、当轮矿工排放 `4 alpha`，结算时按当前锁量与下限的相对高低择一执行：[^drain]

- 当前已锁 `6` 枚（高于下限 `1` 枚）：当轮释放 `min(6 − 5, 4 × 0.5) = 1` 枚，锁量降至 `5` 枚，当轮 `4` 枚奖励照常入账。
- 当前仅锁 `2` 枚（低于下限 `3` 枚）：先从当轮奖励中截留 `3` 枚补齐锁量至 `5` 枚，仅余 `1` 枚按常规路径入账，同轮不再触发释放。

验证者席位的补押与释放采用不同基数：若当轮验证者总毛分红为 `4` 枚、验证者自身抽成留存 `0.4` 枚而押金缺口为 `3` 枚，当轮至多仅能动用验证者自留的 `0.4` 枚补押，名下质押者的 `3.6` 枚不受扣减；若锁量已高于下限，核算释放上限时则以整池总分红 `4` 枚为基数。

区块 9,805,628，仅 SN47、SN50、SN82、SN122 的 `CollateralLockShare` 大于零，其中 SN82 约为 95%，其余三个子网约为 50%。四个子网的 `CollateralDrainRatio` 均为 1。子网当前参数不能代表所有旧押金的快照。

### 自愿加押与信念锁占用

假设同一 coldkey 在一个非根子网拥有甲、乙两个 hotkey，各有 100 枚质押，没有借贷和原有押金，现在要给乙自愿加押 50 枚。可从已有质押划转的上限，取乙名下可用额与该 coldkey 全子网可用额中的较小值。[^doublecheck]

| 信念锁当前占用 | 乙这笔可用 | 全子网可用 | 从乙原仓划入 | 还需另买 |
|---:|---:|---:|---:|---:|
| 80 | 100 | 200 − 80 = 120 | 50 | 0 |
| 160 | 100 | 200 − 160 = 40 | 40 | 10 |

第二行假定慢线为 0.1 TAO，程序按 `10 × 0.1 = 1 TAO` 计算买入预算；若账户无可用 TAO，不能仅划入前 40 枚即算成功。资金和限价检查均通过时，新增押金等于划入的 40 枚加上实际买到的数量（慢线仅用于估算预算，若兑换池实际成交 9.8 枚，则新增押金为 49.8 枚）。[^doublecheck]

换一种配置，若同一子网内该 `coldkey` 已无信念锁，而席位乙名下的 `100` 枚全数为注册押金：即便席位甲名下另有 `100` 枚自由质押，解质押席位乙时仍受乙自身押金下限约束；若换由另一把外部 `coldkey` 质押到席位乙，乙的注册押金又不会占用该外部账户的持仓，因此核对可用解质押额须同时锁定 `(coldkey, hotkey, netuid)` 三元组。

## 查询与操作命令

查看子网当前的注册押金比例与释放系数，或用 Python SDK 读取指定三元组当前锁住的押金与自设下限：

```bash
btcli query subnet-hyperparameters --netuid 82 --json
```

```python
import asyncio, bittensor as bt

async def check_collateral(netuid: int, hotkey: str, coldkey: str):
    s = bt.storage.SubtensorModule
    async with bt.Client(network="finney") as client:
        share = await client.query(s.CollateralLockShare, [netuid])
        ratio = await client.query(s.CollateralDrainRatio, [netuid])
        locked = await client.query(s.RegistrationCollateral, [netuid, hotkey, coldkey])
        floor = await client.query(s.MinCollateral, [netuid, hotkey, coldkey])
        print({"lock_share_u16": share, "drain_ratio": ratio, "locked_rao": locked, "min_floor_rao": floor})

# asyncio.run(check_collateral(82, "5F...", "5G..."))
```

## 局限

锁定后持有的仍是 alpha：alpha 价格大幅下跌时，押金的资金约束随之减弱；对未注册的场外合谋者，以及钻验证端评分漏洞获利的节点，该机制也无法形成约束。

SN7 在 2026 年 10 月曾发生跨链履约押金事故：该子网在 Solana 合约上自建履约押金池并由验证者投票判定赔付，因验证者事件解析代码引入回归漏洞，对手方得以伪造超时状态划走矿工押金（单一来源，周报转述），见 [2026-10 SN7 履约押金误扣](../events/2026-10-sn7-collateral.md)。该跨链押金由子网应用层自行托管，与本页所述的链上注册押金分属不同机制。

## 来源

- 官方：[Registration collateral](https://www.bittensor.com/docs/guides/mining/collateral)，[V437 发布页](https://www.bittensor.com/releases/v436-upgrade)
- 源码：[`collateral.rs`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs)
[^topup]: 源码：[v602 比例换算](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L35-L39)、[`get_collateral_topup_tao`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L215-L253)、[扣款合计](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/registration.rs#L391-L405)。
[^trade]: 源码：[v602 兑换限价](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L255-L274)、[整笔校验](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L305-L323)、[按实付拆分](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L355-L384)、[事件](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L432-L445)、[没有新增押金时重记 k](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L340-L392)。
[^drain]: 源码：[v437 已有双向结算](https://github.com/RaoFoundation/subtensor/blob/v437/pallets/subtensor/src/subnets/collateral.rs#L476-L525)、[v602 `settle_miner_collateral`](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L540-L591)、[v602 矿工和验证者分别传入的金额](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/coinbase/run_coinbase.rs#L813-L864)。
[^doublecheck]: 源码：[v602 单笔可用量与押金归属](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L152-L185)、[全子网可用量](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/staking/lock.rs#L799-L818)、[加押预检、购入与记账](https://github.com/RaoFoundation/subtensor/blob/v602/pallets/subtensor/src/subnets/collateral.rs#L610-L696)。
